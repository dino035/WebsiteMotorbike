/**
 * Tạo hàng loạt phụ tùng cho bản JSP (WebsiteMotorbike), thay cho việc nhập tay ở tab Quản trị.
 *
 * Khác với seed-products.mjs bên tiểu luận: bản JSP không có REST API, nên script này đăng nhập
 * bằng biểu mẫu /login rồi giữ cookie JSESSIONID, sau đó gửi biểu mẫu /products/add và /admin/stock
 * y như trình duyệt làm.
 *
 * Cách chạy (PowerShell):
 *
 *   $env:BASE_URL       = "http://localhost:8080/WebsiteMotorbike_war_exploded"
 *   $env:ADMIN_EMAIL    = "email admin"
 *   $env:ADMIN_PASSWORD = "mật khẩu admin"
 *   $env:STOCK          = "20"        # số lượng nhập kho cho mỗi món, để 0 thì không nhập
 *   node seed-parts-jsp.mjs --dry     # xem trước, không ghi gì
 *   node seed-parts-jsp.mjs           # chạy thật
 *
 * Chạy lại được: phụ tùng đã có cùng tên thì bỏ qua, chỉ nhập kho thêm.
 * Cần Node 18 trở lên (dùng fetch và FormData có sẵn).
 *
 * Giá là mức tham khảo lấy từ seed-products.mjs của bản tiểu luận. Sửa thẳng trong mảng PARTS
 * bên dưới trước khi chạy nếu muốn giá khác.
 */

const BASE = (process.env.BASE_URL || 'http://localhost:8080/WebsiteMotorbike_war_exploded').replace(/\/$/, '')
const EMAIL = process.env.ADMIN_EMAIL
const PASSWORD = process.env.ADMIN_PASSWORD
const STOCK = Number(process.env.STOCK ?? 20)
const DRY = process.argv.includes('--dry')
const IMG_DIR = process.env.IMG_DIR || 'anh-phu-tung'

import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

/** Bỏ dấu tiếng Việt, chữ thường, ký tự lạ thành gạch ngang: tên sản phẩm -> tên file ảnh. */
function slug(s) {
    return s.replace(/đ/g, 'd').replace(/Đ/g, 'D')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** Tìm ảnh theo tên sản phẩm. Trả null nếu không có file nào khớp. */
function timAnh(ten, hau = '') {
    const goc = slug(ten) + hau
    for (const duoi of ['.jpg', '.jpeg', '.png']) {
        const duongDan = join(IMG_DIR, goc + duoi)
        if (existsSync(duongDan)) {
            return {
                duongDan,
                tenFile: goc + duoi,
                kieu: duoi === '.png' ? 'image/png' : 'image/jpeg',
            }
        }
    }
    return null
}


// partOrigin: GENUINE (Chính hãng) | AFTERMARKET (Phụ tùng bên thứ 3)
const PARTS = [
    // Nhớt
    { name: 'Nhớt Mobil Super Moto Scooter 10W-40 0.8L', price: 89000, partType: 'Nhớt', partOrigin: 'AFTERMARKET' },
    { name: 'Nhớt Quatex 4T 20W-50 1L', price: 74000, partType: 'Nhớt', partOrigin: 'AFTERMARKET' },
    { name: 'Nhớt Kixx Ultra 4T 10W-40 1L', price: 95000, partType: 'Nhớt', partOrigin: 'AFTERMARKET' },
    { name: 'Nhớt Motul 3100 Gold 4T 10W-40 1L', price: 145000, partType: 'Nhớt', partOrigin: 'AFTERMARKET' },

    // Bugi
    { name: 'Bugi NGK C7HSA chân ngắn', price: 15000, partType: 'Bugi', partOrigin: 'GENUINE' },
    { name: 'Bugi NGK CPR7EA-9 chân dài', price: 85000, partType: 'Bugi', partOrigin: 'GENUINE' },
    { name: 'Bugi NGK Iridium CPR8EAIX-9', price: 245000, partType: 'Bugi', partOrigin: 'GENUINE' },

    // Ắc quy
    { name: 'Ắc quy Globe WP5S-3BP 12V-5Ah', price: 350000, partType: 'Ắc quy', partOrigin: 'AFTERMARKET' },
    { name: 'Ắc quy GS GT7A-H 12V-7Ah', price: 560000, partType: 'Ắc quy', partOrigin: 'GENUINE' },
    { name: 'Ắc quy GS GT6A 12V-6Ah', price: 420000, partType: 'Ắc quy', partOrigin: 'GENUINE' },

    // Lốp
    { name: 'Lốp Casumina 80/90-14', price: 320000, partType: 'Lốp', partOrigin: 'AFTERMARKET' },
    { name: 'Lốp Michelin City Grip 2 80/90-14', price: 780000, partType: 'Lốp', partOrigin: 'AFTERMARKET' },
    { name: 'Lốp IRC NR77 70/90-17', price: 250000, partType: 'Lốp', partOrigin: 'GENUINE' },
    { name: 'Lốp Michelin Pilot Street 70/90-17', price: 520000, partType: 'Lốp', partOrigin: 'AFTERMARKET' },

    // Phanh
    { name: 'Má phanh đĩa Nissin', price: 150000, partType: 'Phanh', partOrigin: 'GENUINE' },
    { name: 'Má phanh đĩa Brembo', price: 450000, partType: 'Phanh', partOrigin: 'AFTERMARKET' },

    // Nhông xích
    { name: 'Bộ nhông sên dĩa Jomthai Asahi (Mặt Trời)', price: 150000, partType: 'Nhông xích', partOrigin: 'AFTERMARKET' },
    { name: 'Bộ nhông dĩa Recto + sên RK 428', price: 430000, partType: 'Nhông xích', partOrigin: 'AFTERMARKET' },

    // Nước làm mát
    { name: 'Nước làm mát Motul Motocool Expert', price: 165000, partType: 'Nước làm mát', partOrigin: 'AFTERMARKET' },

    // Dầu phanh
    { name: 'Dầu phanh Castrol Brake Fluid DOT 3 1L', price: 45000, partType: 'Dầu phanh', partOrigin: 'AFTERMARKET' },
    { name: 'Dầu phanh Motul DOT 4', price: 120000, partType: 'Dầu phanh', partOrigin: 'AFTERMARKET' },
    { name: 'Dầu phanh Motul RBF 600', price: 350000, partType: 'Dầu phanh', partOrigin: 'AFTERMARKET' },

    // Lọc gió
    { name: 'Lọc gió xe số Honda chính hãng', price: 60000, partType: 'Lọc gió', partOrigin: 'GENUINE' },
    { name: 'Lọc gió Honda Winner X chính hãng', price: 110000, partType: 'Lọc gió', partOrigin: 'GENUINE' },
    { name: 'Lọc gió xe số Yamaha chính hãng', price: 60000, partType: 'Lọc gió', partOrigin: 'GENUINE' },
    { name: 'Lọc gió xe ga Yamaha chính hãng', price: 95000, partType: 'Lọc gió', partOrigin: 'GENUINE' },
    { name: 'Lọc gió Yamaha Exciter chính hãng', price: 110000, partType: 'Lọc gió', partOrigin: 'GENUINE' },
    { name: 'Lọc gió xe ga SYM chính hãng', price: 85000, partType: 'Lọc gió', partOrigin: 'GENUINE' },
    { name: 'Lọc gió xe ga Piaggio chính hãng', price: 180000, partType: 'Lọc gió', partOrigin: 'GENUINE' },
    { name: 'Lọc gió xe côn tay Suzuki chính hãng', price: 110000, partType: 'Lọc gió', partOrigin: 'GENUINE' },
]

// ---------------------------------------------------------------------------
// Phiên đăng nhập: tự giữ cookie, vì fetch của Node không có hộp cookie sẵn
// ---------------------------------------------------------------------------

let cookie = ''

function nhoCookie(res) {
    const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : []
    for (const c of raw) {
        const phan = c.split(';')[0]
        if (phan.startsWith('JSESSIONID=')) cookie = phan
    }
}

async function goi(duongDan, tuyChon = {}) {
    const res = await fetch(BASE + duongDan, {
        ...tuyChon,
        redirect: 'manual',
        // website chỉ nhận POST có Origin của chính nó (SameOriginFilter)
        headers: { origin: new URL(BASE).origin, ...(tuyChon.headers || {}), ...(cookie ? { cookie } : {}) },
    })
    nhoCookie(res)
    return res
}

async function dangNhap() {
    await goi('/login')   // lấy JSESSIONID đầu tiên
    const res = await goi('/login', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ email: EMAIL, password: PASSWORD }).toString(),
    })
    // Đăng nhập đúng thì servlet chuyển hướng; sai thì trả lại trang đăng nhập kèm lỗi
    if (res.status < 300 || res.status >= 400) {
        throw new Error('Đăng nhập thất bại, kiểm tra ADMIN_EMAIL và ADMIN_PASSWORD')
    }
}

// ---------------------------------------------------------------------------
// Đọc danh sách phụ tùng đang có từ trang /admin/stock
// ---------------------------------------------------------------------------

function boThoat(s) {
    return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#039;/g, "'").trim()
}

async function dangCo() {
    const res = await goi('/admin/stock')
    if (res.status !== 200) {
        throw new Error('Không mở được /admin/stock (mã ' + res.status + '), tài khoản có phải admin không?')
    }
    const html = await res.text()
    const bang = new Map()
    const re = /admin\/stock\?id=([^"]+)"[\s\S]*?>([\s\S]*?)<\/a>/g
    let m
    while ((m = re.exec(html)) !== null) {
        bang.set(boThoat(m[2]), m[1])
    }
    return bang
}

// ---------------------------------------------------------------------------
// Tạo phụ tùng và nhập kho
// ---------------------------------------------------------------------------

async function taoPhuTung(p) {
    const anh = timAnh(p.name)
    if (!anh) throw new Error('không có ảnh ' + slug(p.name) + '.jpg trong ' + IMG_DIR)

    const form = new FormData()
    form.append('product', 'SparePart')
    form.append('name', p.name)
    form.append('price', String(p.price))
    form.append('status', 'AVAILABLE')
    form.append('partType', p.partType)
    form.append('partOrigin', p.partOrigin)
    form.append('photos', new Blob([readFileSync(anh.duongDan)], { type: anh.kieu }), anh.tenFile)

    const res = await goi('/products/add', { method: 'POST', body: form })
    // Thành công thì chuyển hướng về danh sách; lỗi thì trả lại biểu mẫu với mã 200
    if (res.status < 300 || res.status >= 400) {
        throw new Error('máy chủ trả mã ' + res.status + ', xem lại dữ liệu của mục này')
    }
}

async function nhapKho(productId, soLuong) {
    const res = await goi('/admin/stock', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            productId,
            quantity: String(soLuong),
            note: 'Nhập kho ban đầu bằng seed-parts-jsp',
        }).toString(),
    })
    if (res.status < 300 || res.status >= 400) {
        throw new Error('nhập kho trả mã ' + res.status)
    }
}

// ---------------------------------------------------------------------------

async function chay() {
    if (!EMAIL || !PASSWORD) {
        console.error('Thiếu ADMIN_EMAIL hoặc ADMIN_PASSWORD trong biến môi trường.')
        process.exit(1)
    }

    console.log('Máy chủ :', BASE)
    console.log('Nhập kho:', STOCK > 0 ? STOCK + ' sản phẩm mỗi món' : 'không nhập')
    console.log(DRY ? 'Chế độ XEM TRƯỚC, không ghi gì.\n' : '')

    await dangNhap()
    const daCo = await dangCo()
    console.log('Trong hệ thống đang có', daCo.size, 'phụ tùng.\n')

    let them = 0, boQua = 0, loi = 0

    for (const p of PARTS) {
        if (daCo.has(p.name)) {
            boQua++
            console.log('  bỏ qua (đã có)  ', p.name)
            continue
        }
        if (DRY) {
            const anh = timAnh(p.name)
            if (anh) {
                them++
                console.log('  sẽ tạo          ', p.name, '-', p.price.toLocaleString('vi-VN'), 'đ', '| ảnh', anh.tenFile)
            } else {
                loi++
                console.log('  THIẾU ẢNH       ', p.name, '-> cần', slug(p.name) + '.jpg')
            }
            continue
        }
        try {
            await taoPhuTung(p)
            them++
            console.log('  đã tạo          ', p.name)
        } catch (e) {
            loi++
            console.log('  LỖI             ', p.name, '-', e.message)
        }
    }

    console.log('\nTạo mới:', them, ' Bỏ qua:', boQua, ' Lỗi:', loi)

    if (DRY || STOCK < 1) {
        console.log(DRY ? '\nChạy lại không có --dry để ghi thật.' : '')
        return
    }

    // Đọc lại danh sách để lấy mã của cả món cũ lẫn món vừa tạo
    const tatCa = await dangCo()
    console.log('\nNhập kho cho', tatCa.size, 'phụ tùng...')

    let nhap = 0
    for (const [ten, id] of tatCa) {
        try {
            await nhapKho(id, STOCK)
            nhap++
        } catch (e) {
            console.log('  LỖI nhập kho    ', ten, '-', e.message)
        }
    }
    console.log('Đã nhập kho', nhap, 'món, mỗi món', STOCK, 'sản phẩm.')
}

chay().catch((e) => {
    console.error('\nDừng lại:', e.message)
    process.exit(1)
})
