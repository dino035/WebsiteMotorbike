<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="fn" uri="jakarta.tags.functions" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Giỏ hàng</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />
<h1>Giỏ hàng</h1>

<ol class="bc">
    <li class="is-cur"><span class="bc-cham">1</span><span class="bc-ten">Giỏ hàng</span></li>
    <li><span class="bc-cham">2</span><span class="bc-ten">Đặt hàng</span></li>
    <li><span class="bc-cham">3</span><span class="bc-ten">Thanh toán</span></li>
    <li><span class="bc-cham">4</span><span class="bc-ten">Hoàn tất</span></li>
</ol>

<c:if test="${not empty flashMessage}">
    <p class="msg-ok"><c:out value="${flashMessage}"/></p>
</c:if>
<c:if test="${not empty flashError}">
    <p class="msg-error"><c:out value="${flashError}"/></p>
</c:if>
<c:forEach var="item" items="${unavailable}">
    <div class="msg-notice">
        <form class="gh-xoa" action="${pageContext.request.contextPath}/cart/remove" method="post">
            <span><c:out value="${item.message}"/></span>
            <input type="hidden" name="cartItemId" value="<c:out value='${item.cartItemId}'/>">
            <button type="submit" class="gh-nho is-xoa">Xóa</button>
        </form>
    </div>
</c:forEach>

<c:choose>
    <c:when test="${empty lines and empty unavailable}">
        <div class="gh-trong">
            <p>Giỏ hàng của bạn đang trống, hãy thêm sản phẩm trước khi thanh toán</p>
            <a class="gh-chinh" style="max-width:260px;margin:0 auto;"
               href="${pageContext.request.contextPath}/products">Xem danh sách sản phẩm</a>
        </div>
    </c:when>

    <c:when test="${empty lines}"></c:when>

    <c:otherwise>
        <c:set var="coXe" value="false"/>
        <c:forEach var="line" items="${lines}">
            <c:if test="${line.motorbike}"><c:set var="coXe" value="true"/></c:if>
        </c:forEach>

        <div class="gh">
            <div class="gh-ds">
                <c:forEach var="line" items="${lines}">
                    <article class="gh-dong">
                        <div class="gh-tt">
                            <p class="gh-ten">
                                <a href="${pageContext.request.contextPath}/products/detail?id=<c:out value='${line.productId}'/>">
                                    <c:out value="${line.name}"/>
                                </a>
                            </p>
                            <p class="gh-loai"><c:out value="${line.productType}"/></p>
                            <p class="gh-dg">
                                Đơn giá <fmt:formatNumber value="${line.unitPrice}" type="number" groupingUsed="true"/> đ
                            </p>
                        </div>

                        <c:choose>
                            <c:when test="${line.motorbike}">
                                <%-- Xe là hàng độc nhất, số lượng luôn bằng 1 --%>
                                <span class="gh-mot">1 chiếc</span>
                            </c:when>
                            <c:otherwise>
                                <form class="gh-sl" action="${pageContext.request.contextPath}/cart/update" method="post">
                                    <input type="hidden" name="cartItemId" value="<c:out value='${line.cartItemId}'/>">
                                    <input type="number" name="quantity" min="1" max="99" value="${line.quantity}">
                                    <button type="submit" class="gh-nho">Cập nhật</button>
                                </form>
                            </c:otherwise>
                        </c:choose>

                        <span class="gh-tien">
                            <fmt:formatNumber value="${line.lineTotal}" type="number" groupingUsed="true"/> đ
                        </span>

                        <form class="gh-xoa" action="${pageContext.request.contextPath}/cart/remove" method="post"
                              onsubmit="return confirm('Xóa sản phẩm này khỏi giỏ hàng?')">
                            <input type="hidden" name="cartItemId" value="<c:out value='${line.cartItemId}'/>">
                            <button type="submit" class="gh-nho is-xoa">Xóa</button>
                        </form>
                    </article>
                </c:forEach>
            </div>

            <aside class="gh-tk">
                <h2>Tổng kết</h2>
                <div class="gh-hang">
                    <span>Số mặt hàng</span>
                    <span><c:out value="${fn:length(lines)}"/></span>
                </div>
                <div class="gh-hang is-tong">
                    <span>Tổng cộng</span>
                    <span><fmt:formatNumber value="${total}" type="number" groupingUsed="true"/> đ</span>
                </div>

                <c:choose>
                    <c:when test="${empty unavailable}">
                        <a class="gh-chinh" href="${pageContext.request.contextPath}/checkout">Tiến hành đặt hàng</a>
                    </c:when>
                    <c:otherwise>
                        <p class="gh-giu">Hãy xóa sản phẩm không còn khả dụng để đặt hàng.</p>
                    </c:otherwise>
                </c:choose>

                <c:if test="${coXe}">
                    <p class="gh-giu">Xe trong giỏ được tạm giữ cho bạn <c:out value="${holdMinutes}"/> phút.</p>
                </c:if>
                <p class="gh-giu">Phí công lắp đặt (nếu chọn) được cộng ở bước đặt hàng.</p>
            </aside>
        </div>
    </c:otherwise>
</c:choose>
</body>
</html>