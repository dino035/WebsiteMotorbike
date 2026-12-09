import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client.js'
import ChatMessageList from './ChatMessageList.jsx'
import useAuth from '../hooks/useAuth.js'
import { apiError } from '../utils/apiError.js'
import './ChatWidget.css'

const MAX_LENGTH = 500
// Trợ lý gọi Gemini hai lần nên có thể lâu hơn mức 15 giây mặc định của client.
const SEND_TIMEOUT_MS = 60000

const FAB = 56            // đường kính nút tròn
const GAP = 12            // khoảng cách giữa nút và khung
const EDGE = 16           // chừa mép màn hình
const RIGHT = 24          // khoảng cách cố định tới lề phải
const DRAG_SLOP = 4       // di chuyển dưới ngần này pixel vẫn tính là một cú bấm
const Y_KEY = 'motoparts.chatY'

const DEF_W = 380         // bề ngang mặc định của khung
const DEF_H = 540         // chiều cao mặc định của khung
const MIN_W = 300         // hẹp hơn nữa thì thẻ sản phẩm vỡ chữ
const MIN_H = 320         // thấp hơn nữa thì vùng tin nhắn chỉ còn vài dòng
const SIZE_KEY = 'motoparts.chatSize'

/** Đọc độ cao đã lưu. Trình duyệt chặn localStorage thì coi như chưa có. */
function readY() {
    try {
        const raw = localStorage.getItem(Y_KEY)
        const y = raw === null ? NaN : Number(raw)
        if (Number.isFinite(y)) return y
    } catch {
        // bỏ qua: chỉ là tiện ích, không có cũng chạy bình thường
    }
    return null
}

/** Lưu độ cao của nút chat. Trình duyệt chặn localStorage thì bỏ qua. */
function saveY(y) {
    try {
        localStorage.setItem(Y_KEY, String(y))
    } catch {
        // bỏ qua
    }
}

/** Đọc kích thước khung đã lưu. Dữ liệu hỏng hoặc trình duyệt chặn thì coi như chưa có. */
function readSize() {
    try {
        const raw = localStorage.getItem(SIZE_KEY)
        if (raw === null) return null
        const size = JSON.parse(raw)
        if (Number.isFinite(size?.w) && Number.isFinite(size?.h)) return { w: size.w, h: size.h }
    } catch {
        // bỏ qua: chuỗi hỏng hoặc localStorage bị chặn
    }
    return null
}

/** Lưu kích thước khung. Trình duyệt chặn localStorage thì bỏ qua. */
function saveSize(size) {
    try {
        localStorage.setItem(SIZE_KEY, JSON.stringify(size))
    } catch {
        // bỏ qua
    }
}

/**
 * Kích thước vùng nội dung. Dùng clientWidth/clientHeight của <html> chứ không window.innerWidth:
 * innerWidth tính cả thanh cuộn, lấy nó thì nút và khung bị đẩy nằm đè lên thanh cuộn.
 */
function viewportSize() {
    const el = document.documentElement
    return { w: el.clientWidth, h: el.clientHeight }
}

/** Giữ nút nằm trong màn hình, kể cả sau khi đổi kích thước cửa sổ. */
function clampY(y) {
    const max = Math.max(EDGE, viewportSize().h - FAB - EDGE)
    return Math.min(Math.max(y, EDGE), max)
}

/**
 * Ép một chiều của khung vào khoảng [min, trần]. Màn hình quá nhỏ (trần còn thấp hơn min) thì trần thắng,
 * vì thà khung bé hơn mức dễ đọc còn hơn tràn ra ngoài màn hình.
 */
function clampSide(value, min, max) {
    return Math.min(Math.max(value, Math.min(min, max)), max)
}

/** Bề ngang hợp lệ: không quá hẹp, không vượt quá bề ngang màn hình trừ hai mép. */
function clampW(w) {
    return clampSide(w, MIN_W, viewportSize().w - EDGE * 2)
}

/** Chiều cao hợp lệ: không quá thấp, và còn chừa chỗ cho thanh điều hướng phía trên. */
function clampH(h) {
    return clampSide(h, MIN_H, viewportSize().h - 140)
}

/** Độ cao mặc định của nút chat: gần đáy màn hình. */
function defaultY() {
    return viewportSize().h - FAB - 24
}

/**
 * Khung chat nổi bám lề phải, kéo lên xuống được, hiện trên mọi trang cho khách đã đăng nhập. Nó nối tiếp cuộc trò
 * chuyện gần nhất; muốn xem lại toàn bộ lịch sử thì vào trang /chat. Chỉ gọi API khi khách mở khung lần đầu, không tải
 * sẵn ở mọi trang. Thu nhỏ cửa sổ thì nút được kéo vào lại trong màn hình, có tin mới thì cuộn xuống, nhấn Esc thì
 * đóng. Nút nằm ở lề phải; khung canh cùng mép phải với nút, nằm trên nếu còn chỗ, không thì nằm dưới. Khách tự đổi
 * được kích thước khung bằng tay nắm ở góc trái (bấm đúp để về mặc định), cỡ đã chọn được nhớ lại cho lần sau. Admin
 * không thấy khung này: tư vấn mua hàng là việc của khách.
 */
export default function ChatWidget() {
    const { token, user, logout } = useAuth()
    const isCustomer = Boolean(token) && user?.role !== 'ADMIN'

    const [open, setOpen] = useState(false)
    const [y, setY] = useState(() => clampY(readY() ?? defaultY()))
    const [size, setSize] = useState(() => readSize() ?? { w: DEF_W, h: DEF_H })
    const [viewport, setViewport] = useState(viewportSize)

    const [loaded, setLoaded] = useState(false)       // đã nạp cuộc gần nhất chưa
    const [sessionId, setSessionId] = useState('')
    const [vehicle, setVehicle] = useState(null)
    const [profileId, setProfileId] = useState('')    // xe mặc định cho cuộc mới
    const [messages, setMessages] = useState([])
    const [text, setText] = useState('')
    const [sending, setSending] = useState(false)
    const [error, setError] = useState('')

    const logRef = useRef(null)
    const yRef = useRef(y)            // độ cao mới nhất, dùng lúc thả chuột để lưu
    const dragRef = useRef(null)
    const sizeRef = useRef(size)      // kích thước mới nhất, dùng lúc thả chuột để lưu
    const resizeRef = useRef(null)

    /** Đặt độ cao mới cho nút chat, không cho ra khỏi màn hình. */
    const moveY = useCallback((next) => {
        const safe = clampY(next)
        yRef.current = safe
        setY(safe)
    }, [])

    useEffect(() => {
        /** Cửa sổ đổi kích thước thì tính lại vị trí nút. */
        function onResize() {
            setViewport(viewportSize())
            moveY(yRef.current)
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [moveY])

    useEffect(() => {
        if (!open || loaded || !isCustomer) return undefined
        let ignore = false

        /** Tải cuộc trò chuyện gần nhất và xe mặc định của khách. */
        async function load() {
            try {
                const [sessions, profiles] = await Promise.all([
                    client.get('/chat-sessions'),
                    client.get('/vehicle-profiles'),
                ])
                if (ignore) return
                setProfileId(profiles.data[0]?.profileId ?? '')

                const newest = sessions.data[0]
                if (newest) {
                    const detail = await client.get(`/chat-sessions/${encodeURIComponent(newest.sessionId)}`)
                    if (ignore) return
                    setSessionId(newest.sessionId)
                    setMessages(detail.data.messages)
                    setVehicle(detail.data.vehicle ?? null)
                }
            } catch (err) {
                if (ignore) return
                if (err.response?.status === 401) logout()
                else setError(apiError(err, 'Không tải được cuộc trò chuyện.'))
            } finally {
                if (!ignore) setLoaded(true)
            }
        }

        load()
        return () => { ignore = true }
    }, [open, loaded, isCustomer, logout])

    useEffect(() => {
        const el = logRef.current
        if (el) el.scrollTop = el.scrollHeight
    }, [messages.length, sending, open])

    useEffect(() => {
        if (!open) return undefined
        function onKey(e) { if (e.key === 'Escape') setOpen(false) }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open])

    if (!isCustomer) return null

    /** Bắt đầu kéo (chỉ nút chuột trái). */
    function startDrag(event, { toggleOnClick }) {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        dragRef.current = { dy: event.clientY - yRef.current, moved: false, toggleOnClick }
    }

    /** Đang kéo: chưa đi đủ xa thì vẫn coi là đang bấm. */
    function onDragMove(event) {
        const drag = dragRef.current
        if (!drag) return
        const next = event.clientY - drag.dy
        if (!drag.moved) {
            if (Math.abs(next - yRef.current) <= DRAG_SLOP) return
            drag.moved = true
        }
        moveY(next)
    }

    /** Thả chuột: nếu đã kéo thì lưu vị trí, nếu chỉ bấm thì mở hoặc đóng khung. */
    function endDrag() {
        const drag = dragRef.current
        dragRef.current = null
        if (!drag) return
        if (drag.moved) saveY(yRef.current)
        else if (drag.toggleOnClick) setOpen((v) => !v)
    }

    const fabX = Math.max(EDGE, viewport.w - FAB - RIGHT)
    const panelW = clampW(size.w)
    const panelH = clampH(size.h)
    const left = Math.max(EDGE, fabX + FAB - panelW)
    const above = y - GAP - panelH >= EDGE
    const top = above ? y - GAP - panelH : Math.min(y + FAB + GAP, viewport.h - panelH - EDGE)

    /**
     * Chỗ trống còn lại ở phía khung đang nằm. Kéo cao quá chỗ này thì khung sẽ lật sang phía kia giữa lúc đang
     * kéo, nên lấy nó làm trần cho chiều cao.
     */
    function roomFor(isAbove) {
        const vh = viewportSize().h
        return isAbove ? yRef.current - GAP - EDGE : vh - EDGE - (yRef.current + FAB + GAP)
    }

    /** Bắt đầu kéo đổi kích thước. Chặn sự kiện để tay nắm ở góc trên không kéo luôn cả khung đi. */
    function startResize(event) {
        if (event.button !== 0) return
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        resizeRef.current = { x: event.clientX, y: event.clientY, w: panelW, h: panelH, above }
    }

    /** Kéo sang trái là rộng ra; kéo ra xa nút tròn là cao lên, bất kể khung đang nằm trên hay dưới nút. */
    function onResizeMove(event) {
        const r = resizeRef.current
        if (!r) return
        const dh = r.above ? r.y - event.clientY : event.clientY - r.y
        const ceiling = Math.max(roomFor(r.above), MIN_H)
        const next = {
            w: clampW(r.w + (r.x - event.clientX)),
            h: Math.min(clampH(r.h + dh), ceiling),
        }
        sizeRef.current = next
        setSize(next)
    }

    /** Thả chuột: nhớ kích thước cho lần mở sau. */
    function endResize() {
        if (!resizeRef.current) return
        resizeRef.current = null
        saveSize(sizeRef.current)
    }

    /** Bấm đúp vào tay nắm: về lại cỡ mặc định. */
    function resetSize() {
        const next = { w: DEF_W, h: DEF_H }
        sizeRef.current = next
        setSize(next)
        saveSize(next)
    }

    /**
     * Gửi câu hỏi: hiện tạm câu của khách, tạo cuộc trò chuyện nếu chưa có. Gửi lỗi thì bỏ dòng tạm và trả lại chữ để
     * khách gửi lại.
     */
    async function send(event) {
        event.preventDefault()
        const content = text.trim()
        if (!content || sending) return

        const base = messages
        const optimistic = {
            messageId: `tmp-${Date.now()}`, sender: 'CUSTOMER',
            content, sentAt: null, status: null, products: [],
        }
        setSending(true)
        setError('')
        setMessages([...base, optimistic])
        setText('')

        let id = sessionId
        try {
            if (!id) {
                const created = await client.post('/chat-sessions', profileId ? { profileId } : undefined)
                id = created.data.sessionId
                setSessionId(id)
                setVehicle(created.data.vehicle ?? null)
            }
            const res = await client.post(
                `/chat-sessions/${encodeURIComponent(id)}/messages`,
                { content },
                { timeout: SEND_TIMEOUT_MS },
            )
            setMessages([...base, res.data.customerMessage, res.data.assistantMessage])
        } catch (err) {
            if (err.response?.status === 401) { logout(); return }
            setMessages(base)
            setText(content)
            setError(err.code === 'ECONNABORTED'
                ? 'Trợ lý trả lời quá lâu. Mở trang Hỏi AI để xem câu trả lời nếu đã có.'
                : apiError(err, 'Không gửi được câu hỏi.'))
        } finally {
            setSending(false)
        }
    }

    /** Enter để gửi, Shift+Enter để xuống dòng. */
    function onKeyDown(event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            event.currentTarget.form.requestSubmit()
        }
    }

    /** Bắt đầu cuộc trò chuyện mới. */
    function startNew() {
        setSessionId('')
        setMessages([])
        setVehicle(null)
        setError('')
    }

    return (
        <>
            <button
                type="button"
                className={open ? 'chat-fab chat-fab--open' : 'chat-fab'}
                style={{ left: fabX, top: y }}
                aria-label={open ? 'Đóng khung tư vấn' : 'Mở khung tư vấn'}
                aria-expanded={open}
                onPointerDown={(e) => startDrag(e, { toggleOnClick: true })}
                onPointerMove={onDragMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
            >
                {open ? <CloseIcon /> : <ChatIcon />}
            </button>

            {open && (
                <section className="chat-widget" style={{ left, top, width: panelW, height: panelH }}
                         aria-label="Tư vấn mua hàng">
                    <header
                        className="chat-widget__head"
                        onPointerDown={(e) => startDrag(e, { toggleOnClick: false })}
                        onPointerMove={onDragMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                    >
                        <div className="chat-widget__title">
                            <strong>Trợ lý MotoParts</strong>
                            <span>{vehicle ? `Đang tư vấn cho ${vehicle.label}` : 'Kéo để di chuyển, kéo góc để đổi cỡ'}</span>
                        </div>
                        <button type="button" className="chat-widget__new" disabled={sending}
                                title="Bắt đầu một cuộc trò chuyện mới"
                                onPointerDown={(e) => e.stopPropagation()} onClick={startNew}>
                            + Trò chuyện mới
                        </button>
                    </header>

                    <span
                        className={above ? 'chat-widget__grip chat-widget__grip--top' : 'chat-widget__grip chat-widget__grip--bottom'}
                        role="button"
                        tabIndex={-1}
                        aria-label="Kéo để đổi kích thước khung, bấm đúp để về cỡ mặc định"
                        title="Kéo để phóng to thu nhỏ, bấm đúp để về cỡ mặc định"
                        onPointerDown={startResize}
                        onPointerMove={onResizeMove}
                        onPointerUp={endResize}
                        onPointerCancel={endResize}
                        onDoubleClick={resetSize}
                    >
                        <GripIcon above={above} />
                    </span>

                    <div className="chat-widget__log" ref={logRef}>
                        {!loaded && <p className="chat-widget__note">Đang tải...</p>}
                        {loaded && messages.length === 0 && !error && (
                            <p className="chat-widget__note">
                                Cho biết xe và nhu cầu của bạn, trợ lý sẽ gợi ý sản phẩm đang bán trong cửa hàng.
                            </p>
                        )}
                        <ChatMessageList messages={messages} pending={sending} />
                    </div>

                    {error && <p className="chat-widget__error" role="alert">{error}</p>}

                    <form className="chat-widget__form" onSubmit={send}>
                        <textarea
                            value={text}
                            rows={2}
                            maxLength={MAX_LENGTH}
                            disabled={sending || !loaded}
                            placeholder="Ví dụ: nhớt cho Honda Wave 2015 dưới 200k"
                            aria-label="Câu hỏi của bạn"
                            onChange={(e) => setText(e.target.value)}
                            onKeyDown={onKeyDown}
                        />
                        <button type="submit" disabled={sending || !loaded || text.trim() === ''}>Gửi</button>
                    </form>

                    <footer className="chat-widget__foot">
                        <Link to="/chat" onClick={() => setOpen(false)}>Xem tất cả cuộc trò chuyện →</Link>
                    </footer>
                </section>
            )}
        </>
    )
}

/** Biểu tượng bong bóng chat. */
function ChatIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.1A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z" />
        </svg>
    )
}

/** Biểu tượng dấu đóng. */
function CloseIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
        </svg>
    )
}

/** Hai vạch chéo của tay nắm, vẽ vuông góc với hướng kéo nên đổi chiều theo góc đang dùng. */
function GripIcon({ above }) {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor"
             strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            {above
                ? <path d="M1 13 13 1M1 7.5 7.5 1" />
                : <path d="M1 1 13 13M1 6.5 7.5 13" />}
        </svg>
    )
}