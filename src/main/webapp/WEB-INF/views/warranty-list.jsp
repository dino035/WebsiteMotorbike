<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Bảo hành của tôi</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<div class="don-dau">
    <h1>Bảo hành của tôi</h1>
</div>

<c:if test="${not empty flashMessage}">
    <p class="don-bao don-bao-ok"><c:out value="${flashMessage}"/></p>
</c:if>
<c:if test="${not empty flashError}">
    <p class="don-bao don-bao-loi"><c:out value="${flashError}"/></p>
</c:if>

<h2 class="bh-muc">Sản phẩm có thể gửi yêu cầu bảo hành</h2>
<p class="bh-mo">Bảo hành xe trong 2 năm, phụ tùng trong 6 tháng kể từ ngày mua.
    Chỉ áp dụng cho sản phẩm trong đơn hàng đã hoàn thành.</p>

<c:choose>
    <c:when test="${empty options}">
        <div class="don-trong">
            <p>Bạn chưa có sản phẩm nào trong đơn hàng đã hoàn thành.</p>
            <a class="nut" href="${pageContext.request.contextPath}/orders">Xem đơn hàng của tôi</a>
        </div>
    </c:when>
    <c:otherwise>
        <div class="bh-ds">
            <c:forEach var="o" items="${options}">
                <div class="bh-the">
                    <h3 class="bh-the-ten"><c:out value="${o.productName}"/></h3>

                    <div class="bh-meta">
                        <span>Đơn hàng <strong>#<c:out value="${o.orderCode}"/></strong></span>
                        <span>Ngày mua <strong><c:out value="${o.purchasedText}"/></strong></span>
                        <span>Bảo hành đến <strong><c:out value="${o.deadlineText}"/></strong></span>
                    </div>

                    <div class="bh-chan">
                        <c:choose>
                            <c:when test="${o.replaced}">
                                <span class="tt tt-APPROVED">Đã được thay mới</span>
                            </c:when>
                            <c:when test="${o.expired}">
                                <span class="tt tt-REJECTED">Đã hết thời hạn bảo hành</span>
                            </c:when>
                            <c:when test="${o.pending}">
                                <span class="tt tt-PENDING">Đang chờ xử lý</span>
                            </c:when>
                            <c:otherwise>
                                <a class="nut nut-chinh"
                                   href="${pageContext.request.contextPath}/warranty/new?itemId=<c:out value='${o.orderItemId}'/>">Gửi yêu cầu bảo hành</a>
                            </c:otherwise>
                        </c:choose>
                    </div>
                </div>
            </c:forEach>
        </div>
    </c:otherwise>
</c:choose>

<h2 class="bh-muc">Yêu cầu đã gửi</h2>

<c:choose>
    <c:when test="${empty requests}">
        <div class="don-trong">
            <p>Bạn chưa gửi yêu cầu bảo hành nào.</p>
        </div>
    </c:when>
    <c:otherwise>
        <div class="don-ds">
            <c:forEach var="w" items="${requests}">
                <div class="don-the" style="cursor:default;">

                    <div class="don-the-dau">
                        <a class="don-ma" href="${pageContext.request.contextPath}/warranty/detail?id=<c:out value='${w.warrantyId}'/>">#<c:out value="${w.shortCode}"/></a>
                        <span class="tt tt-${w.status.name()}"><c:out value="${w.status.label}"/></span>
                    </div>

                    <div class="don-the-than" style="margin-bottom:12px;">
                        <span class="don-o">
                            <span class="don-o-ten">Sản phẩm</span>
                            <span class="don-o-gt"><c:out value="${w.orderItem.productName}"/></span>
                        </span>
                        <span class="don-o">
                            <span class="don-o-ten">Ngày gửi</span>
                            <span class="don-o-gt"><c:out value="${w.createdAtText}"/></span>
                        </span>
                    </div>

                    <div class="bh-loi"><c:out value="${w.description}"/></div>
                    <p style="margin:10px 0 0;"><a href="${pageContext.request.contextPath}/warranty/detail?id=<c:out value='${w.warrantyId}'/>">Xem chi tiết</a></p>

                    <c:if test="${not empty w.adminNote}">
                        <div class="bh-dap" style="margin-top:10px;">
                            <strong>Phản hồi của cửa hàng:</strong> <c:out value="${w.adminNote}"/>
                        </div>
                    </c:if>

                </div>
            </c:forEach>
        </div>
    </c:otherwise>
</c:choose>

</body>
</html>