<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Chi tiết yêu cầu bảo hành</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<div class="don-dau">
    <h1>Yêu cầu bảo hành #<c:out value="${w.shortCode}"/></h1>
    <span class="tt tt-${w.status.name()}"><c:out value="${w.status.label}"/></span>
</div>

<div class="bh-form">
    <div class="don-the-than" style="margin-bottom:12px;">
        <span class="don-o">
            <span class="don-o-ten">Sản phẩm</span>
            <span class="don-o-gt"><c:out value="${w.orderItem.productName}"/></span>
        </span>
        <span class="don-o">
            <span class="don-o-ten">Đơn hàng</span>
            <span class="don-o-gt">#<c:out value="${w.orderItem.order.shortCode}"/></span>
        </span>
        <span class="don-o">
            <span class="don-o-ten">Ngày gửi</span>
            <span class="don-o-gt"><c:out value="${w.createdAtText}"/></span>
        </span>
        <c:if test="${not empty w.resolvedAtText}">
            <span class="don-o">
                <span class="don-o-ten">Ngày xử lý</span>
                <span class="don-o-gt"><c:out value="${w.resolvedAtText}"/></span>
            </span>
        </c:if>
    </div>

    <h2>Mô tả lỗi</h2>
    <div class="bh-loi"><c:out value="${w.description}"/></div>

    <c:if test="${not empty w.evidenceUrl}">
        <h2>Ảnh hoặc video minh chứng</h2>
        <p style="overflow-wrap:anywhere;"><a href="<c:out value='${w.evidenceUrl}'/>" target="_blank"
              rel="noopener noreferrer"><c:out value="${w.evidenceUrl}"/></a></p>
    </c:if>

    <h2>Phản hồi của cửa hàng</h2>
    <c:choose>
        <c:when test="${not empty w.adminNote}">
            <div class="bh-dap"><c:out value="${w.adminNote}"/></div>
        </c:when>
        <c:when test="${w.status.name() == 'PENDING'}"><p>Yêu cầu đang chờ cửa hàng xử lý.</p></c:when>
        <c:otherwise><p>Cửa hàng không để lại ghi chú.</p></c:otherwise>
    </c:choose>
</div>

<a class="don-ve" href="${pageContext.request.contextPath}/warranty">&larr; Quay lại Bảo hành của tôi</a>

</body>
</html>
