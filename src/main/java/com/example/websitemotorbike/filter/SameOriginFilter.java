package com.example.websitemotorbike.filter;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.net.URI;

/**
 * Chống giả mạo yêu cầu từ trang khác (CSRF): yêu cầu làm thay đổi dữ liệu phải đến từ chính website.
 * Trình duyệt tự gắn header Origin (hoặc Referer) và trang khác không giả được.
 */
@WebFilter("/*")
public class SameOriginFilter implements Filter {

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest request = (HttpServletRequest) req;
        HttpServletResponse response = (HttpServletResponse) res;

        String method = request.getMethod();
        boolean readOnly = "GET".equals(method) || "HEAD".equals(method) || "OPTIONS".equals(method);
        if (!readOnly) {
            String source = request.getHeader("Origin");
            if (source == null) {
                source = request.getHeader("Referer");
            }
            if (!sameHost(source, request.getHeader("Host"))) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("text/html; charset=UTF-8");
                response.getWriter().write("<p>Yêu cầu bị từ chối vì không được gửi từ trang của website.</p>");
                return;
            }
        }
        chain.doFilter(req, res);
    }

    /** So tên máy và cổng, không so giao thức: sau proxy, HTTPS có thể đến Tomcat dưới dạng HTTP. */
    static boolean sameHost(String source, String host) {
        if (source == null || host == null) {
            return false;
        }
        try {
            return host.equalsIgnoreCase(URI.create(source).getRawAuthority());
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
