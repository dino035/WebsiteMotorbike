/**
 * Tạo hàng loạt xe máy cũ qua API, thay cho việc nhập tay từng chiếc ở tab Quản trị.
 *
 * Chạy y như seed-products.mjs:
 *
 *   $env:API_URL        = "https://motoparts-api-vjn0.onrender.com/api"
 *   $env:ADMIN_EMAIL    = "email admin"
 *   $env:ADMIN_PASSWORD = "mật khẩu admin"
 *   node seed-motorbikes.mjs --dry      (xem trước, không ghi gì)
 *   node seed-motorbikes.mjs            (chạy thật)
 *
 * Chạy lại được: xe đã có cùng tên thì bỏ qua.
 *
 * Script làm hai việc cho mỗi xe: tạo xe ở tình trạng Hết hàng, rồi chấm điểm
 * tình trạng. Backend bắt buộc xe phải có CẢ ảnh LẪN điểm tình trạng mới cho đặt
 * Có sẵn, nên sau khi chạy xong bạn chỉ còn thiếu ảnh.
 *
 * 23 chiếc, 5 hãng, 15 dòng xe. Sáu dòng có hơn một chiếc, khác nhau về đời,
 * màu, số km và tình trạng, đúng như một cửa hàng xe cũ thật.
 *
 * Đây là dữ liệu demo. Giá là mức tôi ước theo mặt bằng xe cũ, sửa thẳng trong
 * mảng BIKES bên dưới nếu muốn khác.
 */

import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = process.env.API_URL || 'http://localhost:8080/api'
const EMAIL = process.env.ADMIN_EMAIL
const PASSWORD = process.env.ADMIN_PASSWORD
const DRY_RUN = process.argv.includes('--dry')

// ---------------------------------------------------------------------------
// SINH SỐ KHUNG (VIN) THEO ISO 3779
// ---------------------------------------------------------------------------
// VIN có đúng 17 ký tự và không bao giờ chứa I, O, Q (dễ nhầm với 1 và 0):
//
//   vị trí 1-3    WMI, mã nhà sản xuất
//   vị trí 4-8    mã kiểu xe của hãng
//   vị trí 9      SỐ KIỂM TRA, tính ra từ 16 ký tự còn lại
//   vị trí 10     năm            H=2017, J=2018, K=2019, L=2020, M=2021...
//   vị trí 11     nhà máy
//   vị trí 12-17  số seri 6 chữ số
//
// Vị trí 9 là thứ làm VIN "đúng luật" chứ không phải chuỗi bịa: nó được tính từ
// các ký tự khác nên không thể đặt bừa. Thuật toán dưới đây đã được đối chiếu
// với bốn số khung có thật (RLHKF1802HY201204, RLHKF4700NY100936,
// RLHKF3001KY000392, MLHKF121XD5007949) và cả bốn đều khớp.

const VIN_VALUE = {
    0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9,
    A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
    J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
    S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
}
const VIN_WEIGHT = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2]

/** Tính ký tự kiểm tra ở vị trí 9. Chuỗi đưa vào phải đủ 17 ký tự. */
function checkDigit(vin17) {
    let sum = 0
    for (let i = 0; i < 17; i++) {
        const v = VIN_VALUE[vin17[i]]
        if (v === undefined) throw new Error(`Ký tự không hợp lệ trong VIN: ${vin17[i]}`)
        sum += v * VIN_WEIGHT[i]
    }
    const r = sum % 11
    return r === 10 ? 'X' : String(r)
}

// Mã năm ở vị trí 10. Bỏ I, O, Q, U, Z theo chuẩn.
const YEAR_CODE = {
    2010: 'A', 2011: 'B', 2012: 'C', 2013: 'D', 2014: 'E', 2015: 'F',
    2016: 'G', 2017: 'H', 2018: 'J', 2019: 'K', 2020: 'L', 2021: 'M',
    2022: 'N', 2023: 'P', 2024: 'R', 2025: 'S', 2026: 'T',
}

// Mã hãng và quy ước đánh số máy.
//   wmi          3 ký tự đầu của số khung
//   plant        ký tự nhà máy ở vị trí 11
//   engineTail   'E' nếu hãng gắn chữ E sau mã máy
//   engineDigits số chữ số phía sau dấu gạch nối
//
// RLH và RLC là mã thật, tra được trong danh bạ WMI theo ISO 3779. Ba mã còn lại
// tôi ĐẶT RA cho đủ năm hãng của đồ án — chúng nằm trong dải RL* dành cho Việt
// Nam và đúng dạng thức, nhưng không phải mã mà hãng thật sự được cấp.
const BRANDS = {
    Honda:   { wmi: 'RLH', plant: 'Y', engineTail: 'E', engineDigits: 7 },
    Yamaha:  { wmi: 'RLC', plant: 'Y', engineTail: 'E', engineDigits: 6 },
    Suzuki:  { wmi: 'RLS', plant: 'D', engineTail: '',  engineDigits: 6 },
    SYM:     { wmi: 'RLG', plant: 'B', engineTail: '',  engineDigits: 6 },
    Piaggio: { wmi: 'RLV', plant: 'H', engineTail: '',  engineDigits: 6 },
}

/** Băm một chuỗi (FNV-1a) thành số nguyên 32 bit để làm hạt giống cho bộ sinh số. */
function seedFrom(text) {
    let h = 2166136261
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i)
        h = Math.imul(h, 16777619)
    }
    return h >>> 0
}
/**
 * Bộ sinh số giả ngẫu nhiên có hạt giống (mulberry32).
 * Dùng tên xe làm hạt giống để mỗi lần chạy ra cùng một số: xem trước bằng --dry
 * thấy số nào thì chạy thật ra đúng số đó, và chạy lại sau khi lỗi giữa chừng
 * cũng không sinh ra số khác.
 */
function makeRandom(seed) {
    let a = seed
    return function random() {
        a = (a + 0x6d2b79f5) >>> 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}
function digits(random, n) {
    let s = ''
    for (let i = 0; i < n; i++) s += Math.floor(random() * 10)
    return s
}

/** Ghép số khung 17 ký tự: đặt tạm '0' ở vị trí 9 để tính ký tự kiểm tra, rồi thay bằng kết quả. */
function buildChassis(bike, random) {
    const brand = BRANDS[bike.brand]
    if (!brand) throw new Error(`${bike.name}: chưa khai hãng ${bike.brand} trong BRANDS`)
    const year = YEAR_CODE[bike.registrationYear]
    if (!year) throw new Error(`${bike.name}: chưa có mã năm cho ${bike.registrationYear}`)

    const draft = `${brand.wmi}${bike.modelCode}0${year}${brand.plant}${digits(random, 6)}`
    if (draft.length !== 17) {
        throw new Error(`${bike.name}: VIN dài ${draft.length} ký tự, modelCode phải đúng 5 ký tự`)
    }
    return draft.slice(0, 8) + checkDigit(draft) + draft.slice(9)
}

/** Số máy. Không có ký tự kiểm tra nên phần số là ngẫu nhiên thuần. */
function buildEngine(bike, random) {
    const brand = BRANDS[bike.brand]
    return `${bike.engineCode}${brand.engineTail}-${digits(random, brand.engineDigits)}`
}

// ---------------------------------------------------------------------------
// DANH SÁCH XE
// ---------------------------------------------------------------------------
// Tên xe phải khác nhau từng chiếc, vì script bỏ qua xe trùng tên và backend
// cũng không cho trùng số khung. Cùng một dòng xe thì phân biệt bằng đời và màu,
// đúng cách cửa hàng xe cũ đặt tên trên bảng niêm yết.
//
// modelCode  5 ký tự ở vị trí 4-8 của số khung. Mã thật, đã kiểm chứng: JF583
//            (Vision), JF630 (Air Blade 2015-2018), BJ710 (Janus). Còn lại đặt
//            theo đúng quy ước của hãng, dữ liệu demo nên không tra mã thật.
//
// ratings    POOR(1) FAIR(2) GOOD(3) EXCELLENT(4).
//            Hệ số = trung bình / 4 * 10, làm tròn 1 số lẻ. Xe càng nhiều km và
//            nhiều đời chủ thì điểm càng thấp, để số liệu demo nhìn hợp lý.

const BIKES = [
    // ===== Honda Wave Alpha: 3 chiếc =====
    {
        name: 'Honda Wave Alpha 110 2018 đỏ đen', price: 13500000,
        brand: 'Honda', model: 'Wave Alpha', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 32000, accidentHistory: 'Không',
        modelCode: 'JA360', engineCode: 'JA36',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'FAIR', electrical: 'GOOD' },
    },
    {
        name: 'Honda Wave Alpha 110 2020 xanh', price: 15200000,
        brand: 'Honda', model: 'Wave Alpha', registrationYear: 2020,
        ownerCount: 1, odometerAtIntake: 19000, accidentHistory: 'Không',
        modelCode: 'JA360', engineCode: 'JA36',
        ratings: { engine: 'EXCELLENT', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Honda Wave Alpha 110 2015 trắng', price: 10800000,
        brand: 'Honda', model: 'Wave Alpha', registrationYear: 2015,
        ownerCount: 3, odometerAtIntake: 61000, accidentHistory: 'Thay dàn áo sau va quẹt năm 2019, khung nguyên bản',
        modelCode: 'JA360', engineCode: 'JA36',
        ratings: { engine: 'FAIR', brake: 'FAIR', tire: 'POOR', chain: 'FAIR', electrical: 'FAIR' },
    },

    // ===== Honda Blade: 1 chiếc =====
    {
        name: 'Honda Blade 110 2019 đen nhám', price: 14800000,
        brand: 'Honda', model: 'Blade', registrationYear: 2019,
        ownerCount: 1, odometerAtIntake: 23000, accidentHistory: 'Không',
        modelCode: 'JA470', engineCode: 'JA47',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },

    // ===== Honda Future: 2 chiếc =====
    {
        name: 'Honda Future 125 FI 2017 đen bạc', price: 20500000,
        brand: 'Honda', model: 'Future', registrationYear: 2017,
        ownerCount: 2, odometerAtIntake: 47000, accidentHistory: 'Không',
        modelCode: 'JC530', engineCode: 'JC53',
        ratings: { engine: 'GOOD', brake: 'FAIR', tire: 'FAIR', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Honda Future 125 FI 2021 xanh đen', price: 26500000,
        brand: 'Honda', model: 'Future', registrationYear: 2021,
        ownerCount: 1, odometerAtIntake: 14500, accidentHistory: 'Không',
        modelCode: 'JC530', engineCode: 'JC53',
        ratings: { engine: 'EXCELLENT', brake: 'EXCELLENT', tire: 'GOOD', chain: 'GOOD', electrical: 'EXCELLENT' },
    },

    // ===== Honda Vision: 3 chiếc =====
    {
        name: 'Honda Vision 110 2017 trắng', price: 21000000,
        brand: 'Honda', model: 'Vision', registrationYear: 2017,
        ownerCount: 2, odometerAtIntake: 36000, accidentHistory: 'Không',
        modelCode: 'JF583', engineCode: 'JF58',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Honda Vision 110 2019 đỏ', price: 24000000,
        brand: 'Honda', model: 'Vision', registrationYear: 2019,
        ownerCount: 2, odometerAtIntake: 28500, accidentHistory: 'Trầy nhẹ ốp sườn bên trái',
        modelCode: 'JF583', engineCode: 'JF58',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'Honda Vision 110 2022 nâu', price: 29000000,
        brand: 'Honda', model: 'Vision', registrationYear: 2022,
        ownerCount: 1, odometerAtIntake: 9500, accidentHistory: 'Không',
        modelCode: 'JF813', engineCode: 'JF81',
        ratings: { engine: 'EXCELLENT', brake: 'EXCELLENT', tire: 'EXCELLENT', chain: 'GOOD', electrical: 'EXCELLENT' },
    },

    // ===== Honda Air Blade: 2 chiếc =====
    {
        name: 'Honda Air Blade 125 2016 đen đỏ', price: 23500000,
        brand: 'Honda', model: 'Air Blade', registrationYear: 2016,
        ownerCount: 2, odometerAtIntake: 45000, accidentHistory: 'Không',
        modelCode: 'JF630', engineCode: 'JF63',
        ratings: { engine: 'GOOD', brake: 'FAIR', tire: 'FAIR', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'Honda Air Blade 125 2020 xám', price: 31000000,
        brand: 'Honda', model: 'Air Blade', registrationYear: 2020,
        ownerCount: 1, odometerAtIntake: 19500, accidentHistory: 'Không',
        modelCode: 'KF930', engineCode: 'KF93',
        ratings: { engine: 'EXCELLENT', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },

    // ===== Honda Winner X: 1 chiếc =====
    {
        name: 'Honda Winner X 150 2019 đen cam', price: 32000000,
        brand: 'Honda', model: 'Winner X', registrationYear: 2019,
        ownerCount: 2, odometerAtIntake: 29000, accidentHistory: 'Trầy ốp pô và gác chân do đổ xe, máy chưa bổ',
        modelCode: 'KF220', engineCode: 'KF22',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'FAIR', electrical: 'GOOD' },
    },

    // ===== Yamaha Sirius: 2 chiếc =====
    {
        name: 'Yamaha Sirius FI 110 2018 xanh', price: 14500000,
        brand: 'Yamaha', model: 'Sirius', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 34000, accidentHistory: 'Không',
        modelCode: 'B9S10', engineCode: 'B9S1',
        ratings: { engine: 'GOOD', brake: 'FAIR', tire: 'FAIR', chain: 'GOOD', electrical: 'GOOD' },
    },
    {
        name: 'Yamaha Sirius FI 110 2021 đỏ đen', price: 17200000,
        brand: 'Yamaha', model: 'Sirius', registrationYear: 2021,
        ownerCount: 1, odometerAtIntake: 13000, accidentHistory: 'Không',
        modelCode: 'B9S10', engineCode: 'B9S1',
        ratings: { engine: 'EXCELLENT', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },

    // ===== Yamaha Exciter: 2 chiếc =====
    {
        name: 'Yamaha Exciter 150 2018 xanh GP', price: 29000000,
        brand: 'Yamaha', model: 'Exciter', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 37000, accidentHistory: 'Không',
        modelCode: 'B7U10', engineCode: 'B7U1',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'FAIR', electrical: 'GOOD' },
    },
    {
        name: 'Yamaha Exciter 155 VVA 2021 đen', price: 39000000,
        brand: 'Yamaha', model: 'Exciter', registrationYear: 2021,
        ownerCount: 1, odometerAtIntake: 14000, accidentHistory: 'Không',
        modelCode: 'B8M10', engineCode: 'B8M1',
        ratings: { engine: 'EXCELLENT', brake: 'EXCELLENT', tire: 'EXCELLENT', chain: 'GOOD', electrical: 'EXCELLENT' },
    },

    // ===== Yamaha Janus: 1 chiếc =====
    {
        name: 'Yamaha Janus 125 2019 trắng', price: 20000000,
        brand: 'Yamaha', model: 'Janus', registrationYear: 2019,
        ownerCount: 2, odometerAtIntake: 26000, accidentHistory: 'Không',
        modelCode: 'BJ710', engineCode: 'BJ71',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'FAIR' },
    },

    // ===== Suzuki: 2 chiếc =====
    {
        name: 'Suzuki Raider R150 2018 xanh trắng', price: 28000000,
        brand: 'Suzuki', model: 'Raider R150', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 33000, accidentHistory: 'Trầy dàn áo bên phải, đã sơn lại',
        modelCode: 'FD150', engineCode: 'F486',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'FAIR', electrical: 'GOOD' },
    },
    {
        name: 'Suzuki Impulse 125 2016 đen', price: 15500000,
        brand: 'Suzuki', model: 'Impulse', registrationYear: 2016,
        ownerCount: 3, odometerAtIntake: 52000, accidentHistory: 'Không',
        modelCode: 'FW125', engineCode: 'F4A2',
        ratings: { engine: 'FAIR', brake: 'FAIR', tire: 'FAIR', chain: 'POOR', electrical: 'FAIR' },
    },

    // ===== SYM: 2 chiếc =====
    {
        name: 'SYM Attila Elizabeth 125 2017 hồng', price: 16500000,
        brand: 'SYM', model: 'Attila Elizabeth', registrationYear: 2017,
        ownerCount: 2, odometerAtIntake: 39000, accidentHistory: 'Không',
        modelCode: 'VTE12', engineCode: 'VTE1',
        ratings: { engine: 'FAIR', brake: 'GOOD', tire: 'FAIR', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'SYM Elegant 110 2019 xanh ngọc', price: 13200000,
        brand: 'SYM', model: 'Elegant', registrationYear: 2019,
        ownerCount: 1, odometerAtIntake: 21000, accidentHistory: 'Không',
        modelCode: 'VSE11', engineCode: 'VSE1',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },

    // ===== Piaggio: 2 chiếc =====
    {
        name: 'Piaggio Liberty 125 2018 trắng', price: 29500000,
        brand: 'Piaggio', model: 'Liberty', registrationYear: 2018,
        ownerCount: 2, odometerAtIntake: 31000, accidentHistory: 'Không',
        modelCode: 'LB125', engineCode: 'M739',
        ratings: { engine: 'GOOD', brake: 'GOOD', tire: 'FAIR', chain: 'GOOD', electrical: 'FAIR' },
    },
    {
        name: 'Piaggio Vespa Sprint 125 2020 vàng', price: 42000000,
        brand: 'Piaggio', model: 'Vespa Sprint', registrationYear: 2020,
        ownerCount: 1, odometerAtIntake: 16000, accidentHistory: 'Không',
        modelCode: 'VS125', engineCode: 'M818',
        ratings: { engine: 'EXCELLENT', brake: 'GOOD', tire: 'GOOD', chain: 'GOOD', electrical: 'GOOD' },
    },
]

// ---------------------------------------------------------------------------
// PHẦN CHẠY
// ---------------------------------------------------------------------------

/** Gọi API (kèm token nếu có) và trả về dữ liệu JSON; máy chủ báo lỗi thì ném lỗi kèm thông báo và mã HTTP. */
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
    if (!res.ok) {
        const err = new Error(data?.message || `HTTP ${res.status}`)
        err.status = res.status
        throw err
    }
    return data
}

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms))
}

/** Gắn số khung, số máy vào từng xe và kiểm tra không trùng nhau. */
function prepare() {
    const seenName = new Set()
    const seenChassis = new Set()
    const seenEngine = new Set()

    for (const bike of BIKES) {
        const key = bike.name.trim().toLowerCase()
        if (seenName.has(key)) {
            throw new Error(`Trùng tên xe: ${bike.name}. Mỗi chiếc phải có tên riêng.`)
        }
        seenName.add(key)

        const random = makeRandom(seedFrom(bike.name))
        bike.chassisNumber = buildChassis(bike, random)
        bike.engineNumber = buildEngine(bike, random)

        if (seenChassis.has(bike.chassisNumber)) {
            throw new Error(`Trùng số khung ở ${bike.name}, đổi tên xe rồi chạy lại`)
        }
        if (seenEngine.has(bike.engineNumber)) {
            throw new Error(`Trùng số máy ở ${bike.name}, đổi tên xe rồi chạy lại`)
        }
        seenChassis.add(bike.chassisNumber)
        seenEngine.add(bike.engineNumber)
    }
}

/**
 * Đăng nhập Admin, đọc kho xe hiện có để không tạo trùng tên (backend ép mỗi trang tối đa 50), rồi tạo từng xe còn
 * thiếu và chấm điểm tình trạng ngay để sau đó chỉ còn thiếu ảnh. Xe được tạo ở tình trạng Hết hàng vì backend không
 * cho đặt Có sẵn khi xe chưa có ảnh. Với --dry chỉ in ra những xe sẽ tạo.
 */
async function main() {
    prepare()

    if (!EMAIL || !PASSWORD) {
        console.error('Thiếu ADMIN_EMAIL hoặc ADMIN_PASSWORD. Xem hướng dẫn ở đầu file.')
        process.exit(1)
    }

    console.log(`Máy chủ: ${API}`)
    if (DRY_RUN) console.log('CHẾ ĐỘ THỬ: không ghi gì vào cơ sở dữ liệu.\n')

    console.log('Đang đăng nhập (máy chủ ngủ thì bước này mất vài phút)...')
    const auth = await call('/auth/login', { method: 'POST', body: { email: EMAIL, password: PASSWORD } })
    const token = auth.token
    console.log(`Đăng nhập xong: ${auth.user?.email ?? EMAIL}\n`)

    const existing = new Set()
    for (let pageNo = 0; ; pageNo++) {
        const page = await call(`/products?type=motorbike&size=50&page=${pageNo}`, { token })
        for (const p of page.items ?? []) existing.add(p.name.trim().toLowerCase())
        if (pageNo + 1 >= (page.totalPages ?? 1)) break
    }
    console.log(`Kho đang có ${existing.size} xe máy.\n`)

    let created = 0
    let skipped = 0
    let failed = 0

    for (const bike of BIKES) {
        if (existing.has(bike.name.trim().toLowerCase())) {
            skipped++
            console.log(`đã có   ${bike.name}`)
            continue
        }
        if (DRY_RUN) {
            console.log(`sẽ tạo  ${bike.name}`)
            console.log(`        ${bike.price.toLocaleString('vi-VN')} đ · ${bike.odometerAtIntake.toLocaleString('vi-VN')} km · ${bike.ownerCount} đời chủ`)
            console.log(`        số khung ${bike.chassisNumber}   số máy ${bike.engineNumber}`)
            continue
        }
        try {
            const product = await call('/admin/motorbikes', {
                method: 'POST',
                token,
                body: {
                    name: bike.name,
                    price: bike.price,
                    status: 'SOLD',
                    brand: bike.brand,
                    model: bike.model,
                    registrationYear: bike.registrationYear,
                    ownerCount: bike.ownerCount,
                    accidentHistory: bike.accidentHistory,
                    chassisNumber: bike.chassisNumber,
                    engineNumber: bike.engineNumber,
                    odometerAtIntake: bike.odometerAtIntake,
                },
            })

            await call(`/admin/motorbikes/${product.productId}/condition`, {
                method: 'PUT',
                token,
                body: {
                    engineRating: bike.ratings.engine,
                    brakeRating: bike.ratings.brake,
                    tireRating: bike.ratings.tire,
                    chainRating: bike.ratings.chain,
                    electricalRating: bike.ratings.electrical,
                },
            })

            created++
            console.log(`TẠO     ${bike.name}  —  ${bike.chassisNumber}`)
        } catch (e) {
            failed++
            console.log(`LỖI     ${bike.name} — ${e.message}`)
        }
        await sleep(150)
    }

    console.log('\n' + '─'.repeat(60))
    console.log(`Đã tạo:   ${created}`)
    console.log(`Đã có:    ${skipped}`)
    console.log(`Lỗi:      ${failed}`)
    if (!DRY_RUN && created > 0) {
        console.log('\nXe được tạo ở tình trạng HẾT HÀNG vì chưa có ảnh (backend bắt buộc).')
        console.log('Điểm tình trạng đã chấm xong, nên chỉ còn thiếu ảnh.')
        console.log('Bước tiếp: vào tab Sản phẩm, tải ảnh cho từng xe rồi chuyển sang Có sẵn.')
    }
}

// Xuất BIKES để file khác nhập vào dùng lại danh sách xe mà không chạy gì, nên
// main() chỉ chạy khi file này được gọi trực tiếp.
export { BIKES, prepare }

const duocGoiTrucTiep = process.argv[1]
    && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (duocGoiTrucTiep) {
    main().catch((e) => {
        console.error('\nDừng vì lỗi:', e.message)
        process.exit(1)
    })
}
