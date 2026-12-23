package com.example.websitemotorbike.servlet;

import com.example.websitemotorbike.dao.InstallationDB;
import com.example.websitemotorbike.dao.OnlinePaymentDB;
import com.example.websitemotorbike.dao.OrderDB;
import com.example.websitemotorbike.model.OnlinePayment;
import com.example.websitemotorbike.model.Order;
import com.example.websitemotorbike.model.OrderStatus;
import com.example.websitemotorbike.model.Payment;
import com.example.websitemotorbike.model.PaymentMethod;
import com.example.websitemotorbike.model.PaymentStatus;
import com.example.websitemotorbike.model.User;
import com.example.websitemotorbike.util.Flash;
import com.example.websitemotorbike.util.VNPayConfig;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@WebServlet("/orders/detail")
public class OrderDetailServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        User user = (User) request.getSession().getAttribute("currentUser");
        String id = request.getParameter("id");

        // Đơn không tồn tại hoặc không thuộc về khách này: về danh sách, không lộ đơn của người khác
        Order order = (id == null || id.trim().isEmpty())
                ? null : OrderDB.selectOwned(user.getAccountId(), id.trim());
        if (order == null) {
            response.sendRedirect(request.getContextPath() + "/orders");
            return;
        }

        Flash.consume(request);
        request.setAttribute("order", order);
        request.setAttribute("items", OrderDB.selectItems(order.getOrderId()));
        request.setAttribute("payment", OrderDB.selectPayment(order.getOrderId()));
        request.setAttribute("installation", InstallationDB.selectByOrderId(order.getOrderId()));
        List<OnlinePayment> attempts = OnlinePaymentDB.selectByOrderId(order.getOrderId());
        request.setAttribute("attempts", attempts);
        markRefunds(request, order, OrderDB.selectPayment(order.getOrderId()), attempts);
        request.setAttribute("vnpayEnabled", VNPayConfig.isConfigured());
        request.getRequestDispatcher("/WEB-INF/views/order-detail.jsp").forward(request, response);
    }

    /**
     * Tìm các khoản VNPay cửa hàng đã nhận nhưng phải hoàn: mọi khoản nếu đơn đã hủy; nếu không thì
     * mọi khoản sau khoản đầu tiên (và cả khoản đầu nếu đơn đã được trả bằng COD).
     */
    private void markRefunds(HttpServletRequest request, Order order, Payment payment,
                             List<OnlinePayment> attempts) {
        List<OnlinePayment> paid = attempts.stream()
                .filter(a -> a.getStatus() == PaymentStatus.PAID)
                .sorted(Comparator.comparing((OnlinePayment a) ->
                        a.getCompletedAt() != null ? a.getCompletedAt() : a.getCreatedAt()))
                .toList();
        boolean cancelled = order.getStatus() == OrderStatus.CANCELLED;
        boolean firstApplied = !cancelled && !paid.isEmpty()
                && payment != null && payment.getMethod() == PaymentMethod.VNPAY;
        List<OnlinePayment> refunds = paid.subList(firstApplied ? 1 : 0, paid.size());

        request.setAttribute("appliedAttemptId", firstApplied ? paid.get(0).getAttemptId() : "");
        request.setAttribute("refundIds", refunds.stream().map(OnlinePayment::getAttemptId).toList());
        request.setAttribute("refundAmount", refunds.stream()
                .map(OnlinePayment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add));
    }
}
