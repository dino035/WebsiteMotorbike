package com.nguyen.motoparts.catalog.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

/**
 * Phiếu nhập kho: một lần cửa hàng nhập thêm một phụ tùng. Số còn bán KHÔNG lưu ở đâu cả, luôn được tính lại:
 *   còn bán = tổng quantity của các phiếu nhập - tổng số lượng trong các đơn chưa hủy (xem StockService).
 * Xe máy không dùng bảng này vì mỗi xe chỉ có một chiếc (trạng thái AVAILABLE / SOLD).
 */
@Entity
@Getter
@Setter
public class StockReceipt {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String receiptId;

    /** Xóa phụ tùng thì các phiếu nhập của nó bị xóa theo (khóa ngoại ON DELETE CASCADE). */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "spare_part_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private SparePart sparePart;

    /** Số lượng nhập lần này, luôn lớn hơn 0. */
    @Column(nullable = false)
    private int quantity;

    @Column(nullable = false)
    private LocalDateTime receivedAt;

    /** Ghi chú tùy chọn, ví dụ nhà cung cấp. */
    private String note;
}
