<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Chi tiết đơn hàng</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<div class="don-dau">
    <h1>Đơn hàng #<c:out value="${order.shortCode}"/></h1>
    <span class="tt tt-${order.status.name()}"><c:out value="${order.status.label}"/></span>
</div>

<c:if test="${not empty flashMessage}">
    <p class="don-bao don-bao-ok"><c:out value="${flashMessage}"/></p>
</c:if>
<c:if test="${not empty flashError}">
    <p class="don-bao don-bao-loi"><c:out value="${flashError}"/></p>
</c:if>

<div class="don-ct">

    <%-- ===== Cột trái: sản phẩm, thanh toán, lịch sử ===== --%>
    <div>

        <div class="don-khoi">
            <h2>Sản phẩm</h2>
            <c:forEach var="item" items="${items}">
                <div class="don-mon">
                    <div>
                        <div class="don-mon-ten"><c:out value="${item.productName}"/></div>
                        <div class="don-mon-phu">
                            <fmt:formatNumber value="${item.unitPrice}" type="number" groupingUsed="true"/> đ
                            &times; <c:out value="${item.quantity}"/>
                        </div>
                    </div>
                    <div class="don-mon-tien">
                        <fmt:formatNumber value="${item.lineTotal}" type="number" groupingUsed="true"/> đ
                    </div>
                </div>
            </c:forEach>

            <c:if test="${not empty installation}">
                <div class="don-mon">
                    <div>
                        <div class="don-mon-ten">Phí công lắp đặt</div>
                        <div class="don-mon-phu">Lắp đặt tại cửa hàng</div>
                    </div>
                    <div class="don-mon-tien">
                        <fmt:formatNumber value="${installation.laborFee}" type="number" groupingUsed="true"/> đ
                    </div>
                </div>
            </c:if>

            <div class="don-cong">
                <span>Tổng cộng</span>
                <span><fmt:formatNumber value="${order.totalAmount}" type="number" groupingUsed="true"/> đ</span>
            </div>
        </div>

        <c:if test="${not empty refundIds}">
            <div class="don-khoi">
                <h2>Hoàn tiền</h2>
                <p class="don-bao don-bao-nhac">
                    <c:choose>
                        <c:when test="${order.status.name() == 'CANCELLED'}">Đơn hàng đã hủy nhưng cửa hàng đã nhận</c:when>
                        <c:otherwise>Đơn hàng này bị thu trùng: cửa hàng đã nhận thừa</c:otherwise>
                    </c:choose>
                    <strong><fmt:formatNumber value="${refundAmount}" type="number" groupingUsed="true"/> đ</strong>
                    qua VNPay. Cửa hàng sẽ liên hệ để hoàn tiền; vui lòng giữ mã giao dịch trong lịch sử bên dưới để đối chiếu.
                </p>
            </div>
        </c:if>

        <%-- Thanh toán VNPay chưa xong: cho thanh toán (lại) hoặc đổi sang COD (SRS 3.10) --%>
        <c:if test="${not empty payment and payment.method.name() == 'VNPAY' and payment.status.name() != 'PAID' and order.status.name() != 'CANCELLED'}">
            <div class="don-khoi">
                <h2>Thanh toán VNPay</h2>
                <c:choose>
                    <c:when test="${payment.status.name() == 'FAILED'}">
                        <p class="don-bao don-bao-loi">Lần thanh toán gần nhất không thành công.
                            <c:choose>
                                <c:when test="${vnpayEnabled}">Bạn có thể thanh toán lại hoặc chuyển sang thanh toán khi nhận hàng.</c:when>
                                <c:otherwise>Cổng VNPay đang tạm thời không khả dụng nên chưa thể thanh toán lại; bạn có thể chuyển sang thanh toán khi nhận hàng (COD).</c:otherwise>
                            </c:choose>
                        </p>
                    </c:when>
                    <c:otherwise>
                        <p class="don-bao don-bao-nhac">Đơn hàng chưa được thanh toán.<c:if test="${not vnpayEnabled}">
                            Cổng VNPay đang tạm thời không khả dụng; bạn có thể chuyển sang thanh toán khi nhận hàng (COD).</c:if></p>
                    </c:otherwise>
                </c:choose>

                <div class="don-nut">
                    <c:if test="${vnpayEnabled}">
                        <form action="${pageContext.request.contextPath}/vnpay/pay" method="post">
                            <input type="hidden" name="id" value="<c:out value='${order.orderId}'/>">
                            <input type="submit" value="Thanh toán qua VNPay">
                        </form>
                    </c:if>
                    <form action="${pageContext.request.contextPath}/orders/pay-cod" method="post">
                        <input type="hidden" name="id" value="<c:out value='${order.orderId}'/>">
                        <input type="submit" value="Chuyển sang thanh toán khi nhận hàng (COD)">
                    </form>
                </div>
            </div>
        </c:if>

        <c:if test="${not empty attempts}">
            <div class="don-khoi">
                <h2>Lịch sử thanh toán VNPay</h2>
                <div class="don-cuon">
                <table class="don-bang">
                    <tr>
                        <th>Thời điểm</th>
                        <th>Kết quả</th>
                        <th>Mã giao dịch VNPay</th>
                    </tr>
                    <c:forEach var="a" items="${attempts}">
                        <tr>
                            <td><c:out value="${a.createdAtText}"/></td>
                            <td><span class="tt tt-${a.status.name()}"><c:out value="${a.status.label}"/></span>
                                <c:if test="${refundIds.contains(a.attemptId)}"><br><strong>${order.status.name() == 'CANCELLED' ? 'Chờ hoàn tiền' : 'Thu trùng, chờ hoàn tiền'}</strong></c:if>
                                <c:if test="${a.attemptId == appliedAttemptId and not empty refundIds}"><br>Đã trả cho đơn</c:if>
                            </td>
                            <td><c:out value="${a.transactionNo}"/></td>
                        </tr>
                    </c:forEach>
                </table>
                </div>
            </div>
        </c:if>

        <c:if test="${order.status.name() == 'COMPLETED'}">
            <div class="don-khoi">
                <h2>Bảo hành</h2>
                <p class="bh-mo">Đơn hàng đã hoàn thành. Bạn có thể gửi yêu cầu bảo hành cho sản phẩm trong đơn này.</p>
                <a class="nut" href="${pageContext.request.contextPath}/warranty">Gửi yêu cầu bảo hành</a>
            </div>
        </c:if>

    </div>

    <%-- ===== Cột phải: tóm tắt đơn ===== --%>
    <div class="don-ben">
        <div class="don-khoi">
            <h2>Thông tin đơn</h2>
            <dl style="margin:0;">
                <div class="don-cap">
                    <dt>Ngày đặt</dt>
                    <dd><c:out value="${order.createdAtText}"/></dd>
                </div>
                <div class="don-cap">
                    <dt>Trạng thái</dt>
                    <dd><span class="tt tt-${order.status.name()}"><c:out value="${order.status.label}"/></span></dd>
                </div>
                <div class="don-cap">
                    <dt>Người nhận</dt>
                    <dd><c:out value="${order.receiverName}"/><br><c:out value="${order.receiverPhone}"/></dd>
                </div>
                <div class="don-cap">
                    <dt>Nhận hàng</dt>
                    <dd><c:out value="${order.deliveryMethod.label}"/></dd>
                </div>
                <c:if test="${not empty order.shippingAddress}">
                    <div class="don-cap">
                        <dt>Địa chỉ</dt>
                        <dd><c:out value="${order.shippingAddress}"/></dd>
                    </div>
                </c:if>
                <c:if test="${not empty payment}">
                    <div class="don-cap">
                        <dt>Thanh toán</dt>
                        <dd><c:out value="${payment.method.label}"/><br>
                            <span class="tt tt-${payment.status.name()}"><c:out value="${payment.status.label}"/></span>
                        </dd>
                    </div>
                </c:if>
                <c:if test="${not empty installation}">
                    <div class="don-cap">
                        <dt>Lịch lắp đặt</dt>
                        <dd>Ngày <c:out value="${installation.scheduledDateText}"/><br>
                            <span class="tt tt-${installation.status.name()}"><c:out value="${installation.status.label}"/></span>
                        </dd>
                    </div>
                </c:if>
            </dl>

            <div class="don-cong">
                <span>Tổng cộng</span>
                <span><fmt:formatNumber value="${order.totalAmount}" type="number" groupingUsed="true"/> đ</span>
            </div>
        </div>
    </div>

</div>

<a class="don-ve" href="${pageContext.request.contextPath}/orders">&larr; Danh sách đơn hàng</a>

</body>
</html>