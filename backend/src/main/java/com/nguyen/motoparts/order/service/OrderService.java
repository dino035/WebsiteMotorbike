package com.nguyen.motoparts.order.service;

import com.nguyen.motoparts.account.repository.UserRepository;
import com.nguyen.motoparts.aftersales.service.NotificationService;
import com.nguyen.motoparts.cart.entity.CartItem;
import com.nguyen.motoparts.cart.repository.CartItemRepository;
import com.nguyen.motoparts.cart.repository.ProductLockRepository;
import com.nguyen.motoparts.catalog.entity.Product;
import com.nguyen.motoparts.catalog.entity.SparePart;
import com.nguyen.motoparts.catalog.repository.ProductRepository;
import com.nguyen.motoparts.catalog.service.StockService;
import com.nguyen.motoparts.common.enums.DeliveryMethod;
import com.nguyen.motoparts.common.enums.InstallationStatus;
import com.nguyen.motoparts.common.enums.NotificationType;
import com.nguyen.motoparts.common.enums.OrderStatus;
import com.nguyen.motoparts.common.enums.PaymentMethod;
import com.nguyen.motoparts.common.enums.PaymentStatus;
import com.nguyen.motoparts.common.enums.ProductStatus;
import com.nguyen.motoparts.common.exception.BadRequestException;
import com.nguyen.motoparts.common.exception.ConflictException;
import com.nguyen.motoparts.common.exception.ResourceNotFoundException;
import com.nguyen.motoparts.order.dto.CheckoutPolicyResponse;
import com.nguyen.motoparts.order.dto.CheckoutRequest;
import com.nguyen.motoparts.order.dto.OrderDetailResponse;
import com.nguyen.motoparts.order.dto.OrderSummaryResponse;
import com.nguyen.motoparts.order.entity.InstallationRequest;
import com.nguyen.motoparts.order.entity.Order;
import com.nguyen.motoparts.order.entity.OrderItem;
import com.nguyen.motoparts.order.entity.Payment;
import com.nguyen.motoparts.order.repository.InstallationRequestRepository;
import com.nguyen.motoparts.order.repository.OrderRepository;
import com.nguyen.motoparts.order.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Đặt hàng và xem đơn của khách (SRS 3.10, 3.11, 3.12).
 *
 * Đặt hàng chạy trong MỘT giao dịch: khóa tài khoản, khóa từng dòng sản phẩm (theo thứ tự mã để hai đơn cùng lúc
 * không khóa chéo), kiểm tra lại còn bán được, tạo đơn + dòng hàng + thanh toán, chuyển xe và
 * phụ tùng vừa hết hàng sang SOLD, xóa giỏ.
 * Thứ tự khóa luôn là tài khoản, rồi sản phẩm, rồi ngày lắp đặt (giống ShoppingCartService nên không khóa chéo với giỏ).
 */
@Service
public class OrderService {

    private static final Pattern PHONE = Pattern.compile("^(0|\\+84)[0-9]{9}$");
    private static final String MOTORBIKE = "Motorbike";

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final InstallationRequestRepository installationRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final ProductLockRepository productLockRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final VnpayGateway vnpayGateway;
    private final VnpayOrderExpiryService vnpayExpiry;
    private final StockService stockService;
    private final int holdMinutes;

    public OrderService(OrderRepository orderRepository, PaymentRepository paymentRepository,
                        InstallationRequestRepository installationRepository, CartItemRepository cartItemRepository,
                        ProductRepository productRepository, ProductLockRepository productLockRepository,
                        UserRepository userRepository, NotificationService notificationService,
                        VnpayGateway vnpayGateway, VnpayOrderExpiryService vnpayExpiry,
                        StockService stockService,
                        @Value("${app.cart.hold-minutes:30}") int holdMinutes) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.installationRepository = installationRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.productLockRepository = productLockRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.vnpayGateway = vnpayGateway;
        this.vnpayExpiry = vnpayExpiry;
        this.stockService = stockService;
        this.holdMinutes = holdMinutes;
    }

    /** Quy tắc đặt hàng cho giao diện: phí và giới hạn lắp đặt, VNPay có dùng được không, thời hạn trả tiền. */
    public CheckoutPolicyResponse policy() {
        return new CheckoutPolicyResponse(InstallationPolicy.LABOR_FEE, InstallationPolicy.MAX_PER_DAY,
                InstallationPolicy.MAX_DAYS_AHEAD, vnpayGateway.isConfigured(), vnpayExpiry.holdMinutes());
    }

    // ---------------------------------------------------------------- đặt hàng

    /**
     * Đặt hàng từ giỏ, tất cả trong một giao dịch:
     * 1) kiểm tra dữ liệu gửi lên (chưa chạm cơ sở dữ liệu);
     * 2) khóa tài khoản rồi đọc giỏ, để đặt hàng và sửa giỏ cùng lúc chạy lần lượt;
     * 3) khóa từng sản phẩm theo thứ tự mã rồi mới đọc. Xe đã hết hạn giữ mà khách khác đang giữ thì không được mua,
     * còn mua được thì chuyển sang SOLD. Phụ tùng tính số còn bán sau khi khóa nên đơn tới trước được trước, lấy hết số
     * cuối cùng thì chuyển sang Hết hàng;
     * 4) lắp đặt tại cửa hàng chỉ cho đơn có phụ tùng; khóa ngày hẹn để hai đơn cùng ngày chạy lần lượt, ngày phải còn
     * chỗ. Tổng đơn tính bằng một công thức: các dòng hàng cộng phí công của lịch còn hiệu lực;
     * 5) tạo thanh toán (COD chờ Admin xác nhận đã thu tiền, VNPay khách bấm trả ở bước sau), xóa giỏ và gửi thông báo.
     */
    @Transactional
    public OrderDetailResponse placeOrder(String accountId, CheckoutRequest req) {
        String receiverName = req.receiverName().trim();
        String receiverPhone = normalizePhone(req.receiverPhone());
        DeliveryMethod delivery = req.deliveryMethod();
        String shippingAddress = null;
        if (delivery == DeliveryMethod.DELIVERY) {
            shippingAddress = req.shippingAddress() == null ? "" : req.shippingAddress().trim();
            if (shippingAddress.isEmpty()) {
                throw new BadRequestException("Vui lòng nhập địa chỉ giao hàng.");
            }
        }
        if (req.paymentMethod() == PaymentMethod.VNPAY && !vnpayGateway.isConfigured()) {
            throw new BadRequestException("Hệ thống chưa cấu hình VNPay, vui lòng chọn thanh toán khi nhận hàng (COD).");
        }
        if (!req.returnPolicyAccepted()) {
            throw new BadRequestException("Vui lòng xác nhận chính sách đổi trả để tiếp tục.");
        }
        LocalDate installDate = null;
        if (delivery == DeliveryMethod.INSTALL) {
            installDate = req.installDate();
            InstallationPolicy.validateDate(installDate, LocalDate.now());
        }

        userRepository.findByIdForUpdate(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản."));
        List<CartItem> cartItems = cartItemRepository.findByCart_AccountIdOrderByAddedAtAsc(accountId);
        if (cartItems.isEmpty()) {
            throw new BadRequestException("Giỏ hàng của bạn đang trống, hãy thêm sản phẩm trước khi đặt hàng.");
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime cutoff = now.minusMinutes(holdMinutes);

        Order order = new Order();
        order.setAccountId(accountId);
        order.setStatus(OrderStatus.PENDING);
        order.setDeliveryMethod(delivery);
        order.setReceiverName(receiverName);
        order.setReceiverPhone(receiverPhone);
        order.setShippingAddress(shippingAddress);
        order.setReturnPolicyAccepted(true);
        order.setOrderDate(now);

        boolean hasSparePart = false;
        List<CartItem> ordered = cartItems.stream().sorted(Comparator.comparing(CartItem::getProductId)).toList();
        for (CartItem item : ordered) {
            productLockRepository.lockById(item.getProductId());
            Product product = productRepository.findById(item.getProductId()).orElse(null);

            if (product == null || product.getStatus() != ProductStatus.AVAILABLE) {
                throw unavailable(product);
            }
            if (MOTORBIKE.equals(product.getTypeCode())) {
                if (item.getAddedAt() != null && item.getAddedAt().isBefore(cutoff)
                        && cartItemRepository.countHeldByOthers(product.getProductId(), accountId, cutoff) > 0) {
                    throw unavailable(product);
                }
                product.setStatus(ProductStatus.SOLD);
            } else {
                hasSparePart = true;
                if (product instanceof SparePart) {
                    int available = stockService.available(product.getProductId());
                    if (item.getQuantity() > available) {
                        throw new ConflictException(available <= 0
                                ? "\"" + product.getName() + "\" vừa hết hàng, vui lòng kiểm tra lại giỏ hàng."
                                : "\"" + product.getName() + "\" chỉ còn " + available
                                + " sản phẩm, vui lòng giảm số lượng trong giỏ hàng.");
                    }
                    if (available - item.getQuantity() <= 0) {
                        product.setStatus(ProductStatus.SOLD);
                    }
                }
            }

            OrderItem line = new OrderItem();
            line.setProductId(product.getProductId());
            line.setProductName(product.getName());
            line.setUnitPrice(product.getPrice() == null ? BigDecimal.ZERO : product.getPrice());
            line.setQuantity(item.getQuantity());
            order.addItem(line);
        }

        if (delivery == DeliveryMethod.INSTALL) {
            if (!hasSparePart) {
                throw new BadRequestException("Lắp đặt tại cửa hàng chỉ áp dụng cho đơn hàng có phụ tùng.");
            }
            installationRepository.lockDay(installDate.toEpochDay());
            if (installationRepository.countByPreferredDateAndStatusNot(installDate, InstallationStatus.CANCELLED)
                    >= InstallationPolicy.MAX_PER_DAY) {
                throw new ConflictException("Ngày này đã kín lịch, vui lòng chọn ngày khác.");
            }
            InstallationRequest installation = new InstallationRequest();
            installation.setAccountId(accountId);
            installation.setPreferredDate(installDate);
            installation.setLaborFee(InstallationPolicy.LABOR_FEE);
            installation.setStatus(InstallationStatus.SCHEDULED);
            installation.setCreatedAt(now);
            order.attachInstallation(installation);
        }
        order.recalculateTotal();
        BigDecimal total = order.getTotalAmount();
        orderRepository.save(order);

        Payment payment = new Payment();
        payment.setOrderId(order.getOrderId());
        payment.setMethod(req.paymentMethod());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setAmount(total);
        payment.setCreatedAt(now);
        paymentRepository.save(payment);

        for (CartItem item : cartItems) {
            item.getCart().removeItem(item);
            cartItemRepository.delete(item);
        }
        notificationService.notify(accountId, NotificationType.ORDER_PLACED,
                "Đơn hàng #" + order.getShortCode() + " đã được đặt thành công");

        return toDetail(order, payment);
    }

    // ---------------------------------------------------------------- xem đơn của tôi

    /** Đơn hàng của khách, mới nhất trước. */
    @Transactional(readOnly = true)
    public List<OrderSummaryResponse> listMine(String accountId) {
        List<Order> orders = orderRepository.findByAccountIdOrderByOrderDateDesc(accountId);
        Map<String, Payment> payments = paymentRepository
                .findByOrderIdIn(orders.stream().map(Order::getOrderId).toList()).stream()
                .collect(Collectors.toMap(Payment::getOrderId, Function.identity()));
        return orders.stream().map(o -> toSummary(o, payments.get(o.getOrderId()))).toList();
    }

    /** Chi tiết một đơn hàng của chính khách. */
    @Transactional(readOnly = true)
    public OrderDetailResponse getMine(String accountId, String orderId) {
        Order order = orderRepository.findByOrderIdAndAccountId(orderId, accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng."));
        return toDetail(order, paymentRepository.findByOrderId(orderId).orElse(null));
    }

    // ---------------------------------------------------------------- phụ trợ

    static OrderSummaryResponse toSummary(Order o, Payment p) {
        int itemCount = o.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
        return new OrderSummaryResponse(o.getOrderId(), o.getShortCode(), o.getOrderDate(),
                o.getStatus().name(), o.getStatus().labelFor(o.getDeliveryMethod()), o.getTotalAmount(), itemCount,
                p == null ? null : p.getMethod().name(), p == null ? null : p.getMethod().getLabel(),
                p == null ? null : p.getStatus().name(), p == null ? null : p.getStatus().getLabel());
    }

    static OrderDetailResponse toDetail(Order o, Payment p) {
        List<OrderDetailResponse.Item> items = o.getItems().stream()
                .sorted(Comparator.comparing(OrderItem::getProductName, Comparator.nullsLast(String::compareTo)))
                .map(i -> new OrderDetailResponse.Item(i.getProductId(), i.getProductName(), i.getUnitPrice(),
                        i.getQuantity(), i.getLineTotal()))
                .toList();
        OrderDetailResponse.PaymentInfo payment = p == null ? null : new OrderDetailResponse.PaymentInfo(
                p.getMethod().name(), p.getMethod().getLabel(), p.getStatus().name(), p.getStatus().getLabel(),
                p.getAmount(), p.getPaidAt(),
                p.getMethod() == PaymentMethod.VNPAY && p.getStatus() != PaymentStatus.PAID
                        && o.getStatus() != OrderStatus.CANCELLED);
        InstallationRequest ir = o.getInstallationRequest();
        OrderDetailResponse.InstallationInfo installation = ir == null ? null : new OrderDetailResponse.InstallationInfo(
                ir.getPreferredDate(), ir.getLaborFee(), ir.getStatus().name(), ir.getStatus().getLabel());
        return new OrderDetailResponse(o.getOrderId(), o.getShortCode(), o.getOrderDate(),
                o.getStatus().name(), o.getStatus().labelFor(o.getDeliveryMethod()),
                o.getDeliveryMethod() == null ? null : o.getDeliveryMethod().name(),
                o.getDeliveryMethod() == null ? null : o.getDeliveryMethod().getLabel(),
                o.getReceiverName(), o.getReceiverPhone(), o.getShippingAddress(), o.getTotalAmount(),
                o.isReturnPolicyAccepted(), items, payment, installation);
    }

    private static ConflictException unavailable(Product product) {
        String name = product == null ? "Một sản phẩm" : "\"" + product.getName() + "\"";
        return new ConflictException(name + " không còn khả dụng, vui lòng kiểm tra lại giỏ hàng.");
    }

    /** Bỏ khoảng trắng và dấu . ( ) - rồi kiểm tra dạng 0xxxxxxxxx hoặc +84xxxxxxxxx (giống sổ địa chỉ). */
    private static String normalizePhone(String phone) {
        String normalized = phone.trim().replaceAll("[ .()-]", "");
        if (!PHONE.matcher(normalized).matches()) {
            throw new BadRequestException("Số điện thoại không hợp lệ.");
        }
        return normalized;
    }
}
