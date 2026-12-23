package com.example.websitemotorbike.dao;

import com.example.websitemotorbike.model.Product;
import com.example.websitemotorbike.util.DBUtil;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityTransaction;
import jakarta.persistence.TypedQuery;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import com.example.websitemotorbike.model.ProductStatus;
import java.math.BigDecimal;
import java.util.Map;

public class ProductDB {
    public static List<Product> selectAll(){
        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        String qString = "SELECT p FROM Product p";
        TypedQuery<Product> q = em.createQuery(qString, Product.class);
        try {
            return q.getResultList();
        }
        finally {
            em.close();
        }
    }

    public static void delete(String id){
        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        try {
            Long used = em.createQuery(
                            "SELECT COUNT(i) FROM OrderItem i WHERE i.productId = :id", Long.class)
                    .setParameter("id", id)
                    .getSingleResult();
            if (used > 0) {
                throw new IllegalStateException(
                        "Sản phẩm đã có trong đơn hàng nên không thể xóa. Hãy chuyển trạng thái sang Hết hàng.");
            }

            EntityTransaction trans = em.getTransaction();
            trans.begin();
            try {
                Product product = em.find(Product.class, id);
                if (product != null) {
                    em.remove(product);
                }
                trans.commit();
            } catch (Exception e) {
                if (trans.isActive()) {
                    trans.rollback();
                }
                throw new IllegalStateException("Không thể xóa sản phẩm, vui lòng thử lại", e);
            }
        } finally {
            em.close();
        }
    }

    public static Product selectById(String id){
        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        try{
            Product product = em.find(Product.class, id);
            return product;
        }
        finally {
            em.close();
        }
    }

    /** Đọc lại từ CSDL, không dùng bản trong bộ đệm chung, để trạng thái vừa đổi được thấy ngay. */
    public static Product selectFresh(String id){
        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        try{
            Product product = em.find(Product.class, id);
            if (product != null) {
                em.refresh(product);
            }
            return product;
        }
        finally {
            em.close();
        }
    }

    public static List<Product> search(String keyword, String type, ProductStatus status,
                                       BigDecimal minPrice, BigDecimal maxPrice) {
        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        try {
            StringBuilder jpql = new StringBuilder("SELECT p FROM Product p WHERE 1 = 1");

            boolean hasKeyword = keyword != null && !keyword.trim().isEmpty();
            if (hasKeyword) {
                jpql.append(" AND LOWER(p.name) LIKE :keyword");
            }
            if ("Motorbike".equals(type)) {
                jpql.append(" AND TYPE(p) = Motorbike");
            } else if ("SparePart".equals(type)) {
                jpql.append(" AND TYPE(p) = SparePart");
            }
            if (status != null) {
                jpql.append(" AND p.status = :status");
            }
            if (minPrice != null) {
                jpql.append(" AND p.price >= :minPrice");
            }
            if (maxPrice != null) {
                jpql.append(" AND p.price <= :maxPrice");
            }
            jpql.append(" ORDER BY p.name");

            TypedQuery<Product> q = em.createQuery(jpql.toString(), Product.class);
            if (hasKeyword) {
                q.setParameter("keyword", "%" + keyword.trim().toLowerCase() + "%");
            }
            if (status != null) {
                q.setParameter("status", status);
            }
            if (minPrice != null) {
                q.setParameter("minPrice", minPrice);
            }
            if (maxPrice != null) {
                q.setParameter("maxPrice", maxPrice);
            }
            return q.getResultList();
        } finally {
            em.close();
        }
    }

    public static Map<String, String> coverPhotos(List<Product> products) {
        Map<String, String> anh = new HashMap<>();
        if (products == null || products.isEmpty()) {
            return anh;
        }
        List<String> ids = new ArrayList<>();
        for (Product p : products) {
            ids.add(p.getProductId());
        }

        EntityManager em = DBUtil.getEmFactory().createEntityManager();
        try {
            gomAnh(em.createQuery(
                            "SELECT p.motorbike.productId, p.imageUrl FROM VehiclePhoto p "
                                    + "WHERE p.motorbike.productId IN :ids ORDER BY p.photoId", Object[].class)
                    .setParameter("ids", ids).getResultList(), anh);

            gomAnh(em.createQuery(
                            "SELECT p.sparePart.productId, p.imageUrl FROM SparePartPhoto p "
                                    + "WHERE p.sparePart.productId IN :ids ORDER BY p.photoId", Object[].class)
                    .setParameter("ids", ids).getResultList(), anh);
        } finally {
            em.close();
        }
        return anh;
    }

    /** Mỗi sản phẩm chỉ giữ ảnh đầu tiên, các ảnh sau bỏ qua. */
    private static void gomAnh(List<Object[]> hang, Map<String, String> anh) {
        for (Object[] r : hang) {
            anh.putIfAbsent((String) r[0], (String) r[1]);
        }
    }
}
