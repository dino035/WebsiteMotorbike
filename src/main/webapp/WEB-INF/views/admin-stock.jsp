<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Nhập kho phụ tùng</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
</head>
<body>
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<h1>Nhập kho phụ tùng</h1>

<c:if test="${not empty flashMessage}">
    <p class="msg-ok"><c:out value="${flashMessage}"/></p>
</c:if>
<c:if test="${not empty flashError}">
    <p class="msg-error"><c:out value="${flashError}"/></p>
</c:if>

<p class="msg-notice">Số còn bán được tính lại mỗi lần mở trang: tổng số đã nhập trừ đi số nằm trong các đơn
    chưa hủy. Hủy đơn thì hàng tự quay về kho. Xe máy không dùng bảng này vì mỗi xe chỉ có một chiếc.</p>

<c:choose>
    <c:when test="${empty parts}">
        <p>Chưa có phụ tùng nào trong hệ thống.</p>
    </c:when>
    <c:otherwise>
        <table>
            <tr>
                <th>Phụ tùng</th>
                <th>Loại</th>
                <th class="num">Giá</th>
                <th class="num">Còn bán</th>
                <th>Nhập thêm</th>
            </tr>
            <c:forEach var="p" items="${parts}">
                <tr>
                    <td>
                        <a href="${pageContext.request.contextPath}/admin/stock?id=<c:out value='${p.productId}'/>">
                            <c:out value="${p.name}"/>
                        </a>
                    </td>
                    <td><c:out value="${p.detail}"/></td>
                    <td class="num"><fmt:formatNumber value="${p.price}" type="number" groupingUsed="true"/></td>
                    <td class="num">
                        <c:choose>
                            <c:when test="${conLai[p.productId] == 0}">
                                <strong>0</strong>
                            </c:when>
                            <c:otherwise><c:out value="${conLai[p.productId]}"/></c:otherwise>
                        </c:choose>
                    </td>
                    <td>
                        <form class="inline-form" action="${pageContext.request.contextPath}/admin/stock" method="post">
                            <input type="hidden" name="productId" value="<c:out value='${p.productId}'/>">
                            <input type="number" name="quantity" min="1" max="9999" value="10" required
                                   style="width:80px;">
                            <input type="text" name="note" maxlength="200" placeholder="Ghi chú (nhà cung cấp...)"
                                   style="width:200px;">
                            <input type="submit" value="Nhập kho">
                        </form>
                    </td>
                </tr>
            </c:forEach>
        </table>
    </c:otherwise>
</c:choose>

<c:if test="${not empty dangXem}">
    <h2>Lịch sử nhập: <c:out value="${dangXem.name}"/></h2>
    <c:choose>
        <c:when test="${empty phieu}">
            <p>Phụ tùng này chưa có phiếu nhập nào.</p>
        </c:when>
        <c:otherwise>
            <table>
                <tr>
                    <th>Thời điểm</th>
                    <th class="num">Số lượng</th>
                    <th>Ghi chú</th>
                </tr>
                <c:forEach var="r" items="${phieu}">
                    <tr>
                        <td><c:out value="${r.receivedAtText}"/></td>
                        <td class="num"><c:out value="${r.quantity}"/></td>
                        <td><c:out value="${r.note}"/></td>
                    </tr>
                </c:forEach>
            </table>
        </c:otherwise>
    </c:choose>
    <p><a href="${pageContext.request.contextPath}/admin/stock">← Bỏ xem lịch sử</a></p>
</c:if>

<p><a href="${pageContext.request.contextPath}/products">← Danh sách sản phẩm</a></p>
</body>
</html>
