package com.nguyen.motoparts.catalog.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Nhập thêm hàng cho một phụ tùng. */
public record StockReceiptRequest(
        @NotNull(message = "Vui lòng nhập số lượng.")
        @Min(value = 1, message = "Số lượng nhập phải từ 1 đến 100000.")
        @Max(value = 100000, message = "Số lượng nhập phải từ 1 đến 100000.")
        Integer quantity,

        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự.")
        String note) {
}
