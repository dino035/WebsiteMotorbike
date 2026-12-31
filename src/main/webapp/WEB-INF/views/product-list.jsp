<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib uri="jakarta.tags.core" prefix="c" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Danh sách sản phẩm</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />
<h1>Danh sách sản phẩm</h1>

<c:if test="${not empty flashMessage}">
    <p class="msg-ok" style="color: #15803d;"><c:out value="${flashMessage}"/></p>
</c:if>
<c:if test="${not empty flashError}">
    <p class="msg-error" style="color: #dc2626;"><c:out value="${flashError}"/></p>
</c:if>
<c:if test="${not empty error}">
    <p class="msg-error" style="color: #dc2626;"><c:out value="${error}"/></p>
</c:if>

<form class="sp-loc" action="${pageContext.request.contextPath}/products" method="get">
    <label class="sp-f is-tim">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>
        <input type="text" name="keyword" placeholder="Tìm theo tên sản phẩm"
               value="<c:out value='${param.keyword}'/>">
    </label>

    <label class="sp-f">
        <select name="type">
            <option value="">Tất cả loại</option>
            <option value="Motorbike" ${param.type == 'Motorbike' ? 'selected' : ''}>Xe máy</option>
            <option value="SparePart" ${param.type == 'SparePart' ? 'selected' : ''}>Phụ tùng</option>
        </select>
    </label>

    <label class="sp-f">
        <select name="status">
            <option value="">Tất cả tình trạng</option>
            <option value="AVAILABLE" ${param.status == 'AVAILABLE' ? 'selected' : ''}>Có sẵn</option>
            <option value="SOLD" ${param.status == 'SOLD' ? 'selected' : ''}>Hết hàng</option>
        </select>
    </label>

    <label class="sp-f is-gia">
        <input type="number" name="minPrice" min="0" placeholder="Giá từ"
               value="<c:out value='${param.minPrice}'/>">
    </label>
    <label class="sp-f is-gia">
        <input type="number" name="maxPrice" min="0" placeholder="Giá đến"
               value="<c:out value='${param.maxPrice}'/>">
    </label>

    <button type="submit" class="sp-nut">Tìm kiếm</button>
    <a class="sp-xoaloc" href="${pageContext.request.contextPath}/products">Xóa bộ lọc</a>
</form>

<c:set var="isAdmin" value="${sessionScope.currentUser.userRole == 'ADMIN'}"/>

<c:choose>
    <%-- Quản trị viên dùng bảng: thao tác hàng loạt nhanh hơn lưới thẻ --%>
    <c:when test="${isAdmin}">
        <table>
            <tr>
                <th>Tên</th><th>Giá</th><th>Loại</th><th>Tình trạng</th><th class="num">Còn bán</th>
                <th>Chi tiết</th><th>Xóa</th><th>Chỉnh sửa</th>
            </tr>
            <c:forEach var="product" items="${products}">
                <tr>
                    <td>
                        <a href="${pageContext.request.contextPath}/products/detail?id=${product.productId}">
                            <c:out value="${product.name}"/>
                        </a>
                    </td>
                    <td><fmt:formatNumber value="${product.price}" type="number" groupingUsed="true"/></td>
                    <td><c:out value="${product.productType}"/></td>
                    <td><c:out value="${product.status.label}"/></td>
                    <td class="num">
                        <c:choose>
                            <c:when test="${product.typeCode == 'SparePart'}">
                                <c:out value="${conLai[product.productId]}"/>
                            </c:when>
                            <c:otherwise>-</c:otherwise>
                        </c:choose>
                    </td>
                    <td><c:out value="${product.detail}"/></td>
                    <td>
                        <form method="post" action="${pageContext.request.contextPath}/products/delete"
                              onsubmit="return confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')">
                            <input type="hidden" name="id" value="<c:out value='${product.productId}'/>">
                            <button type="submit" class="btn-danger">Xóa</button>
                        </form>
                    </td>
                    <td>
                        <a href="${pageContext.request.contextPath}/products/edit?id=${product.productId}">Chỉnh sửa</a>
                    </td>
                </tr>
            </c:forEach>
        </table>
    </c:when>

    <%-- Khách xem lưới thẻ có ảnh --%>
    <c:otherwise>
        <div class="sp-luoi">
            <c:forEach var="product" items="${products}">
                <%-- Phụ tùng còn hàng khi cờ AVAILABLE VÀ tồn kho lớn hơn 0; xe máy chỉ xét cờ --%>
                <c:set var="conHang" value="${product.status == 'AVAILABLE'
                        and (product.typeCode != 'SparePart' or conLai[product.productId] > 0)}"/>
                <c:set var="anh" value="${anhBia[product.productId]}"/>
                <article class="sp-the">
                    <div class="sp-anh">
                        <c:choose>
                            <c:when test="${not empty anh}">
                                <img src="<c:out value='${anh}'/>" alt="<c:out value='${product.name}'/>" loading="lazy">
                            </c:when>
                            <c:otherwise>
                                <span class="sp-chuacoanh">Chưa có ảnh</span>
                            </c:otherwise>
                        </c:choose>
                        <span class="sp-nhan ${conHang ? 'is-con' : 'is-het'}">
                            <c:choose>
                                <%-- Cờ vẫn bật nhưng kho rỗng: nói rõ là tạm hết chứ không phải đã bán --%>
                                <c:when test="${not conHang and product.status == 'AVAILABLE'}">Tạm hết hàng</c:when>
                                <c:otherwise><c:out value="${product.status.label}"/></c:otherwise>
                            </c:choose>
                        </span>
                    </div>

                    <div class="sp-than">
                        <p class="sp-ten">
                            <a href="${pageContext.request.contextPath}/products/detail?id=${product.productId}">
                                <c:out value="${product.name}"/>
                            </a>
                        </p>
                        <p class="sp-loai"><c:out value="${product.detail}"/></p>
                        <p class="sp-gia">
                            <fmt:formatNumber value="${product.price}" type="number" groupingUsed="true"/> đ
                        </p>

                        <div class="sp-hang">
                            <a class="sp-xem"
                               href="${pageContext.request.contextPath}/products/detail?id=${product.productId}">
                                Xem chi tiết
                            </a>
                            <c:choose>
                                <c:when test="${conHang}">
                                    <form method="post" action="${pageContext.request.contextPath}/cart/add">
                                        <input type="hidden" name="productId"
                                               value="<c:out value='${product.productId}'/>">
                                        <input type="hidden" name="quantity" value="1">
                                        <button type="submit" class="sp-them">
                                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>
                                            Thêm
                                        </button>
                                    </form>
                                </c:when>
                                <c:otherwise>
                                    <button type="button" class="sp-them" disabled>Hết hàng</button>
                                </c:otherwise>
                            </c:choose>
                        </div>
                    </div>
                </article>
            </c:forEach>
        </div>
    </c:otherwise>
</c:choose>

<c:if test="${empty products}">
    <p class="sp-khongco">Không tìm thấy sản phẩm phù hợp.</p>
</c:if>
</body>
</html>