package com.nguyen.motoparts.catalog.service;

import com.nguyen.motoparts.catalog.dto.StockReceiptResponse;
import com.nguyen.motoparts.catalog.dto.StockSummaryResponse;
import com.nguyen.motoparts.catalog.entity.SparePart;
import com.nguyen.motoparts.catalog.entity.StockReceipt;
import com.nguyen.motoparts.catalog.repository.SparePartRepository;
import com.nguyen.motoparts.catalog.repository.StockReceiptRepository;
import com.nguyen.motoparts.common.enums.OrderStatus;
import com.nguyen.motoparts.common.enums.ProductStatus;
import com.nguyen.motoparts.common.exception.BadRequestException;
import com.nguyen.motoparts.common.exception.ResourceNotFoundException;
import com.nguyen.motoparts.order.repository.OrderItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Tồn kho phụ tùng. Số còn bán không được lưu mà luôn tính lại:
 *
 *   còn bán = tổng số lượng nhập (stock_receipt) - tổng số lượng trong các đơn CHƯA HỦY (order_item)
 *
 * Nhờ vậy hủy đơn tự trả hàng về kho (đơn hủy không còn được tính) và con số không thể lệch với dữ liệu gốc.
 * Đặt hàng và hủy đơn chạy trong giao dịch đã khóa dòng sản phẩm nên hai người cùng mua món cuối thì chỉ một người được.
 * Nhập kho chỉ cộng thêm hàng nên không khóa; nếu nhập đúng lúc món cuối đang được mua thì tình trạng có thể vẫn là
 * Hết hàng dù kho còn, Admin chuyển lại Có sẵn bằng tay.
 *
 * Xe máy không dùng lớp này: mỗi xe một chiếc, theo trạng thái AVAILABLE / SOLD.
 */
@Service
@RequiredArgsConstructor
public class StockService {

    /** Số lượng tối đa của một phiếu nhập, chặn gõ nhầm thêm số 0. */
    public static final int MAX_RECEIPT_QUANTITY = 100_000;

    private final StockReceiptRepository receiptRepository;
    private final OrderItemRepository orderItemRepository;
    private final SparePartRepository sparePartRepository;

    /** Số còn bán của một phụ tùng, không âm. */
    @Transactional(readOnly = true)
    public int available(String productId) {
        long received = receiptRepository.sumReceived(productId);
        long sold = orderItemRepository.sumQuantityExcludingStatus(productId, OrderStatus.CANCELLED);
        return (int) Math.max(0, received - sold);
    }

    /** Số còn bán của nhiều phụ tùng bằng hai câu truy vấn (tránh hỏi từng món khi liệt kê). Mã nào không có phiếu thì là 0. */
    @Transactional(readOnly = true)
    public Map<String, Integer> availableFor(Collection<String> productIds) {
        Map<String, Integer> result = new HashMap<>();
        if (productIds.isEmpty()) {
            return result;
        }
        Map<String, Long> received = toMap(receiptRepository.sumReceivedFor(productIds));
        Map<String, Long> sold = toMap(orderItemRepository.sumQuantityExcludingStatusFor(productIds, OrderStatus.CANCELLED));
        for (String id : productIds) {
            result.put(id, (int) Math.max(0, received.getOrDefault(id, 0L) - sold.getOrDefault(id, 0L)));
        }
        return result;
    }

    private static Map<String, Long> toMap(List<Object[]> rows) {
        Map<String, Long> map = new HashMap<>();
        for (Object[] row : rows) {
            map.put((String) row[0], ((Number) row[1]).longValue());
        }
        return map;
    }

    // ---------------------------------------------------------------- nhập kho (admin)

    /** Tồn hiện tại cùng lịch sử nhập của một phụ tùng. */
    @Transactional(readOnly = true)
    public StockSummaryResponse summary(String productId) {
        requirePart(productId);
        return buildSummary(productId);
    }

    /**
     * Ghi một phiếu nhập. Phụ tùng đang hết hàng (còn bán = 0) mà có hàng trở lại thì tự chuyển về Có sẵn,
     * nếu đã có ảnh (luật: phụ tùng đang bán phải có ảnh). Phụ tùng admin đang để Hết hàng dù còn tồn thì giữ nguyên.
     */
    @Transactional
    public StockSummaryResponse receive(String productId, int quantity, String note) {
        if (quantity < 1 || quantity > MAX_RECEIPT_QUANTITY) {
            throw new BadRequestException("Số lượng nhập phải từ 1 đến " + MAX_RECEIPT_QUANTITY + ".");
        }
        SparePart part = requirePart(productId);
        int before = available(productId);

        StockReceipt receipt = new StockReceipt();
        receipt.setSparePart(part);
        receipt.setQuantity(quantity);
        receipt.setReceivedAt(LocalDateTime.now());
        receipt.setNote(note == null || note.isBlank() ? null : note.trim());
        receiptRepository.saveAndFlush(receipt);

        if (before == 0 && part.getStatus() == ProductStatus.SOLD && !part.getPhotos().isEmpty()) {
            part.setStatus(ProductStatus.AVAILABLE);
        }
        return buildSummary(productId);
    }

    // ---------------------------------------------------------------- dùng bởi đặt hàng và hủy đơn

    /**
     * Gọi sau khi một đơn vừa bị hủy (đơn đã ở trạng thái CANCELLED) với số lượng của dòng bị hủy:
     * nếu trước đó món này hết hàng (còn bán = 0) thì giờ có hàng lại, đưa về Có sẵn.
     */
    @Transactional
    public void restockedByCancel(SparePart part, int cancelledQuantity) {
        int now = available(part.getProductId());
        boolean wasOutOfStock = now - cancelledQuantity <= 0;
        if (wasOutOfStock && now > 0 && part.getStatus() == ProductStatus.SOLD && !part.getPhotos().isEmpty()) {
            part.setStatus(ProductStatus.AVAILABLE);
        }
    }

    // ---------------------------------------------------------------- phụ trợ

    private SparePart requirePart(String productId) {
        return sparePartRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phụ tùng."));
    }

    private StockSummaryResponse buildSummary(String productId) {
        List<StockReceiptResponse> history = receiptRepository
                .findBySparePart_ProductIdOrderByReceivedAtDesc(productId).stream()
                .map(r -> new StockReceiptResponse(r.getReceiptId(), r.getQuantity(), r.getReceivedAt(), r.getNote()))
                .toList();
        long received = receiptRepository.sumReceived(productId);
        long sold = orderItemRepository.sumQuantityExcludingStatus(productId, OrderStatus.CANCELLED);
        return new StockSummaryResponse(productId, (int) Math.max(0, received - sold), received, sold, history);
    }
}
