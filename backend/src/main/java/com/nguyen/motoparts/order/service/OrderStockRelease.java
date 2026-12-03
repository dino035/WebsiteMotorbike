package com.nguyen.motoparts.order.service;

import com.nguyen.motoparts.cart.repository.ProductLockRepository;
import com.nguyen.motoparts.catalog.entity.Product;
import com.nguyen.motoparts.catalog.entity.SparePart;
import com.nguyen.motoparts.catalog.repository.ProductRepository;
import com.nguyen.motoparts.catalog.service.StockService;
import com.nguyen.motoparts.common.enums.InstallationStatus;
import com.nguyen.motoparts.common.enums.ProductStatus;
import com.nguyen.motoparts.order.entity.InstallationRequest;
import com.nguyen.motoparts.order.entity.Order;
import com.nguyen.motoparts.order.entity.OrderItem;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;

/**
 * Những thứ phải trả lại khi một đơn chưa thu tiền bị hủy: xe đã bị đặt sang SOLD về AVAILABLE, phụ tùng hết hàng
 * có hàng lại, và chỗ trống của ngày hẹn lắp đặt. Số tồn kho của phụ tùng tự được trả vì nó tính từ các đơn CHƯA HỦY:
 * đơn vừa chuyển sang CANCELLED thì không còn bị trừ nữa. Vì vậy phải gọi SAU KHI đã đặt trạng thái CANCELLED. Dùng chung cho Admin hủy đơn và cho việc tự hủy đơn VNPay quá hạn, để hai đường không lệch nhau.
 * Gọi trong giao dịch đang khóa dòng đơn.
 */
@Component
public class OrderStockRelease {

    private static final String MOTORBIKE = "Motorbike";

    private final ProductRepository productRepository;
    private final ProductLockRepository productLockRepository;
    private final StockService stockService;

    public OrderStockRelease(ProductRepository productRepository, ProductLockRepository productLockRepository,
                             StockService stockService) {
        this.productRepository = productRepository;
        this.productLockRepository = productLockRepository;
        this.stockService = stockService;
    }

    /**
     * Trả xe về AVAILABLE (ngoại lệ 2.1 của use case 3.21), mở bán lại phụ tùng vừa hết hàng và hủy lịch lắp đặt còn
     * hiệu lực để trả chỗ trống của ngày hẹn. Khóa sản phẩm theo cùng thứ tự với lúc đặt hàng.
     */
    public void release(Order order) {
        List<OrderItem> items = order.getItems().stream().sorted(Comparator.comparing(OrderItem::getProductId)).toList();
        for (OrderItem item : items) {
            productLockRepository.lockById(item.getProductId());
            Product product = productRepository.findById(item.getProductId()).orElse(null);
            if (product != null && MOTORBIKE.equals(product.getTypeCode()) && product.getStatus() == ProductStatus.SOLD) {
                product.setStatus(ProductStatus.AVAILABLE);
            } else if (product instanceof SparePart part) {
                stockService.restockedByCancel(part, item.getQuantity());
            }
        }
        InstallationRequest installation = order.getInstallationRequest();
        if (installation != null && installation.getStatus() == InstallationStatus.SCHEDULED) {
            installation.setStatus(InstallationStatus.CANCELLED);
        }
    }
}
