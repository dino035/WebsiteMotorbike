<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Gửi yêu cầu bảo hành</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<div class="don-dau">
    <h1>Gửi yêu cầu bảo hành</h1>
</div>

<c:if test="${not empty error}">
    <p class="don-bao don-bao-loi"><c:out value="${error}"/></p>
</c:if>

<div class="bh-form">

    <div class="bh-sp">
        <strong><c:out value="${item.productName}"/></strong>
        <span>Thuộc đơn hàng #<c:out value="${item.order.shortCode}"/></span>
    </div>

    <form action="${pageContext.request.contextPath}/warranty/new" method="post">
        <input type="hidden" name="itemId" value="<c:out value='${item.orderItemId}'/>">

        <label for="description">Mô tả lỗi</label>
        <textarea id="description" name="description" rows="5" required maxlength="1000"
                  placeholder="Mô tả càng rõ thì cửa hàng xử lý càng nhanh: lỗi xuất hiện khi nào, biểu hiện ra sao."><c:out value="${param.description}"/></textarea>

        <label for="evidenceUrl">Đường dẫn ảnh hoặc video minh chứng</label>
        <input type="text" id="evidenceUrl" name="evidenceUrl" maxlength="500" placeholder="https://..."
               value="<c:out value='${param.evidenceUrl}'/>">
        <p class="bh-goi">Không bắt buộc. Bạn có thể tải ảnh lên Google Drive rồi dán đường dẫn vào đây.</p>

        <input type="submit" value="Gửi yêu cầu">
    </form>

</div>

<a class="don-ve" href="${pageContext.request.contextPath}/warranty">&larr; Quay lại Bảo hành của tôi</a>

</body>
</html>