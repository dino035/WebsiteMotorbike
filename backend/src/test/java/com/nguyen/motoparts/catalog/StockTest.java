package com.nguyen.motoparts.catalog;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nguyen.motoparts.MotoPartsApplication;
import com.nguyen.motoparts.catalog.entity.SparePart;
import com.nguyen.motoparts.catalog.entity.SparePartPhoto;
import com.nguyen.motoparts.catalog.repository.ProductRepository;
import com.nguyen.motoparts.catalog.service.StockService;
import com.nguyen.motoparts.common.enums.ProductStatus;
import com.nguyen.motoparts.order.entity.Order;
import com.nguyen.motoparts.order.repository.OrderRepository;
import com.nguyen.motoparts.order.service.VnpayOrderExpiryService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/**
 * Kiểm thử tồn kho phụ tùng (số còn bán = tổng nhập − tổng trong các đơn chưa hủy) trên ứng dụng + PostgreSQL thật.
 * Chạy khi có TEST_DB_URL (xem AuthSecurityTest); không có thì bỏ qua.
 */
@EnabledIfEnvironmentVariable(named = "TEST_DB_URL", matches = ".+")
@SpringBootTest(
        classes = MotoPartsApplication.class,
        properties = {
                "spring.datasource.url=${TEST_DB_URL}",
                "spring.datasource.username=${TEST_DB_USERNAME:postgres}",
                "spring.datasource.password=${TEST_DB_PASSWORD:}",
                "spring.jpa.hibernate.ddl-auto=update",
                "spring.jpa.show-sql=false",
                "app.jwt.secret=test-secret-test-secret-test-secret-0123456789",
                "app.admin.email=admin-test@example.com",
                "app.admin.password=AdminPass123",
                "app.cart.hold-minutes=30",
                "app.vnpay.tmn-code=TESTTMN",
                "app.vnpay.hash-secret=test-vnpay-secret-0123456789",
                "app.vnpay.return-url=http://localhost:3000/payment/vnpay-return"
        })
@AutoConfigureMockMvc
class StockTest {

    private static final String PASSWORD = "Passw0rd!x";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired ProductRepository productRepository;
    @Autowired OrderRepository orderRepository;
    @Autowired StockService stockService;
    @Autowired VnpayOrderExpiryService expiryService;

    // ---------------------------------------------------------------- helpers

    private String register() throws Exception {
        String email = "stock-" + UUID.randomUUID().toString().substring(0, 8) + "@test.local";
        MvcResult r = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("email", email, "password", PASSWORD)))).andReturn();
        assertEquals(201, r.getResponse().getStatus());
        return read(r).get("token").asText();
    }

    private String adminToken() throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("email", "admin-test@example.com", "password", "AdminPass123")))).andReturn();
        assertEquals(200, r.getResponse().getStatus());
        return read(r).get("token").asText();
    }

    /** Phụ tùng mới chưa nhập kho, giá 10.000, đang AVAILABLE; có ảnh để mở bán lại được khi có hàng. */
    private SparePart newPart() {
        SparePart p = new SparePart();
        p.setName("Phu tung kho " + UUID.randomUUID().toString().substring(0, 6));
        p.setPrice(new BigDecimal("10000"));
        p.setStatus(ProductStatus.AVAILABLE);
        p.setPartType("Nhot");
        SparePartPhoto photo = new SparePartPhoto();
        photo.setStoragePath("test/" + UUID.randomUUID() + ".jpg");
        photo.setImageUrl("http://localhost/test.jpg");
        p.addPhoto(photo);
        return productRepository.save(p);
    }

    private SparePart partWithStock(int quantity) {
        SparePart p = newPart();
        stockService.receive(p.getProductId(), quantity, "test");
        return p;
    }

    private static MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder b, String token) {
        return b.header("Authorization", "Bearer " + token);
    }

    private JsonNode read(MvcResult r) throws Exception {
        return json.readTree(r.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private MvcResult addToCart(String token, String productId, int quantity) throws Exception {
        return mvc.perform(auth(post("/api/cart/items").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("productId", productId, "quantity", quantity))), token)).andReturn();
    }

    private MvcResult checkout(String token) throws Exception {
        Map<String, Object> body = new HashMap<>();
        body.put("deliveryMethod", "DELIVERY");
        body.put("receiverName", "Nguyen Van A");
        body.put("receiverPhone", "0912345678");
        body.put("shippingAddress", "12 Le Loi, Quan 1");
        body.put("paymentMethod", "COD");
        body.put("returnPolicyAccepted", true);
        return mvc.perform(auth(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body)), token)).andReturn();
    }

    /** Thêm vào giỏ rồi đặt hàng, kỳ vọng thành công; trả mã đơn. */
    private String buy(String token, String productId, int quantity) throws Exception {
        assertEquals(200, addToCart(token, productId, quantity).getResponse().getStatus());
        MvcResult r = checkout(token);
        assertEquals(201, r.getResponse().getStatus(), r.getResponse().getContentAsString(StandardCharsets.UTF_8));
        return read(r).get("orderId").asText();
    }

    private MvcResult adminSetStatus(String orderId, String status) throws Exception {
        return mvc.perform(auth(post("/api/admin/orders/" + orderId + "/status")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("status", status))), adminToken())).andReturn();
    }

    private String message(MvcResult r) throws Exception {
        return read(r).get("message").asText();
    }

    private String status(String productId) {
        return productRepository.findById(productId).orElseThrow().getStatus().name();
    }

    // ---------------------------------------------------------------- công thức

    @Test
    void availableIsReceivedMinusActiveOrders() throws Exception {
        SparePart part = partWithStock(10);
        stockService.receive(part.getProductId(), 5, "nhập thêm");
        assertEquals(15, stockService.available(part.getProductId()));

        String token = register();
        String o1 = buy(token, part.getProductId(), 4);
        assertEquals(11, stockService.available(part.getProductId()));
        buy(token, part.getProductId(), 6);
        assertEquals(5, stockService.available(part.getProductId()));

        assertEquals(200, adminSetStatus(o1, "CANCELLED").getResponse().getStatus());
        assertEquals(9, stockService.available(part.getProductId()), "đơn hủy thì 4 cái trở lại kho");
    }

    @Test
    void partWithoutReceiptsHasNoStock() {
        assertEquals(0, stockService.available(newPart().getProductId()));
    }

    @Test
    void receiveValidatesQuantityAndUnknownPart() {
        SparePart part = newPart();
        assertThrows400(() -> stockService.receive(part.getProductId(), 0, null));
        assertThrows400(() -> stockService.receive(part.getProductId(), -3, null));
        assertThrows400(() -> stockService.receive(part.getProductId(), StockService.MAX_RECEIPT_QUANTITY + 1, null));
        assertEquals(0, stockService.available(part.getProductId()));
    }

    private void assertThrows400(org.junit.jupiter.api.function.Executable e) {
        org.junit.jupiter.api.Assertions.assertThrows(com.nguyen.motoparts.common.exception.BadRequestException.class, e);
    }

    // ---------------------------------------------------------------- hiển thị cho khách

    @Test
    void catalogShowsRemainingStock() throws Exception {
        SparePart part = partWithStock(7);
        MvcResult r = mvc.perform(get("/api/products/" + part.getProductId())).andReturn();
        assertEquals(200, r.getResponse().getStatus());
        assertEquals(7, read(r).get("sparePart").get("stockQuantity").asInt());

        MvcResult list = mvc.perform(get("/api/products").param("keyword", part.getName())).andReturn();
        JsonNode first = read(list).get("items").get(0);
        assertEquals(7, first.get("stockQuantity").asInt());
    }

    // ---------------------------------------------------------------- giỏ hàng

    /** Giỏ không nhận quá số còn trong kho, cả khi cộng dồn (2 + 2 > 3) lẫn khi đổi số lượng. */
    @Test
    void cartRejectsMoreThanStock() throws Exception {
        SparePart part = partWithStock(3);
        String token = register();

        MvcResult tooMany = addToCart(token, part.getProductId(), 4);
        assertEquals(409, tooMany.getResponse().getStatus());
        assertTrue(message(tooMany).contains("3"), message(tooMany));

        assertEquals(200, addToCart(token, part.getProductId(), 2).getResponse().getStatus());
        MvcResult over = addToCart(token, part.getProductId(), 2);
        assertEquals(409, over.getResponse().getStatus());

        JsonNode cart = read(mvc.perform(auth(get("/api/cart"), token)).andReturn());
        String lineId = cart.get("lines").get(0).get("cartItemId").asText();
        assertEquals(3, cart.get("lines").get(0).get("stockQuantity").asInt());
        MvcResult put = mvc.perform(auth(put("/api/cart/items/" + lineId).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("quantity", 4))), token)).andReturn();
        assertEquals(409, put.getResponse().getStatus());
        MvcResult ok = mvc.perform(auth(put("/api/cart/items/" + lineId).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("quantity", 3))), token)).andReturn();
        assertEquals(200, ok.getResponse().getStatus());
    }

    /** Phụ tùng chưa nhập kho thì không thêm vào giỏ được. */
    @Test
    void cartWithNoStockIsRejected() throws Exception {
        SparePart part = newPart();
        assertEquals(409, addToCart(register(), part.getProductId(), 1).getResponse().getStatus());
    }

    /**
     * Giỏ không giữ chỗ: A bỏ 20 cái vào giỏ, B vẫn mua được 22. A mở giỏ thấy số lượng giảm còn 3 kèm thông báo, mua
     * nốt thì hết hàng.
     */
    @Test
    void cartDoesNotReserveStockAndShrinksWhenSomeoneElseBuys() throws Exception {
        SparePart part = partWithStock(25);
        String a = register();
        String b = register();

        assertEquals(200, addToCart(a, part.getProductId(), 20).getResponse().getStatus());
        buy(b, part.getProductId(), 22);

        JsonNode cart = read(mvc.perform(auth(get("/api/cart"), a)).andReturn());
        assertEquals(3, cart.get("lines").get(0).get("quantity").asInt());
        assertEquals(3, cart.get("lines").get(0).get("stockQuantity").asInt());
        assertFalse(cart.get("notices").isEmpty());

        MvcResult r = checkout(a);
        assertEquals(201, r.getResponse().getStatus());
        assertEquals(0, stockService.available(part.getProductId()));
        assertEquals("SOLD", status(part.getProductId()));
    }

    /** Người khác lấy hết hàng thì dòng trong giỏ bị gỡ. */
    @Test
    void cartLineIsDroppedWhenStockRunsOut() throws Exception {
        SparePart part = partWithStock(2);
        String a = register();
        String b = register();
        assertEquals(200, addToCart(a, part.getProductId(), 1).getResponse().getStatus());
        buy(b, part.getProductId(), 2);

        JsonNode cart = read(mvc.perform(auth(get("/api/cart"), a)).andReturn());
        assertEquals(0, cart.get("lines").size());
        assertFalse(cart.get("notices").isEmpty());
    }

    // ---------------------------------------------------------------- đặt hàng

    /** Đặt hàng bị từ chối khi kho không đủ (chỉ còn 1). */
    @Test
    void orderRejectedWhenNotEnoughStock() throws Exception {
        SparePart part = partWithStock(5);
        String a = register();
        String b = register();
        assertEquals(200, addToCart(a, part.getProductId(), 4).getResponse().getStatus());
        assertEquals(200, addToCart(b, part.getProductId(), 4).getResponse().getStatus());
        assertEquals(201, checkout(a).getResponse().getStatus());

        MvcResult r = checkout(b);
        assertEquals(409, r.getResponse().getStatus());
        assertTrue(message(r).contains("1"), message(r));
        assertEquals(1, stockService.available(part.getProductId()));
        assertEquals("AVAILABLE", status(part.getProductId()));
    }

    @Test
    void lastItemsMakePartSoldAndCancelMakesItAvailableAgain() throws Exception {
        SparePart part = partWithStock(2);
        String token = register();
        String orderId = buy(token, part.getProductId(), 2);
        assertEquals(0, stockService.available(part.getProductId()));
        assertEquals("SOLD", status(part.getProductId()));

        assertEquals(200, adminSetStatus(orderId, "CANCELLED").getResponse().getStatus());
        assertEquals(2, stockService.available(part.getProductId()));
        assertEquals("AVAILABLE", status(part.getProductId()), "hủy đơn thì phụ tùng bán lại được");
    }

    @Test
    void receivingStockReopensSoldOutPart() throws Exception {
        SparePart part = partWithStock(1);
        buy(register(), part.getProductId(), 1);
        assertEquals("SOLD", status(part.getProductId()));
        stockService.receive(part.getProductId(), 4, "nhập lại");
        assertEquals(4, stockService.available(part.getProductId()));
        assertEquals("AVAILABLE", status(part.getProductId()), "nhập hàng thì phụ tùng hết hàng được mở bán lại");
    }

    @Test
    void vnpayExpiryReturnsStock() throws Exception {
        SparePart part = partWithStock(3);
        String token = register();
        assertEquals(200, addToCart(token, part.getProductId(), 3).getResponse().getStatus());
        Map<String, Object> body = new HashMap<>();
        body.put("deliveryMethod", "DELIVERY");
        body.put("receiverName", "Nguyen Van A");
        body.put("receiverPhone", "0912345678");
        body.put("shippingAddress", "12 Le Loi, Quan 1");
        body.put("paymentMethod", "VNPAY");
        body.put("returnPolicyAccepted", true);
        MvcResult r = mvc.perform(auth(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body)), token)).andReturn();
        assertEquals(201, r.getResponse().getStatus(), r.getResponse().getContentAsString(StandardCharsets.UTF_8));
        String orderId = read(r).get("orderId").asText();
        assertEquals(0, stockService.available(part.getProductId()));

        Order order = orderRepository.findById(orderId).orElseThrow();
        assertTrue(expiryService.expireIfStillUnpaid(orderId, order.getOrderDate().plusDays(1)));
        assertEquals(3, stockService.available(part.getProductId()), "đơn VNPay tự hủy thì trả hàng về kho");
        assertEquals("AVAILABLE", status(part.getProductId()));
    }

    @Test
    void lastItemGoesToOnlyOneBuyerUnderConcurrency() throws Exception {
        SparePart part = partWithStock(1);
        int buyers = 4;
        List<String> tokens = new ArrayList<>();
        for (int i = 0; i < buyers; i++) {
            String t = register();
            assertEquals(200, addToCart(t, part.getProductId(), 1).getResponse().getStatus());
            tokens.add(t);
        }
        ExecutorService pool = Executors.newFixedThreadPool(buyers);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (String t : tokens) {
            results.add(pool.submit(() -> {
                go.await();
                return checkout(t).getResponse().getStatus();
            }));
        }
        go.countDown();
        int created = 0;
        for (Future<Integer> f : results) {
            if (f.get() == 201) {
                created++;
            }
        }
        pool.shutdown();
        assertEquals(1, created, "chỉ một người mua được cái cuối cùng");
        assertEquals(0, stockService.available(part.getProductId()));
    }

    // ---------------------------------------------------------------- Admin

    /** Admin nhập kho và xem lịch sử; khách thường không gọi được. */
    @Test
    void adminReceivesStockAndSeesHistory() throws Exception {
        SparePart part = newPart();
        String admin = adminToken();

        MvcResult r = mvc.perform(auth(post("/api/admin/spare-parts/" + part.getProductId() + "/stock-receipts")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("quantity", 12, "note", "Nhập lô 1"))), admin)).andReturn();
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString(StandardCharsets.UTF_8));
        assertEquals(12, read(r).get("available").asInt());

        MvcResult bad = mvc.perform(auth(post("/api/admin/spare-parts/" + part.getProductId() + "/stock-receipts")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("quantity", 0))), admin)).andReturn();
        assertEquals(400, bad.getResponse().getStatus());

        JsonNode summary = read(mvc.perform(auth(get("/api/admin/spare-parts/" + part.getProductId() + "/stock"), admin)).andReturn());
        assertEquals(12, summary.get("available").asInt());
        assertEquals(12, summary.get("totalReceived").asInt());
        assertEquals(1, summary.get("receipts").size());
        assertEquals("Nhập lô 1", summary.get("receipts").get(0).get("note").asText());

        assertEquals(403, mvc.perform(auth(get("/api/admin/spare-parts/" + part.getProductId() + "/stock"), register())).andReturn()
                .getResponse().getStatus());
    }

    /** Phụ tùng chưa nhập kho (chưa có ảnh) thì không chuyển sang Có sẵn được. */
    @Test
    void cannotMarkAvailableWithoutStock() throws Exception {
        SparePart part = newPart();
        Map<String, Object> body = Map.of("name", part.getName(), "price", 10000, "status", "AVAILABLE",
                "partType", "Nhot", "partOrigin", "GENUINE");
        MvcResult r = mvc.perform(auth(put("/api/admin/spare-parts/" + part.getProductId())
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)), adminToken())).andReturn();
        assertEquals(409, r.getResponse().getStatus());
    }

    @Test
    void deletingPartRemovesItsReceipts() throws Exception {
        SparePart part = partWithStock(5);
        MvcResult r = mvc.perform(auth(delete("/api/admin/spare-parts/" + part.getProductId()), adminToken())).andReturn();
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString(StandardCharsets.UTF_8));
        assertFalse(productRepository.existsById(part.getProductId()));
        assertEquals(0, stockService.available(part.getProductId()));
    }
}
