package com.example.websitemotorbike.util;

import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Persistence;

public class DBUtil {

    // volatile để thread khác không thấy tham chiếu khi đối tượng chưa dựng xong
    private static volatile EntityManagerFactory emf;

    public static EntityManagerFactory getEmFactory() {
        EntityManagerFactory ketQua = emf;      // đọc field đúng một lần
        if (ketQua == null) {                   // kiểm tra lần 1: không khóa, chạy nhanh
            synchronized (DBUtil.class) {
                ketQua = emf;                   // đọc lại, có thể thread khác vừa tạo xong
                if (ketQua == null) {           // kiểm tra lần 2: chỉ một thread tạo
                    ketQua = Persistence.createEntityManagerFactory("websiteMotorbikePU");
                    emf = ketQua;               // gán sau cùng, khi đối tượng đã hoàn chỉnh
                }
            }
        }
        return ketQua;
    }
}