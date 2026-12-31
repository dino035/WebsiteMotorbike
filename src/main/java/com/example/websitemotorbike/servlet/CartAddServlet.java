package com.example.websitemotorbike.servlet;

import com.example.websitemotorbike.dao.CartDB;
import com.example.websitemotorbike.dao.ProductDB;
import com.example.websitemotorbike.dao.StockDB;
import com.example.websitemotorbike.model.Motorbike;
import com.example.websitemotorbike.model.Product;
import com.example.websitemotorbike.model.ProductStatus;
import com.example.websitemotorbike.model.User;
import com.example.websitemotorbike.util.Flash;
import com.example.websitemotorbike.util.InputRules;
import com.example.websitemotorbike.util.Validator;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

@WebServlet("/cart/add")
public class CartAddServlet extends HttpServlet {

    static final int MAX_QUANTITY = InputRules.MAX_QUANTITY;
    static final String ONE_PER_BIKE = "Mỗi chiếc xe chỉ mua được 1 chiếc";

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        User user = (User) request.getSession().getAttribute("currentUser");
        String productId = request.getParameter("productId");
        String quantityText = request.getParameter("quantity");

        try {
            Validator.requireText(productId, "Mã sản phẩm");
            boolean missingQuantity = quantityText == null || quantityText.trim().isEmpty();
            int quantity = missingQuantity ? 1 : Integer.parseInt(quantityText.trim());
            if (quantity < 1 || quantity > MAX_QUANTITY) {
                throw new IllegalArgumentException("Số lượng phải từ 1 đến " + MAX_QUANTITY);
            }

            Product product = ProductDB.selectFresh(productId.trim());
            if (product == null) {
                throw new IllegalArgumentException("Sản phẩm không tồn tại");
            }
            if (product.getStatus() != ProductStatus.AVAILABLE) {
                throw new IllegalArgumentException("Sản phẩm này đã hết hàng");
            }

            // Xe là hàng độc nhất: từ chối như /cart/update, không tự cắt số lượng về 1
            if (product instanceof Motorbike && quantity > 1) {
                throw new IllegalArgumentException(ONE_PER_BIKE);
            }

            // Phụ tùng: chặn theo số còn bán, cộng cả phần đang nằm sẵn trong giỏ (SRS QĐ02)
            if (!(product instanceof Motorbike)) {
                // Phụ tùng bắt buộc gửi số lượng; không tự coi là 1 (QĐ02)
                if (missingQuantity) {
                    throw new IllegalArgumentException("Số lượng phải từ 1 đến " + MAX_QUANTITY);
                }
                int conLai = StockDB.available(product.getProductId());
                if (conLai == 0) {
                    throw new IllegalArgumentException("Phụ tùng này đã hết hàng");
                }
                int dangCo = CartDB.quantityInCart(user.getAccountId(), product.getProductId());
                // Trần 99 tính trên tổng sau khi cộng dồn, không chỉ trên lần gửi này
                if (dangCo + quantity > MAX_QUANTITY) {
                    throw new IllegalArgumentException("Số lượng phải từ 1 đến " + MAX_QUANTITY);
                }
                if (dangCo + quantity > conLai) {
                    throw new IllegalArgumentException("Phụ tùng này chỉ còn " + conLai + " sản phẩm"
                            + (dangCo > 0 ? ", giỏ của bạn đã có " + dangCo : ""));
                }
            }

            boolean unique = product instanceof Motorbike;
            CartDB.AddResult result = CartDB.addItem(user.getAccountId(), product.getProductId(),
                    unique ? 1 : quantity, unique, CartDB.HOLD_MINUTES);

            if (result == CartDB.AddResult.HELD_BY_OTHER) {
                throw new IllegalArgumentException("Xe này đang được khách khác giữ trong giỏ hàng, vui lòng quay lại sau "
                        + CartDB.HOLD_MINUTES + " phút");
            }
            Flash.message(request, "Đã thêm \"" + product.getName() + "\" vào giỏ hàng");
        } catch (NumberFormatException e) {
            Flash.error(request, "Số lượng phải là số hợp lệ");
        } catch (IllegalArgumentException e) {
            Flash.error(request, e.getMessage());
        } catch (IllegalStateException e) {
            Flash.error(request, e.getMessage());
        }
        response.sendRedirect(request.getContextPath() + "/cart");
    }
}
