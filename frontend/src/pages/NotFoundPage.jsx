import { Link } from 'react-router-dom'

/** Trang báo đường dẫn không tồn tại. */
export default function NotFoundPage() {
    return (
        <section>
            <h1>Không tìm thấy trang</h1>
            <Link to="/">Về trang chủ</Link>
        </section>
    )
}