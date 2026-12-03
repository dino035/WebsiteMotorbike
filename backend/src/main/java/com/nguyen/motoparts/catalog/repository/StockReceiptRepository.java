package com.nguyen.motoparts.catalog.repository;

import com.nguyen.motoparts.catalog.entity.StockReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface StockReceiptRepository extends JpaRepository<StockReceipt, String> {

    /** Tổng số lượng đã nhập của một phụ tùng. */
    @Query("select coalesce(sum(r.quantity), 0) from StockReceipt r where r.sparePart.productId = :productId")
    long sumReceived(@Param("productId") String productId);

    /** Tổng số lượng đã nhập của nhiều phụ tùng cùng lúc; mỗi dòng {productId, tổng}. Phụ tùng chưa nhập thì không có dòng. */
    @Query("select r.sparePart.productId, sum(r.quantity) from StockReceipt r "
            + "where r.sparePart.productId in :productIds group by r.sparePart.productId")
    List<Object[]> sumReceivedFor(@Param("productIds") Collection<String> productIds);

    /** Lịch sử nhập của một phụ tùng, mới nhất trước. */
    List<StockReceipt> findBySparePart_ProductIdOrderByReceivedAtDesc(String productId);

    /** Bảng phiếu còn trống: dùng để biết đây là lần chạy đầu tiên của tính năng tồn kho (xem InitialStockSeeder). */
    boolean existsBy();
}
