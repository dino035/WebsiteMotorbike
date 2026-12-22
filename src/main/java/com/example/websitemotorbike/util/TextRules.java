package com.example.websitemotorbike.util;

/** Cách đếm và kiểm tra chuỗi người dùng nhập (đánh giá, bảo hành và các ô bắt buộc). */
public class TextRules {

    /** Trình duyệt gửi xuống dòng là \r\n; đổi về \n để một lần Enter chỉ tính là một ký tự. */
    public static String normalizeNewlines(String value) {
        return value == null ? null : value.replace("\r\n", "\n").replace('\r', '\n');
    }

    /** Độ dài theo điểm mã Unicode: một emoji tính là một ký tự (khớp với VARCHAR của PostgreSQL). */
    public static int length(String value) {
        return value.codePointCount(0, value.length());
    }

    /** Có ít nhất một ký tự nhìn thấy được (khoảng trắng Unicode và ký tự vô hình không tính). */
    public static boolean hasVisibleText(String value) {
        return value != null && value.codePoints().anyMatch(TextRules::isVisible);
    }

    private static boolean isVisible(int cp) {
        if (Character.isWhitespace(cp) || Character.isSpaceChar(cp)) {
            return false;
        }
        int type = Character.getType(cp);
        if (type == Character.CONTROL || type == Character.FORMAT
                || type == Character.NON_SPACING_MARK || type == Character.ENCLOSING_MARK) {
            return false;
        }
        // Các ký tự "lấp chỗ" được xếp là chữ/ký hiệu nhưng hiển thị trống
        return cp != 0x115F && cp != 0x1160 && cp != 0x3164 && cp != 0xFFA0 && cp != 0x2800;
    }
}
