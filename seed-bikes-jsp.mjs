/**
 * Tạo hàng loạt xe máy cũ cho bản JSP (WebsiteMotorbike), thay cho việc nhập tay ở tab Quản trị.
 *
 * Dữ liệu lấy từ seed-motorbikes.mjs của bản tiểu luận: 23 chiếc, 5 hãng, 15 dòng xe,
 * sáu dòng có hơn một chiếc khác nhau về đời, số km và tình trạng.
 *
 * Bản JSP không có REST API nên script đăng nhập bằng biểu mẫu /login, giữ cookie JSESSIONID,
 * rồi gửi /products/add dạng multipart y như trình duyệt.
 *
 * Cách chạy (PowerShell):
 *
 *   $env:BASE_URL       = "http://localhost:8080/WebsiteMotorbike_war_exploded"
 *   $env:ADMIN_EMAIL    = "email admin"
 *   $env:ADMIN_PASSWORD = "mật khẩu admin"
 *   node seed-bikes-jsp.mjs --dry     # xem trước, không ghi gì
 *   node seed-bikes-jsp.mjs           # chạy thật
 *
 * Chạy lại được: xe đã có cùng tên thì bỏ qua.
 * Cần Node 18 trở lên.
 *
 * SỐ KHUNG VÀ SỐ MÁY LÀ DỮ LIỆU DEMO, sinh từ mã dòng xe cộng số thứ tự, không phải số thật
 * của xe nào. Bản JSP bắt buộc hai trường này không được rỗng nên phải có giá trị.
 *
 * Xe được tạo ở trạng thái Có sẵn kèm điểm tình trạng và ảnh lấy từ thư mục anh-xe-cu.
 */

const BASE = (process.env.BASE_URL || 'http://localhost:8080/WebsiteMotorbike_war_exploded').replace(/\/$/, '')
const EMAIL = process.env.ADMIN_EMAIL
const PASSWORD = process.env.ADMIN_PASSWORD
const DRY = process.argv.includes('--dry')
const IMG_DIR = process.env.IMG_DIR || 'anh-xe-cu'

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


const BIKES = [
    {
        name: 'Honda Wave Alpha 110 2018 đỏ đen', price: 13500000,
        brand: 'Honda', model: 'Wave Alpha', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 32000,
        accidentHistory: 'Không',
        modelCode: 'JA360', engineCode: 'JA36',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'FAIR', electrical: 'GOOD' },
    },
    {
        name: 'Honda Wave Alpha 110 2020 xanh', price: 15200000,
        brand: 'Honda', model: 'Wave Alpha', registrationYear: 2020,
        ownerCount: 1, odometerAtIntake: 19000,
        accidentHistory: 'Không',
        modelCode: 'JA360', engineCode: 'JA36',
        ratings: { engine: 'EXCELLENT', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Honda Wave Alpha 110 2015 trắng', price: 10800000,
        brand: 'Honda', model: 'Wave Alpha', registrationYear: 2015,
        ownerCount: 3, odometerAtIntake: 61000,
        accidentHistory: 'Thay dàn áo sau va quẹt năm 2019, khung nguyên bản',
        modelCode: 'JA360', engineCode: 'JA36',
        ratings: { engine: 'FAIR', brake: 'FAIR', tire: 'POOR', chain: 'FAIR', electrical: 'FAIR' },
    },
    {
        name: 'Honda Blade 110 2019 đen nhám', price: 14800000,
        brand: 'Honda', model: 'Blade', registrationYear: 2019,
        ownerCount: 1, odometerAtIntake: 23000,
        accidentHistory: 'Không',
        modelCode: 'JA470', engineCode: 'JA47',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Honda Future 125 FI 2017 đen bạc', price: 20500000,
        brand: 'Honda', model: 'Future', registrationYear: 2017,
        ownerCount: 2, odometerAtIntake: 47000,
        accidentHistory: 'Không',
        modelCode: 'JC530', engineCode: 'JC53',
        ratings: { engine: 'GOOD', brake: 'FAIR', tire: 'FAIR', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Honda Future 125 FI 2021 xanh đen', price: 26500000,
        brand: 'Honda', model: 'Future', registrationYear: 2021,
        ownerCount: 1, odometerAtIntake: 14500,
        accidentHistory: 'Không',
        modelCode: 'JC530', engineCode: 'JC53',
        ratings: { engine: 'EXCELLENT', brake: 'EXCELLENT', tire: 'GOOD', chain: 'GOOD', electrical: 'EXCELLENT' },
    },
    {
        name: 'Honda Vision 110 2017 trắng', price: 21000000,
        brand: 'Honda', model: 'Vision', registrationYear: 2017,
        ownerCount: 2, odometerAtIntake: 36000,
        accidentHistory: 'Không',
        modelCode: 'JF583', engineCode: 'JF58',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Honda Vision 110 2019 đỏ', price: 24000000,
        brand: 'Honda', model: 'Vision', registrationYear: 2019,
        ownerCount: 2, odometerAtIntake: 28500,
        accidentHistory: 'Trầy nhẹ ốp sườn bên trái',
        modelCode: 'JF583', engineCode: 'JF58',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'Honda Vision 110 2022 nâu', price: 29000000,
        brand: 'Honda', model: 'Vision', registrationYear: 2022,
        ownerCount: 1, odometerAtIntake: 9500,
        accidentHistory: 'Không',
        modelCode: 'JF813', engineCode: 'JF81',
        ratings: { engine: 'EXCELLENT', brake: 'EXCELLENT', tire: 'EXCELLENT', chain: 'GOOD', electrical: 'EXCELLENT' },
    },
    {
        name: 'Honda Air Blade 125 2016 đen đỏ', price: 23500000,
        brand: 'Honda', model: 'Air Blade', registrationYear: 2016,
        ownerCount: 2, odometerAtIntake: 45000,
        accidentHistory: 'Không',
        modelCode: 'JF630', engineCode: 'JF63',
        ratings: { engine: 'GOOD', brake: 'FAIR', tire: 'FAIR', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'Honda Air Blade 125 2020 xám', price: 31000000,
        brand: 'Honda', model: 'Air Blade', registrationYear: 2020,
        ownerCount: 1, odometerAtIntake: 19500,
        accidentHistory: 'Không',
        modelCode: 'KF930', engineCode: 'KF93',
        ratings: { engine: 'EXCELLENT', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Honda Winner X 150 2019 đen cam', price: 32000000,
        brand: 'Honda', model: 'Winner X', registrationYear: 2019,
        ownerCount: 2, odometerAtIntake: 29000,
        accidentHistory: 'Trầy ốp pô và gác chân do đổ xe, máy chưa bổ',
        modelCode: 'KF220', engineCode: 'KF22',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'FAIR', electrical: 'GOOD' },
    },
    {
        name: 'Yamaha Sirius FI 110 2018 xanh', price: 14500000,
        brand: 'Yamaha', model: 'Sirius', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 34000,
        accidentHistory: 'Không',
        modelCode: 'B9S10', engineCode: 'B9S1',
        ratings: { engine: 'GOOD', brake: 'FAIR', tire: 'FAIR', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Yamaha Sirius FI 110 2021 đỏ đen', price: 17200000,
        brand: 'Yamaha', model: 'Sirius', registrationYear: 2021,
        ownerCount: 1, odometerAtIntake: 13000,
        accidentHistory: 'Không',
        modelCode: 'B9S10', engineCode: 'B9S1',
        ratings: { engine: 'EXCELLENT', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Yamaha Exciter 150 2018 xanh GP', price: 29000000,
        brand: 'Yamaha', model: 'Exciter', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 37000,
        accidentHistory: 'Không',
        modelCode: 'B7U10', engineCode: 'B7U1',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'FAIR', electrical: 'GOOD' },
    },
    {
        name: 'Yamaha Exciter 155 VVA 2021 đen', price: 39000000,
        brand: 'Yamaha', model: 'Exciter', registrationYear: 2021,
        ownerCount: 1, odometerAtIntake: 14000,
        accidentHistory: 'Không',
        modelCode: 'B8M10', engineCode: 'B8M1',
        ratings: { engine: 'EXCELLENT', brake: 'EXCELLENT', tire: 'EXCELLENT', chain: 'GOOD', electrical: 'EXCELLENT' },
    },
    {
        name: 'Yamaha Janus 125 2019 trắng', price: 20000000,
        brand: 'Yamaha', model: 'Janus', registrationYear: 2019,
        ownerCount: 2, odometerAtIntake: 26000,
        accidentHistory: 'Không',
        modelCode: 'BJ710', engineCode: 'BJ71',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'Suzuki Raider R150 2018 xanh trắng', price: 28000000,
        brand: 'Suzuki', model: 'Raider R150', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 33000,
        accidentHistory: 'Trầy dàn áo bên phải, đã sơn lại',
        modelCode: 'FD150', engineCode: 'F486',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'FAIR', electrical: 'GOOD' },
    },
    {
        name: 'Suzuki Impulse 125 2016 đen', price: 15500000,
        brand: 'Suzuki', model: 'Impulse', registrationYear: 2016,
        ownerCount: 3, odometerAtIntake: 52000,
        accidentHistory: 'Không',
        modelCode: 'FW125', engineCode: 'F4A2',
        ratings: { engine: 'FAIR', brake: 'FAIR', tire: 'FAIR', chain: 'POOR', electrical: 'FAIR' },
    },
    {
        name: 'SYM Attila Elizabeth 125 2017 hồng', price: 16500000,
        brand: 'SYM', model: 'Attila Elizabeth', registrationYear: 2017,
        ownerCount: 2, odometerAtIntake: 39000,
        accidentHistory: 'Không',
        modelCode: 'VTE12', engineCode: 'VTE1',
        ratings: { engine: 'FAIR', brake: 'GOOD', tire: 'FAIR', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'SYM Elegant 110 2019 xanh ngọc', price: 13200000,
        brand: 'SYM', model: 'Elegant', registrationYear: 2019,
        ownerCount: 1, odometerAtIntake: 21000,
        accidentHistory: 'Không',
        modelCode: 'VSE11', engineCode: 'VSE1',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Piaggio Liberty 125 2018 trắng', price: 29500000,
        brand: 'Piaggio', model: 'Liberty', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 31000,
        accidentHistory: 'Không',
        modelCode: 'LB125', engineCode: 'M739',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'Piaggio Vespa Sprint 125 2020 vàng', price: 42000000,
        brand: 'Piaggio', model: 'Vespa Sprint', registrationYear: 2020,
        ownerCount: 1, odometerAtIntake: 16000,
        accidentHistory: 'Không',
        modelCode: 'VS125', engineCode: 'M818',
        ratings: { engine: 'EXCELLENT', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },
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
    await goi('/login')
    const res = await goi('/login', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ email: EMAIL, password: PASSWORD }).toString(),
    })
    if (res.status < 300 || res.status >= 400) {
        throw new Error('Đăng nhập thất bại, kiểm tra ADMIN_EMAIL và ADMIN_PASSWORD')
    }
}

// ---------------------------------------------------------------------------
// Đọc tên xe đang có từ trang /products (bảng quản trị)
// ---------------------------------------------------------------------------

function boThoat(s) {
    return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#039;/g, "'").trim()
}

async function tenDangCo() {
    const res = await goi('/products')
    if (res.status !== 200) {
        throw new Error('Không mở được /products (mã ' + res.status + ')')
    }
    const html = await res.text()
    const ten = new Set()
    const re = /products\/detail\?id=[^"]+"[\s\S]*?>([\s\S]*?)<\/a>/g
    let m
    while ((m = re.exec(html)) !== null) ten.add(boThoat(m[1]))
    return ten
}

// ---------------------------------------------------------------------------
// Số khung và số máy demo: sinh từ mã dòng xe cộng số thứ tự, luôn giống nhau
// giữa các lần chạy nên chạy lại không tạo ra giá trị mới.
// ---------------------------------------------------------------------------

function soKhung(bike, stt) {
    return bike.modelCode + '-' + String(bike.registrationYear).slice(2) + '-' + String(100000 + stt)
}

function soMay(bike, stt) {
    return bike.engineCode + 'E-' + String(200000 + stt)
}

async function taoXe(bike, stt) {
    const anh = timAnh(bike.name, '-1')
    if (!anh) throw new Error('không có ảnh ' + slug(bike.name) + '-1.jpg trong ' + IMG_DIR)

    const form = new FormData()
    form.append('product', 'Motorbike')
    form.append('name', bike.name)
    form.append('price', String(bike.price))
    form.append('status', 'AVAILABLE')
    form.append('brand', bike.brand)
    form.append('model', bike.model)
    form.append('registrationYear', String(bike.registrationYear))
    form.append('ownerCount', String(bike.ownerCount))
    form.append('odometerAtIntake', String(bike.odometerAtIntake))
    form.append('accidentHistory', bike.accidentHistory)
    form.append('chassisNumber', soKhung(bike, stt))
    form.append('engineNumber', soMay(bike, stt))
    form.append('engineRating', bike.ratings.engine)
    form.append('brakeRating', bike.ratings.brake)
    form.append('tireRating', bike.ratings.tire)
    form.append('chainRating', bike.ratings.chain)
    form.append('electricalRating', bike.ratings.electrical)
    form.append('photos', new Blob([readFileSync(anh.duongDan)], { type: anh.kieu }), anh.tenFile)

    const res = await goi('/products/add', { method: 'POST', body: form })
    if (res.status < 300 || res.status >= 400) {
        throw new Error('máy chủ trả mã ' + res.status + ' (có thể trùng số khung hoặc số máy)')
    }
}

// ---------------------------------------------------------------------------

async function chay() {
    if (!EMAIL || !PASSWORD) {
        console.error('Thiếu ADMIN_EMAIL hoặc ADMIN_PASSWORD trong biến môi trường.')
        process.exit(1)
    }

    console.log('Máy chủ :', BASE)
    console.log(DRY ? 'Chế độ XEM TRƯỚC, không ghi gì.\n' : '')

    await dangNhap()
    const daCo = await tenDangCo()
    console.log('Trong hệ thống đang có', daCo.size, 'sản phẩm.\n')

    let them = 0, boQua = 0, loi = 0

    for (let i = 0; i < BIKES.length; i++) {
        const bike = BIKES[i]
        if (daCo.has(bike.name)) {
            boQua++
            console.log('  bỏ qua (đã có)  ', bike.name)
            continue
        }
        if (DRY) {
            const anh = timAnh(bike.name, '-1')
            if (anh) {
                them++
                console.log('  sẽ tạo          ', bike.name, '| ảnh', anh.tenFile, '| khung', soKhung(bike, i))
            } else {
                loi++
                console.log('  THIẾU ẢNH       ', bike.name, '-> cần', slug(bike.name) + '-1.jpg')
            }
            continue
        }
        try {
            await taoXe(bike, i)
            them++
            console.log('  đã tạo          ', bike.name)
        } catch (e) {
            loi++
            console.log('  LỖI             ', bike.name, '-', e.message)
        }
    }

    console.log('\nTạo mới:', them, ' Bỏ qua:', boQua, ' Lỗi:', loi)
    if (DRY) console.log('\nChạy lại không có --dry để ghi thật.')
    else console.log('\nCòn thiếu ảnh: vào tab Sản phẩm, sửa từng xe và tải ảnh lên.')
}

chay().catch((e) => {
    console.error('\nDừng lại:', e.message)
    process.exit(1)
})
