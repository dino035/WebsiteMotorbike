package com.example.websitemotorbike.util;

import com.example.websitemotorbike.dao.CartDB;
import com.example.websitemotorbike.dao.ProductDB;
import com.example.websitemotorbike.model.CartItem;
import com.example.websitemotorbike.model.CartLine;
import com.example.websitemotorbike.model.Motorbike;
import com.example.websitemotorbike.model.Product;
import com.example.websitemotorbike.model.ProductStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Tóm tắt giỏ hàng để hiển thị (trang giỏ hàng và trang thanh toán dùng chung).
 * Việc dựng chỉ đọc dữ liệu: dòng không còn khả dụng không tính vào tổng và được liệt kê ở unavailable,
 * khách tự xóa bằng nút trên trang giỏ hàng (POST /cart/remove).
 */
public class CartSummary {

    private final List<CartLine> lines = new ArrayList<>();
    private final List<Unavailable> unavailable = new ArrayList<>();
    private BigDecimal total = BigDecimal.ZERO;

    public static CartSummary load(String accountId) {
        CartSummary summary = new CartSummary();
        LocalDateTime cutoff = LocalDateTime.now().minusMinutes(CartDB.HOLD_MINUTES);

        for (CartItem item : CartDB.selectItems(accountId)) {
            Product product = ProductDB.selectFresh(item.getProductId());

            if (product == null || product.getStatus() != ProductStatus.AVAILABLE) {
                summary.unavailable.add(new Unavailable(item.getCartItemId(), describe(product)));
                continue;
            }
            // Xe đã hết thời hạn giữ mà khách khác đang giữ thì xe không còn của giỏ này
            if (product instanceof Motorbike && item.getAddedAt().isBefore(cutoff)
                    && CartDB.isHeldByOther(item.getProductId(), accountId, CartDB.HOLD_MINUTES)) {
                summary.unavailable.add(new Unavailable(item.getCartItemId(), describe(product)));
                continue;
            }

            CartLine line = new CartLine(item, product);
            summary.lines.add(line);
            summary.total = summary.total.add(line.getLineTotal());
        }
        return summary;
    }

    private static String describe(Product product) {
        return product == null ? "Một sản phẩm" : "\"" + product.getName() + "\"";
    }

    public List<CartLine> getLines() {
        return lines;
    }

    public List<Unavailable> getUnavailable() {
        return unavailable;
    }

    public BigDecimal getTotal() {
        return total;
    }

    /** Một dòng giỏ không còn đặt mua được. */
    public static class Unavailable {
        private final String cartItemId;
        private final String name;

        Unavailable(String cartItemId, String name) {
            this.cartItemId = cartItemId;
            this.name = name;
        }

        public String getCartItemId() {
            return cartItemId;
        }

        public String getMessage() {
            return name + " không còn khả dụng, vui lòng xóa khỏi giỏ hàng";
        }
    }
}
