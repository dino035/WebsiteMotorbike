package com.example.websitemotorbike.servlet;

import com.example.websitemotorbike.dao.ProductDB;
import com.example.websitemotorbike.dao.StockDB;
import com.example.websitemotorbike.model.Product;
import com.example.websitemotorbike.util.Flash;
import com.example.websitemotorbike.util.Validator;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.List;

/**
 * Nhập kho phụ tùng (SRS QĐ02). Nằm dưới /admin/* nên đã được AdminFilter chặn sẵn.
 *
 * GET  /admin/stock  : danh sách phụ tùng kèm số còn bán, và lịch sử nhập của một mã nếu có ?id=
 * POST /admin/stock  : ghi một phiếu nhập kho mới
 */
@WebServlet("/admin/stock")
public class AdminStockServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        List<Product> parts = ProductDB.search(null, "SparePart", null, null, null);

        request.setAttribute("parts", parts);
        request.setAttribute("conLai", StockDB.available(StockDB.idsOf(parts)));

        // Xem lịch sử nhập của một phụ tùng: /admin/stock?id=...
        String id = request.getParameter("id");
        if (id != null && !id.trim().isEmpty()) {
            request.setAttribute("dangXem", ProductDB.selectById(id.trim()));
            request.setAttribute("phieu", StockDB.receiptsOf(id.trim()));
        }

        Flash.consume(request);
        request.getRequestDispatcher("/WEB-INF/views/admin-stock.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws IOException {

        String productId = request.getParameter("productId");
        String quantityText = request.getParameter("quantity");
        String note = request.getParameter("note");

        try {
            Validator.requireText(productId, "Mã phụ tùng");

            int quantity;
            try {
                quantity = Integer.parseInt(quantityText == null ? "" : quantityText.trim());
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException("Số lượng nhập phải là số nguyên");
            }
            if (quantity < 1 || quantity > 9999) {
                throw new IllegalArgumentException("Số lượng nhập phải từ 1 đến 9999");
            }

            StockDB.receive(productId.trim(), quantity, note);
            Flash.message(request, "Đã nhập " + quantity + " sản phẩm vào kho");
        } catch (IllegalArgumentException | IllegalStateException e) {
            Flash.error(request, e.getMessage());
        }
        response.sendRedirect(request.getContextPath() + "/admin/stock");
    }
}
