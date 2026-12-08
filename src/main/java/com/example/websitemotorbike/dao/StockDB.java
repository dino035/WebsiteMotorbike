package com.example.websitemotorbike.dao;

import com.example.websitemotorbike.model.OrderStatus;
import com.example.websitemotorbike.model.Product;
import com.example.websitemotorbike.model.SparePart;
import com.example.websitemotorbike.model.StockReceipt;
import com.example.websitemotorbike.util.DBUtil;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityTransaction;
import jakarta.persistence.TypedQuery;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Tồn kho phụ tùng (SRS QĐ02).
 *
 * Không có cột "tồn" nào trong CSDL. Số còn bán luôn được tính lại:
 *     còn bán = tổng số lượng các phiếu nhập - tổng số lượng trong các đơn CHƯA HỦY
 * Nhờ vậy hủy đơn tự trả hàng về kho mà không cần xử lý riêng.
 *
 * Chỉ áp dụng cho phụ tùng. Xe máy dùng ProductStatus AVAILABLE/SOLD.
 */
public class StockDB {

    /** Ghi một phiếu nhập kho mới. */
    public static void receive(String productId, int quantity, String note) {
        if (quantity < 1) {
            throw new IllegalArgumentException("Số lượng nhập phải lớn hơn 0");
        }

        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        EntityTransaction trans = em.getTransaction();
        trans.begin();
        try {
            Product product = em.find(Product.class, productId);
            if (!(product instanceof SparePart)) {
                throw new IllegalArgumentException("Chỉ nhập kho được cho phụ tùng");
            }

            StockReceipt receipt = new StockReceipt();
            receipt.setProductId(productId);
            receipt.setQuantity(quantity);
            receipt.setReceivedAt(LocalDateTime.now());
            receipt.setNote(note == null || note.trim().isEmpty() ? null : note.trim());
            em.persist(receipt);

            trans.commit();
        } catch (IllegalArgumentException e) {
            if (trans.isActive()) trans.rollback();
            throw e;
        } catch (Exception e) {
            if (trans.isActive()) trans.rollback();
            System.out.println(e);
            throw new IllegalStateException("Không thể ghi phiếu nhập kho, vui lòng thử lại");
        } finally {
            em.close();
        }
    }

    /** Số còn bán của một phụ tùng. Dùng ở ngoài giao dịch (trang chi tiết, giỏ hàng). */
    public static int available(String productId) {
        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        try {
            return available(em, productId);
        } finally {
            em.close();
        }
    }

    /**
     * Số còn bán, dùng lại EntityManager đang mở.
     * Gọi bản này bên trong OrderDB.placeOrder để nằm chung giao dịch và chung khóa dòng sản phẩm.
     */
    public static int available(EntityManager em, String productId) {
        Number nhap = em.createQuery(
                        "SELECT COALESCE(SUM(r.quantity), 0) FROM StockReceipt r "
                                + "WHERE r.productId = :id", Number.class)
                .setParameter("id", productId)
                .getSingleResult();

        Number daBan = em.createQuery(
                        "SELECT COALESCE(SUM(i.quantity), 0) FROM OrderItem i "
                                + "WHERE i.productId = :id AND i.order.status <> :huy", Number.class)
                .setParameter("id", productId)
                .setParameter("huy", OrderStatus.CANCELLED)
                .getSingleResult();

        long conLai = nhap.longValue() - daBan.longValue();
        return conLai < 0 ? 0 : (int) conLai;
    }

    /**
     * Số còn bán của nhiều phụ tùng cùng lúc, cho trang danh sách.
     * Hai truy vấn gộp thay vì gọi available() trong vòng lặp (tránh N+1).
     * Mã không có phiếu nhập nào vẫn có mặt trong Map với giá trị 0.
     */
    public static Map<String, Integer> available(List<String> productIds) {
        Map<String, Integer> conLai = new HashMap<>();
        if (productIds == null || productIds.isEmpty()) {
            return conLai;
        }
        for (String id : productIds) {
            conLai.put(id, 0);
        }

        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        try {
            List<Object[]> nhap = em.createQuery(
                            "SELECT r.productId, SUM(r.quantity) FROM StockReceipt r "
                                    + "WHERE r.productId IN :ids GROUP BY r.productId", Object[].class)
                    .setParameter("ids", productIds)
                    .getResultList();
            for (Object[] hang : nhap) {
                conLai.put((String) hang[0], ((Number) hang[1]).intValue());
            }

            List<Object[]> daBan = em.createQuery(
                            "SELECT i.productId, SUM(i.quantity) FROM OrderItem i "
                                    + "WHERE i.productId IN :ids AND i.order.status <> :huy "
                                    + "GROUP BY i.productId", Object[].class)
                    .setParameter("ids", productIds)
                    .setParameter("huy", OrderStatus.CANCELLED)
                    .getResultList();
            for (Object[] hang : daBan) {
                String id = (String) hang[0];
                int con = conLai.getOrDefault(id, 0) - ((Number) hang[1]).intValue();
                conLai.put(id, con < 0 ? 0 : con);
            }
        } finally {
            em.close();
        }
        return conLai;
    }

    /** Lịch sử nhập kho của một phụ tùng, mới nhất trước. */
    public static List<StockReceipt> receiptsOf(String productId) {
        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        try {
            TypedQuery<StockReceipt> q = em.createQuery(
                    "SELECT r FROM StockReceipt r WHERE r.productId = :id "
                            + "ORDER BY r.receivedAt DESC", StockReceipt.class);
            q.setParameter("id", productId);
            return q.getResultList();
        } finally {
            em.close();
        }
    }

    /** Mã của mọi phụ tùng, dùng để lấy Map số còn bán cho trang quản trị. */
    public static List<String> idsOf(List<Product> products) {
        List<String> ids = new ArrayList<>();
        if (products != null) {
            for (Product p : products) {
                if (p instanceof SparePart) {
                    ids.add(p.getProductId());
                }
            }
        }
        return ids;
    }
}
