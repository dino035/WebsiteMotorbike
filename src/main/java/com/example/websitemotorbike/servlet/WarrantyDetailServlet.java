package com.example.websitemotorbike.servlet;

import com.example.websitemotorbike.dao.WarrantyDB;
import com.example.websitemotorbike.model.User;
import com.example.websitemotorbike.model.WarrantyRequest;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** Chi tiết một yêu cầu bảo hành của khách (UC-14, Alternate Flow). */
@WebServlet("/warranty/detail")
public class WarrantyDetailServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        User user = (User) request.getSession().getAttribute("currentUser");
        String id = request.getParameter("id");
        WarrantyRequest warranty = (id == null || id.trim().isEmpty()) ? null : WarrantyDB.selectById(id.trim());
        // Không tồn tại hoặc của người khác: về danh sách, không lộ dữ liệu
        if (warranty == null || !warranty.getAccountId().equals(user.getAccountId())) {
            response.sendRedirect(request.getContextPath() + "/warranty");
            return;
        }
        request.setAttribute("w", warranty);
        request.getRequestDispatcher("/WEB-INF/views/warranty-detail.jsp").forward(request, response);
    }
}
