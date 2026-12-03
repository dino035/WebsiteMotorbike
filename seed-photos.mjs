/**
 * Tải ảnh hàng loạt cho phụ tùng VÀ xe máy, rồi tự chuyển sang tình trạng Có sẵn.
 * Phụ tùng chỉ chuyển được khi đã có hàng trong kho (nhập ở tab Quản trị); chưa
 * nhập thì ảnh vẫn tải lên, còn bước chuyển tình trạng báo lỗi.
 *
 * CHUẨN BỊ:
 *   Tạo hai thư mục cạnh file này, bỏ ảnh vào thư mục tương ứng:
 *
 *     anh-phu-tung\   ảnh phụ tùng
 *     anh-xe-cu\      ảnh xe máy cũ
 *
 *   Thiếu một thư mục thì script bỏ qua loại đó, không báo lỗi.
 *
 *   Đặt tên file theo tên sản phẩm. Không cần giống hệt: script bỏ dấu, bỏ hoa
 *   thường, bỏ ký tự lạ rồi mới so.
 *
 *     Phụ tùng "Bugi NGK CPR7EA-9 chân dài" khớp với:
 *        bugi-ngk-cpr7ea-9-chan-dai.jpg
 *        Bugi NGK CPR7EA-9 chan dai.png
 *
 *     Xe "Honda Wave Alpha 110 2018 đỏ đen" khớp với:
 *        honda-wave-alpha-110-2018-do-den.jpg
 *
 *   Nhiều ảnh cho một sản phẩm: thêm -1, -2, -3 ở cuối tên file. Xe máy thường
 *   cần vài ảnh nên phần này hay dùng:
 *        honda-wave-alpha-110-2018-do-den-1.jpg
 *        honda-wave-alpha-110-2018-do-den-2.jpg
 *
 * CHẠY:
 *   $env:API_URL        = "https://motoparts-api-vjn0.onrender.com/api"
 *   $env:ADMIN_EMAIL    = "email admin"
 *   $env:ADMIN_PASSWORD = "mật khẩu admin"
 *   node seed-photos.mjs --dry     (chỉ đối chiếu tên, không tải gì)
 *   node seed-photos.mjs           (tải thật)
 *
 * Sản phẩm đã có ảnh thì script BỎ QUA, để chạy lại không bị chồng ảnh trùng.
 * Thêm --them-anh nếu muốn tải thêm ảnh cho những sản phẩm đã có.
 * Thêm --giu-het-hang nếu muốn tải ảnh mà chưa bật Có sẵn.
 *
 * Script chạy độc lập, không phụ thuộc seed-motorbikes.mjs: số khung và số máy
 * của xe được đọc qua GET /api/admin/motorbikes/{id}. Nhờ vậy xe nhập tay ở tab
 * Quản trị cũng được bật Có sẵn như xe do script tạo.
 */

import { readdirSync, readFileSync } from 'node:fs'
import { extname, basename, join } from 'node:path'

const API = process.env.API_URL || 'http://localhost:8080/api'
const EMAIL = process.env.ADMIN_EMAIL
const PASSWORD = process.env.ADMIN_PASSWORD
const DRY_RUN = process.argv.includes('--dry')
const GIU_HET_HANG = process.argv.includes('--giu-het-hang')
const THEM_ANH = process.argv.includes('--them-anh')

const DUOI_ANH = ['.jpg', '.jpeg', '.png', '.webp']

const KIEU_MIME = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
}

// Hai loại sản phẩm, mỗi loại một thư mục ảnh và một nhánh API riêng.
const CAC_LOAI = [
    { ten: 'phụ tùng', thuMuc: 'anh-phu-tung', type: 'sparepart', nhanh: 'spare-parts' },
    { ten: 'xe máy', thuMuc: 'anh-xe-cu', type: 'motorbike', nhanh: 'motorbikes' },
]

/** Bỏ dấu, bỏ hoa thường, gom mọi ký tự không phải chữ/số thành một dấu cách. */
function chuanHoa(s) {
    return s
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/đ/gi, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
}

/** Bỏ hậu tố -1, -2 ở cuối tên file (dùng cho sản phẩm có nhiều ảnh). */
function boSoThuTu(s) {
    return s.replace(/\s+\d+$/, '').trim()
}

/** Gọi API (kèm token nếu có) và trả về dữ liệu JSON; máy chủ báo lỗi thì ném lỗi kèm thông báo. */
async function call(path, { method = 'GET', token, body } = {}) {
    const res = await fetch(API + path, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    })
    const text = await res.text()
    let data = null
    try { data = text ? JSON.parse(text) : null } catch { data = text }
    if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`)
    return data
}

/** Tải một tệp ảnh lên cho sản phẩm. Không tự đặt Content-Type để fetch thêm boundary của multipart. */
async function uploadAnh(nhanh, productId, duongDan, token) {
    const duoi = extname(duongDan).toLowerCase()
    const buf = readFileSync(duongDan)
    const form = new FormData()
    form.append('file', new Blob([buf], { type: KIEU_MIME[duoi] || 'application/octet-stream' }),
        basename(duongDan))

    const res = await fetch(`${API}/admin/${nhanh}/${encodeURIComponent(productId)}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
    })
    const text = await res.text()
    let data = null
    try { data = text ? JSON.parse(text) : null } catch { data = text }
    if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`)
    return data
}

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms))
}

/** Đọc thư mục ảnh. Không có thư mục hoặc thư mục rỗng thì trả về mảng rỗng. */
function docThuMuc(thuMuc) {
    try {
        return readdirSync(thuMuc).filter((f) => DUOI_ANH.includes(extname(f).toLowerCase()))
    } catch {
        return []
    }
}

/** Gom cả kho của một loại, backend ép mỗi trang tối đa 50. */
async function docKho(type, token) {
    const ds = []
    for (let pageNo = 0; ; pageNo++) {
        const page = await call(`/products?type=${type}&size=50&page=${pageNo}`, { token })
        ds.push(...(page.items ?? []))
        if (pageNo + 1 >= (page.totalPages ?? 1)) break
    }
    return ds
}

/**
 * Bật Có sẵn cho một sản phẩm vừa có ảnh.
 * Trả về tên sản phẩm nếu thực sự đổi trạng thái, null nếu không cần đổi.
 * Ném lỗi khi backend từ chối, ví dụ phụ tùng chưa có hàng trong kho hoặc xe
 * chưa được chấm điểm tình trạng.
 *
 * Lệnh cập nhật bắt gửi lại toàn bộ thông tin sản phẩm, nên phải đọc trước rồi
 * gửi lại. Phụ tùng đọc qua endpoint công khai là đủ. Xe máy phải đọc qua
 * endpoint quản trị, vì chỉ nó mới trả về số khung và số máy — hai trường bắt
 * buộc khi cập nhật nhưng cố ý không có trong endpoint công khai.
 */
async function batCoSan(loai, id, token) {
    if (loai.type === 'sparepart') {
        const ct = await call(`/products/${encodeURIComponent(id)}`, { token })
        if (ct.status === 'AVAILABLE') return null
        if (!ct.photos || ct.photos.length === 0) return null

        await call(`/admin/spare-parts/${encodeURIComponent(id)}`, {
            method: 'PUT',
            token,
            body: {
                name: ct.name,
                price: ct.price,
                status: 'AVAILABLE',
                partType: ct.sparePart?.partType,
                partOrigin: ct.sparePart?.partOrigin,
            },
        })
        return ct.name
    }

    const res = await call(`/admin/motorbikes/${encodeURIComponent(id)}`, { token })
    const ct = res.product
    const m = ct?.motorbike
    if (!m) throw new Error('Phản hồi thiếu phần thông tin xe')
    if (ct.status === 'AVAILABLE') return null
    if (!ct.photos || ct.photos.length === 0) return null
    if (!m.condition) {
        throw new Error('Xe chưa được chấm điểm tình trạng, backend không cho bật Có sẵn')
    }

    await call(`/admin/motorbikes/${encodeURIComponent(id)}`, {
        method: 'PUT',
        token,
        body: {
            name: ct.name,
            price: ct.price,
            status: 'AVAILABLE',
            brand: m.brand,
            model: m.model,
            registrationYear: m.registrationYear,
            ownerCount: m.ownerCount,
            accidentHistory: m.accidentHistory,
            chassisNumber: res.chassisNumber,
            engineNumber: res.engineNumber,
            odometerAtIntake: m.odometerAtIntake,
        },
    })
    return ct.name
}

/**
 * Đối chiếu tên tệp trong các thư mục ảnh với tên sản phẩm, tải ảnh lên rồi bật Có sẵn. Sản phẩm đã có ảnh từ trước
 * khi chạy thì bỏ qua để không chồng ảnh trùng (trừ khi có --them-anh); trạng thái này được chụp lúc bắt đầu nên nhiều
 * ảnh của cùng một sản phẩm trong một lần chạy vẫn lên đủ. thumbnailUrl khác rỗng nghĩa là sản phẩm đã có ảnh.
 */
async function main() {
    if (!EMAIL || !PASSWORD) {
        console.error('Thiếu ADMIN_EMAIL hoặc ADMIN_PASSWORD. Xem hướng dẫn ở đầu file.')
        process.exit(1)
    }

    const viec = CAC_LOAI
        .map((loai) => ({ loai, tepAnh: docThuMuc(loai.thuMuc) }))
        .filter((v) => v.tepAnh.length > 0)

    if (viec.length === 0) {
        console.error('Không thấy ảnh nào. Tạo thư mục "anh-phu-tung" hoặc "anh-xe-cu" '
            + `cạnh file này rồi bỏ ảnh vào (chấp nhận ${DUOI_ANH.join(', ')}).`)
        process.exit(1)
    }

    console.log(`Máy chủ: ${API}`)
    for (const v of viec) console.log(`Thư mục ${v.loai.thuMuc} — ${v.tepAnh.length} tệp`)
    if (DRY_RUN) console.log('CHẾ ĐỘ THỬ: chỉ đối chiếu tên, không tải gì.')
    console.log('')

    console.log('Đang đăng nhập (máy chủ ngủ thì bước này mất vài phút)...')
    const auth = await call('/auth/login', { method: 'POST', body: { email: EMAIL, password: PASSWORD } })
    const token = auth.token
    console.log(`Đăng nhập xong: ${auth.user?.email ?? EMAIL}\n`)

    let daTai = 0
    let daBat = 0
    let boQua = 0
    let loi = 0
    const khongKhop = []

    for (const { loai, tepAnh } of viec) {
        console.log('═'.repeat(60))
        console.log(`${loai.ten.toUpperCase()}`)
        console.log('═'.repeat(60))

        const kho = await docKho(loai.type, token)
        console.log(`Kho có ${kho.length} ${loai.ten}.\n`)

        const chiMuc = kho.map((p) => ({ ...p, khoa: chuanHoa(p.name) }))
        const coAnhMoi = new Set()

        const daCoAnhTuTruoc = new Set(kho.filter((p) => p.thumbnailUrl).map((p) => p.productId))
        if (daCoAnhTuTruoc.size > 0 && !THEM_ANH) {
            console.log(`${daCoAnhTuTruoc.size} ${loai.ten} đã có ảnh, sẽ bỏ qua `
                + '(thêm --them-anh nếu muốn tải thêm ảnh cho chúng).\n')
        }

        for (const tep of tepAnh) {
            const khoaTep = boSoThuTu(chuanHoa(basename(tep, extname(tep))))

            let khop = chiMuc.filter((p) => p.khoa === khoaTep)
            if (khop.length === 0) {
                khop = chiMuc.filter((p) => p.khoa.includes(khoaTep) || khoaTep.includes(p.khoa))
            }

            if (khop.length === 0) {
                khongKhop.push(`${loai.thuMuc}/${tep}`)
                console.log(`KHÔNG KHỚP  ${tep}`)
                continue
            }
            if (khop.length > 1) {
                console.log(`MƠ HỒ       ${tep} khớp ${khop.length} ${loai.ten}:`)
                khop.forEach((p) => console.log(`            - ${p.name}`))
                console.log('            Đặt tên tệp cụ thể hơn rồi chạy lại.')
                continue
            }

            const sp = khop[0]

            if (!THEM_ANH && daCoAnhTuTruoc.has(sp.productId)) {
                boQua++
                console.log(`đã có ảnh   ${tep}  →  ${sp.name}`)
                continue
            }

            if (DRY_RUN) {
                console.log(`sẽ tải      ${tep}  →  ${sp.name}`)
                coAnhMoi.add(sp.productId)
                continue
            }
            try {
                await uploadAnh(loai.nhanh, sp.productId, join(loai.thuMuc, tep), token)
                daTai++
                coAnhMoi.add(sp.productId)
                console.log(`TẢI LÊN     ${tep}  →  ${sp.name}`)
            } catch (e) {
                loi++
                console.log(`LỖI         ${tep} — ${e.message}`)
            }
            await sleep(200)
        }

        if (!DRY_RUN && !GIU_HET_HANG && coAnhMoi.size > 0) {
            console.log(`\nChuyển sang Có sẵn (${loai.ten})...`)
            for (const id of coAnhMoi) {
                try {
                    const ten = await batCoSan(loai, id, token)
                    if (ten === null) continue
                    daBat++
                    console.log(`   Có sẵn: ${ten}`)
                } catch (e) {
                    loi++
                    console.log(`   LỖI bật Có sẵn (${id}): ${e.message}`)
                }
                await sleep(150)
            }
        }
        console.log('')
    }

    console.log('─'.repeat(60))
    console.log(`Ảnh đã tải:     ${daTai}`)
    console.log(`Bỏ qua (đã có): ${boQua}`)
    console.log(`Bật Có sẵn:     ${daBat}`)
    console.log(`Lỗi:            ${loi}`)
    if (khongKhop.length) {
        console.log('\nKhông khớp sản phẩm nào, đổi tên tệp rồi chạy lại:')
        khongKhop.forEach((f) => console.log(`  - ${f}`))
    }
}

main().catch((e) => {
    console.error('\nDừng vì lỗi:', e.message)
    process.exit(1)
})
