import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../hooks/useAuth.js'
import useCart from '../hooks/useCart.js'
import { apiError } from '../utils/apiError.js'
import './AddToCartButton.css'

/**
 * Nút "Thêm vào giỏ" cho trang chi tiết. Xe máy chỉ 1 chiếc; phụ tùng chọn được số lượng, tối đa 99 và không quá số còn
 * trong kho.
 */
export default function AddToCartButton({ product }) {
    const { token } = useAuth()
    const { add } = useCart()
    const navigate = useNavigate()
    const location = useLocation()

    const [quantityText, setQuantityText] = useState('1')
    const [busy, setBusy] = useState(false)
    const [message, setMessage] = useState({ type: '', text: '' })

    const available = product.status === 'AVAILABLE'
    const isMotorbike = Boolean(product.motorbike)
    const maxQuantity = isMotorbike ? 1 : Math.max(1, Math.min(99, product.sparePart?.stockQuantity ?? 99))

    /**
     * Thêm sản phẩm vào giỏ; chưa đăng nhập thì chuyển sang trang đăng nhập rồi quay lại. Số lượng phải là số nguyên
     * từ 1 đến mức tối đa: nhập 0, để trống hay vượt mức thì báo lỗi, không tự đổi sang số khác rồi vẫn thêm.
     */
    async function handleAdd() {
        if (!token) {
            navigate('/login', { state: { from: location.pathname } })
            return
        }
        const quantity = isMotorbike ? 1 : Number(quantityText)
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxQuantity) {
            setMessage({ type: 'error', text: `Số lượng phải là số nguyên từ 1 đến ${maxQuantity}.` })
            return
        }
        setBusy(true)
        setMessage({ type: '', text: '' })
        try {
            await add(product.productId, quantity)
            setMessage({ type: 'ok', text: isMotorbike ? 'Đã thêm xe vào giỏ và tạm giữ cho bạn.' : 'Đã thêm vào giỏ hàng.' })
        } catch (err) {
            setMessage({ type: 'error', text: apiError(err, 'Không thêm được vào giỏ hàng.') })
        } finally {
            setBusy(false)
        }
    }

    /** Nhận chữ khách đang gõ và xóa thông báo cũ; việc kiểm tra số lượng làm lúc bấm thêm. */
    function changeQuantity(value) {
        setQuantityText(value)
        setMessage({ type: '', text: '' })
    }

    return (
        <div className="add-to-cart">
            {!isMotorbike && available && (
                <label className="add-to-cart__qty">
                    Số lượng
                    <input type="number" min="1" max={maxQuantity} value={quantityText}
                           onChange={(e) => changeQuantity(e.target.value)} />
                </label>
            )}
            <button type="button" className="add-to-cart__button" onClick={handleAdd} disabled={!available || busy}>
                {!available ? 'Đã hết hàng' : busy ? 'Đang thêm...' : 'Thêm vào giỏ hàng'}
            </button>
            {message.text && (
                <p className={`add-to-cart__msg add-to-cart__msg--${message.type}`} role="status">
                    {message.text}{' '}
                    {message.type === 'ok' && <Link to="/cart">Xem giỏ hàng</Link>}
                </p>
            )}
        </div>
    )
}
