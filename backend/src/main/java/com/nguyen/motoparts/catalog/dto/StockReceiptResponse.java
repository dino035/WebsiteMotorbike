package com.nguyen.motoparts.catalog.dto;

import java.time.LocalDateTime;

/** Một phiếu nhập kho trong lịch sử nhập của phụ tùng. */
public record StockReceiptResponse(String receiptId, int quantity, LocalDateTime receivedAt, String note) {
}
