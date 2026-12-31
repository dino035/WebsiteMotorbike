<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Kết quả thanh toán VNPay</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<%-- Thành công hay không quyết định màu và biểu tượng của cả thẻ --%>
<c:set var="thanhCong" value="${empty problem and (outcome == 'PAID' or (outcome == 'ALREADY_PROCESSED' and attempt.status.name() == 'PAID'))}"/>
<c:set var="canLuuY" value="${empty problem and (outcome == 'PAID_ORDER_CANCELLED' or outcome == 'PAID_DUPLICATE')}"/>

<div class="kq">

    <c:choose>
        <c:when test="${thanhCong}">
            <div class="kq-dau kq-dau-ok">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="4 12.5 9.5 18 20 6"></polyline>
                </svg>
            </div>
        </c:when>
        <c:when test="${canLuuY}">
            <div class="kq-dau kq-dau-nhac">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
                     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <line x1="12" y1="7" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12" y2="17"></line>
                    <circle cx="12" cy="12" r="9"></circle>
                </svg>
            </div>
        </c:when>
        <c:otherwise>
            <div class="kq-dau kq-dau-loi">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                </svg>
            </div>
        </c:otherwise>
    </c:choose>

    <c:choose>
        <c:when test="${not empty problem}">
            <h1>Không xác nhận được</h1>
            <p class="kq-mo"><c:out value="${problem}"/></p>
        </c:when>
        <c:otherwise>
            <c:choose>
                <c:when test="${outcome == 'PAID'}">
                    <h1>Thanh toán thành công</h1>
                    <p class="kq-mo">Đơn hàng #<c:out value="${order.shortCode}"/> đã được thanh toán.</p>
                </c:when>
                <c:when test="${outcome == 'ALREADY_PROCESSED' and attempt.status.name() == 'PAID'}">
                    <h1>Giao dịch đã được ghi nhận</h1>
                    <p class="kq-mo">Khoản thanh toán này đã được ghi nhận thành công trước đó cho đơn hàng
                        #<c:out value="${order.shortCode}"/>.</p>
                </c:when>
                <c:when test="${outcome == 'ALREADY_PROCESSED'}">
                    <h1>Giao dịch không thành công</h1>
                    <p class="kq-mo">Giao dịch này đã được ghi nhận là không thành công trước đó
                        (đơn hàng #<c:out value="${order.shortCode}"/>).</p>
                </c:when>
                <c:when test="${outcome == 'PAID_ORDER_CANCELLED' or outcome == 'PAID_DUPLICATE'}">
                    <h1>Đã nhận tiền nhưng không áp dụng được</h1>
                    <p class="kq-mo">Cửa hàng đã nhận tiền của bạn nhưng không thể áp dụng cho đơn hàng
                        #<c:out value="${order.shortCode}"/>
                        (<c:choose><c:when test="${outcome == 'PAID_DUPLICATE'}">đơn đã được thanh toán trước đó</c:when><c:otherwise>đơn đã bị hủy</c:otherwise></c:choose>).
                        Cửa hàng sẽ liên hệ để hoàn tiền.</p>
                </c:when>
                <c:when test="${outcome == 'FAILED'}">
                    <h1>Thanh toán không thành công</h1>
                    <p class="kq-mo"><c:out value="${reason}"/>.<br>
                        Đơn hàng #<c:out value="${order.shortCode}"/> vẫn được giữ. Bạn có thể thanh toán lại bằng VNPay
                        hoặc chuyển sang thanh toán khi nhận hàng ở trang chi tiết đơn.</p>
                </c:when>
                <c:when test="${outcome == 'AMOUNT_MISMATCH'}">
                    <h1>Số tiền không khớp</h1>
                    <p class="kq-mo">Số tiền không khớp với đơn hàng nên giao dịch không được ghi nhận.</p>
                </c:when>
                <c:otherwise>
                    <h1>Không tìm thấy giao dịch</h1>
                    <p class="kq-mo">Hệ thống không tìm thấy giao dịch này.</p>
                </c:otherwise>
            </c:choose>

            <c:if test="${not empty attempt and (outcome == 'PAID' or outcome == 'ALREADY_PROCESSED')}">
                <dl class="kq-bang">
                    <div class="don-cap">
                        <dt>Mã giao dịch VNPay</dt>
                        <dd><c:out value="${attempt.transactionNo}"/></dd>
                    </div>
                    <div class="don-cap">
                        <dt>Ngân hàng</dt>
                        <dd><c:out value="${attempt.bankCode}"/></dd>
                    </div>
                    <div class="don-cap">
                        <dt>Số tiền</dt>
                        <dd><fmt:formatNumber value="${attempt.amount}" type="number" groupingUsed="true"/> đ</dd>
                    </div>
                </dl>
            </c:if>
        </c:otherwise>
    </c:choose>

    <div class="kq-nut">
        <c:if test="${not empty order}">
            <a class="nut nut-chinh"
               href="${pageContext.request.contextPath}/orders/detail?id=<c:out value='${order.orderId}'/>">Xem chi tiết đơn hàng</a>
        </c:if>
        <a class="nut" href="${pageContext.request.contextPath}/orders">Danh sách đơn hàng</a>
    </div>

</div>
</body>
</html>