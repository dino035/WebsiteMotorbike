package com.nguyen.motoparts.catalog.service;

import com.nguyen.motoparts.catalog.entity.SparePart;
import com.nguyen.motoparts.catalog.entity.StockReceipt;
import com.nguyen.motoparts.catalog.repository.SparePartRepository;
import com.nguyen.motoparts.catalog.repository.StockReceiptRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Chạy một lần khi hệ thống mới có bảng stock_receipt: nếu bảng còn hoàn toàn trống thì ghi một phiếu "Tồn đầu kỳ"
 * cho mỗi phụ tùng đang có, để các phụ tùng cũ (tạo trước khi có quản lý tồn kho) vẫn bán được.
 * Số lượng đặt bằng INITIAL_STOCK (mặc định 20); Admin chỉnh lại số thật bằng cách nhập thêm ở trang quản trị.
 * Bảng đã có phiếu nhập thì không làm gì, nên các lần khởi động sau không nhập trùng.
 */
@Component
public class InitialStockSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(InitialStockSeeder.class);

    private final StockReceiptRepository receiptRepository;
    private final SparePartRepository sparePartRepository;
    private final TransactionTemplate tx;
    private final int initialQuantity;

    public InitialStockSeeder(StockReceiptRepository receiptRepository, SparePartRepository sparePartRepository,
                              TransactionTemplate tx,
                              @Value("${app.stock.initial-quantity:20}") int initialQuantity) {
        this.receiptRepository = receiptRepository;
        this.sparePartRepository = sparePartRepository;
        this.tx = tx;
        this.initialQuantity = initialQuantity;
    }

    /** Chạy khi khởi động: nếu chưa có phiếu nhập nào thì ghi phiếu "Tồn đầu kỳ" cho mọi phụ tùng đang có. */
    @Override
    public void run(ApplicationArguments args) {
        if (initialQuantity <= 0) {
            return;
        }
        tx.executeWithoutResult(status -> {
            if (receiptRepository.existsBy()) {
                return;
            }
            List<SparePart> parts = sparePartRepository.findAll();
            LocalDateTime now = LocalDateTime.now();
            for (SparePart part : parts) {
                StockReceipt receipt = new StockReceipt();
                receipt.setSparePart(part);
                receipt.setQuantity(initialQuantity);
                receipt.setReceivedAt(now);
                receipt.setNote("Tồn đầu kỳ");
                receiptRepository.save(receipt);
            }
            if (!parts.isEmpty()) {
                log.info("Đã ghi tồn đầu kỳ {} cái cho {} phụ tùng.", initialQuantity, parts.size());
            }
        });
    }
}
