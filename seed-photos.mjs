/**
 * Tải ảnh hàng loạt cho phụ tùng VÀ xe máy, rồi tự chuyển sang tình trạng Có sẵn.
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
 * VÌ SAO FILE NÀY NHẬP seed-motorbikes.mjs: để bật Có sẵn cho một chiếc xe,
 * backend bắt gửi lại đầy đủ thông tin xe, trong đó có số khung và số máy. Mà
 * API đọc chi tiết sản phẩm lại KHÔNG trả về hai trường đó. Nên script lấy
 * chúng từ danh sách BIKES trong seed-motorbikes.mjs. Xe không nằm trong danh
 * sách đó (mấy xe demo nhập tay trước đây) vẫn được tải ảnh, chỉ là phải tự vào
 * tab Quản trị bật Có sẵn.
 */

import { readdirSync, readFileSync } from 'node:fs'
import { extname, basename, join } from 'node:path'
import { BIKES, prepare as chuanBiXe } from './seed-motorbikes.mjs'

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
        .replace(/[̀-ͯ]/g, '')   // bỏ dấu thanh
        .replace(/đ/gi, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
}

/** Bỏ hậu tố -1, -2 ở cuối tên file (dùng cho sản phẩm có nhiều ảnh). */
function boSoThuTu(s) {
    return s.replace(/\s+\d+$/, '').trim()
}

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

async function uploadAnh(nhanh, productId, duongDan, token) {
    const duoi = extname(duongDan).toLowerCase()
    const buf = readFileSync(duongDan)
    const form = new FormData()
    form.append('file', new Blob([buf], { type: KIEU_MIME[duoi] || 'application/octet-stream' }),
        basename(duongDan))

    const res = await fetch(`${API}/admin/${nhanh}/${encodeURIComponent(productId)}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },   // KHÔNG đặt Content-Type: fetch tự thêm boundary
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
 * Dựng phần thân của lệnh cập nhật để bật Có sẵn.
 * Phụ tùng: lấy hết từ API. Xe máy: lấy số khung, số máy từ seed-motorbikes.mjs
 * vì API không trả về chúng.
 */
function thanLenhBatCoSan(loai, ct, soKhungTheoTen) {
    if (loai.type === 'sparepart') {
        return {
            name: ct.name,
            price: ct.price,
            status: 'AVAILABLE',
            partType: ct.sparePart?.partType,
            partOrigin: ct.sparePart?.partOrigin,
        }
    }

    const m = ct.motorbike
    if (!m) throw new Error('Phản hồi thiếu phần thông tin xe')
    if (!m.condition) {
        throw new Error('Xe chưa được chấm điểm tình trạng, backend không cho bật Có sẵn')
    }

    const soMay = soKhungTheoTen.get(chuanHoa(ct.name))
    if (!soMay) {
        throw new Error('Không có số khung/số máy của xe này trong seed-motorbikes.mjs, '
            + 'hãy vào tab Quản trị bật Có sẵn bằng tay')
    }

    return {
        name: ct.name,
        price: ct.price,
        status: 'AVAILABLE',
        brand: m.brand,
        model: m.model,
        registrationYear: m.registrationYear,
        ownerCount: m.ownerCount,
        accidentHistory: m.accidentHistory,
        chassisNumber: soMay.chassisNumber,
        engineNumber: soMay.engineNumber,
        odometerAtIntake: m.odometerAtIntake,
    }
}

async function main() {
    if (!EMAIL || !PASSWORD) {
        console.error('Thiếu ADMIN_EMAIL hoặc ADMIN_PASSWORD. Xem hướng dẫn ở đầu file.')
        process.exit(1)
    }

    // Sinh số khung, số máy của các xe trong seed-motorbikes.mjs để tra lại sau.
    chuanBiXe()
    const soKhungTheoTen = new Map(
        BIKES.map((b) => [chuanHoa(b.name), { chassisNumber: b.chassisNumber, engineNumber: b.engineNumber }]),
    )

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

        // thumbnailUrl khác null nghĩa là sản phẩm đã có ít nhất một ảnh.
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

            // Sản phẩm đã có ảnh từ lần chạy trước thì bỏ qua, nếu không chạy
            // lại script sẽ chồng thêm một bản sao của từng ảnh. daCoAnhTuTruoc
            // chụp lại trạng thái lúc bắt đầu, nên nhiều ảnh của CÙNG một sản
            // phẩm trong một lần chạy vẫn lên đủ.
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
                    const ct = await call(`/products/${encodeURIComponent(id)}`, { token })
                    if (ct.status === 'AVAILABLE') continue
                    if (!ct.photos || ct.photos.length === 0) continue

                    const body = thanLenhBatCoSan(loai, ct, soKhungTheoTen)
                    await call(`/admin/${loai.nhanh}/${encodeURIComponent(id)}`, {
                        method: 'PUT',
                        token,
                        body,
                    })
                    daBat++
                    console.log(`   Có sẵn: ${ct.name}`)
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
