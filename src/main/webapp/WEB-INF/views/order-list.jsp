<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Đơn hàng của tôi</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<div class="don-dau">
    <h1>Đơn hàng của tôi</h1>
</div>

<c:if test="${not empty flashMessage}">
    <p class="don-bao don-bao-ok"><c:out value="${flashMessage}"/></p>
</c:if>
<c:if test="${not empty flashError}">
    <p class="don-bao don-bao-loi"><c:out value="${flashError}"/></p>
</c:if>

<c:choose>
    <c:when test="${empty orders}">
        <div class="don-trong">
            <p>Bạn chưa có đơn hàng nào.</p>
            <a class="nut nut-chinh" href="${pageContext.request.contextPath}/products">Xem danh sách sản phẩm</a>
        </div>
    </c:when>
    <c:otherwise>
        <div class="don-ds">
            <c:forEach var="order" items="${orders}">
                <a class="don-the"
                   href="${pageContext.request.contextPath}/orders/detail?id=<c:out value='${order.orderId}'/>">

                    <div class="don-the-dau">
                        <span class="don-ma">#<c:out value="${order.shortCode}"/></span>
                        <span class="tt tt-${order.status.name()}"><c:out value="${order.status.label}"/></span>
                    </div>

                    <div class="don-the-than">
                        <span class="don-o">
                            <span class="don-o-ten">Ngày đặt</span>
                            <span class="don-o-gt"><c:out value="${order.createdAtText}"/></span>
                        </span>
                        <span class="don-o">
                            <span class="don-o-ten">Nhận hàng</span>
                            <span class="don-o-gt"><c:out value="${order.deliveryMethod.label}"/></span>
                        </span>
                        <span class="don-o">
                            <span class="don-o-ten">Tổng tiền</span>
                            <span class="don-o-gt don-tien">
                                <fmt:formatNumber value="${order.totalAmount}" type="number" groupingUsed="true"/> đ
                            </span>
                        </span>
                    </div>

                </a>
            </c:forEach>
        </div>
    </c:otherwise>
</c:choose>

</body>
</html>