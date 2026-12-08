package com.example.websitemotorbike.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Phiếu nhập kho: một lần cửa hàng nhập thêm một phụ tùng.
 *
 * Số còn bán KHÔNG được lưu ở đâu cả, luôn tính lại trong StockDB:
 *     còn bán = tổng quantity của các phiếu nhập - tổng số lượng trong các đơn chưa hủy.
 * Nhờ vậy hủy đơn tự trả hàng về kho, không phải viết thêm dòng nào.
 *
 * Xe máy không dùng bảng này vì mỗi xe chỉ có một chiếc, đã có ProductStatus AVAILABLE/SOLD lo.
 *
 * Giữ productId kiểu String thay vì @ManyToOne SparePart, theo đúng quy ước của OrderItem (README).
 */
@Entity
@Cacheable(false)
@Getter
@Setter
public class StockReceipt {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String receiptId;

    /** Mã phụ tùng được nhập. */
    private String productId;

    /** Số lượng nhập lần này, luôn lớn hơn 0. */
    private int quantity;

    private LocalDateTime receivedAt;

    /** Ghi chú tùy chọn, ví dụ tên nhà cung cấp. */
    private String note;

    /** Dùng cho JSP, vì JSTL không định dạng LocalDateTime trực tiếp được. */
    @Transient
    public String getReceivedAtText() {
        return receivedAt == null ? ""
                : receivedAt.format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));
    }
}
