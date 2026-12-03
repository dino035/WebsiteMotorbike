package com.nguyen.motoparts.cart.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Giỏ hàng để hiển thị. notices báo các dòng vừa bị gỡ vì không còn khả dụng (hết hàng, xe đã có người khác giữ)
 * hoặc bị giảm số lượng vì kho không đủ; React hiện chúng một lần cho khách.
 */
public record CartResponse(
        List<CartLineResponse> lines,
        BigDecimal total,
        int itemCount,
        List<String> notices,
        int holdMinutes) {
}
