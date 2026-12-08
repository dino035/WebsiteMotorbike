package com.example.websitemotorbike.util;

import java.math.BigDecimal;
import java.util.regex.Pattern;

public class Validator {

    private static final Pattern EMAIL = Pattern.compile(
            "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    // Ít nhất 8 ký tự, phải có chữ thường, chữ hoa và số. Trần 72 vì BCrypt chỉ băm 72 byte đầu.
    private static final Pattern PASSWORD = Pattern.compile(
            "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,72}$");
    private static final Pattern PHONE = Pattern.compile("^0\\d{9,10}$");

    public static void requireText(String value, String label) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(label + " không được để trống");
        }
    }

    /** Email hợp lệ. Trả về bản đã chuẩn hóa để "A@X.com" và "a@x.com" không thành hai tài khoản. */
    public static String requireEmail(String value, String label) {
        requireText(value, label);
        String normalized = value.trim().toLowerCase();
        if (!EMAIL.matcher(normalized).matches()) {
            throw new IllegalArgumentException(label + " phải có dạng ten@tenmien.com");
        }
        return normalized;
    }

    /** Mật khẩu đủ mạnh. Cố ý không trim: dấu cách là một phần của mật khẩu, trim ở đây thì đăng nhập sẽ lệch. */
    public static void requirePassword(String value, String label) {
        requireText(value, label);
        if (!PASSWORD.matcher(value).matches()) {
            throw new IllegalArgumentException(
                    label + " phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số");
        }
    }

    /** Số điện thoại Việt Nam: 10 hoặc 11 chữ số, bắt đầu bằng 0. */
    public static String requirePhone(String value, String label) {
        requireText(value, label);
        String normalized = value.trim();
        if (!PHONE.matcher(normalized).matches()) {
            throw new IllegalArgumentException(
                    label + " phải gồm 10 hoặc 11 chữ số và bắt đầu bằng 0");
        }
        return normalized;
    }

    /** Số thập phân không âm (ví dụ giá tiền). Thiếu, sai định dạng hoặc âm thì ném IllegalArgumentException. */
    public static BigDecimal requireDecimal(String value, String label) {
        requireText(value, label);
        BigDecimal number;
        try {
            number = new BigDecimal(value.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(label + " phải là số hợp lệ");
        }
        if (number.signum() < 0) {
            throw new IllegalArgumentException(label + " không được âm");
        }
        return number;
    }

    /** Giá trị enum theo tên. Thiếu hoặc không có trong enum thì ném IllegalArgumentException (thông báo tiếng Việt). */
    public static <E extends Enum<E>> E requireEnum(String value, String label, Class<E> type) {
        requireText(value, label);
        try {
            return Enum.valueOf(type, value.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(label + " không hợp lệ");
        }
    }
}