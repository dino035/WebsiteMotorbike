package com.nguyen.motoparts.catalog.dto;

import java.util.List;

/**
 * Tồn kho của một phụ tùng cho trang admin: còn bán = tổng đã nhập - tổng đã bán (đơn chưa hủy).
 * Kèm lịch sử các phiếu nhập, mới nhất trước.
 */
public record StockSummaryResponse(String productId, int available, long totalReceived, long totalSold,
                                   List<StockReceiptResponse> receipts) {
}
