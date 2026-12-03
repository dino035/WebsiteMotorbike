import { useEffect, useState } from 'react';
import client from '../api/client';
import { apiError } from '../utils/apiError';

const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

/**
 * Tồn kho của một phụ tùng (Admin): số còn bán, lịch sử nhập, và nhập thêm hàng.
 * Số còn bán = tổng đã nhập − tổng số lượng trong các đơn chưa hủy (do máy chủ tính, không lưu thành cột).
 * onChange chạy sau khi nhập hàng, để form cha cập nhật lại tình trạng (nhập hàng có thể mở bán lại phụ tùng).
 */
export default function StockPanel({ productId, onChange }) {
    const [summary, setSummary] = useState(null);
    const [quantity, setQuantity] = useState('');
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let ignore = false;
        client
            .get(`/admin/spare-parts/${productId}/stock`)
            .then((res) => {
                if (!ignore) setSummary(res.data);
            })
            .catch((err) => {
                if (!ignore) setError(apiError(err, 'Không tải được tồn kho.'));
            });
        return () => {
            ignore = true;
        };
    }, [productId]);

    /** Ghi một phiếu nhập hàng rồi báo cho form cha cập nhật. */
    function handleReceive(e) {
        e.preventDefault();
        setSaving(true);
        setError('');
        client
            .post(`/admin/spare-parts/${productId}/stock-receipts`, {
                quantity: Number(quantity),
                note: note.trim() === '' ? null : note.trim(),
            })
            .then((res) => {
                setSummary(res.data);
                setQuantity('');
                setNote('');
                if (onChange) onChange();
            })
            .catch((err) => setError(apiError(err, 'Không nhập được hàng.')))
            .finally(() => setSaving(false));
    }

    return (
        <section className="ap-form ap-stock">
            <h2>Tồn kho</h2>

            {error !== '' && <p className="ap-error">{error}</p>}
            {summary === null && error === '' && <p className="ap-muted">Đang tải…</p>}

            {summary !== null && (
                <>
                    <p>
                        Còn bán: <strong>{summary.available}</strong> cái (đã nhập {summary.totalReceived}, đã bán trong
                        các đơn chưa hủy {summary.totalSold}).
                    </p>

                    <form onSubmit={handleReceive}>
                        <div className="ap-field">
                            <label htmlFor="stock-qty">Nhập thêm (cái)</label>
                            <input
                                id="stock-qty"
                                type="number"
                                min="1"
                                max="100000"
                                step="1"
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                required
                            />
                        </div>
                        <div className="ap-field">
                            <label htmlFor="stock-note">Ghi chú</label>
                            <input
                                id="stock-note"
                                maxLength={255}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Nhập lô tháng 12"
                            />
                        </div>
                        <button type="submit" className="ap-btn ap-btn-primary" disabled={saving}>
                            {saving ? 'Đang lưu…' : 'Nhập thêm'}
                        </button>
                    </form>

                    <h3>Lịch sử nhập kho</h3>
                    {summary.receipts.length === 0 ? (
                        <p className="ap-muted">Chưa nhập lần nào.</p>
                    ) : (
                        <table className="ap-table">
                            <thead>
                                <tr>
                                    <th>Ngày nhập</th>
                                    <th>Số lượng</th>
                                    <th>Ghi chú</th>
                                </tr>
                            </thead>
                            <tbody>
                                {summary.receipts.map((r) => (
                                    <tr key={r.receiptId}>
                                        <td>{dateFormat.format(new Date(r.receivedAt))}</td>
                                        <td>{r.quantity}</td>
                                        <td>{r.note ?? ''}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}
        </section>
    );
}
