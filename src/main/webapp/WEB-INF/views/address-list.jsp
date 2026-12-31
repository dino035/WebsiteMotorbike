<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Sổ địa chỉ</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<div class="don-dau">
    <h1>Sổ địa chỉ</h1>
</div>

<c:if test="${not empty flashMessage}">
    <p class="don-bao don-bao-ok"><c:out value="${flashMessage}"/></p>
</c:if>
<c:if test="${not empty flashError}">
    <p class="don-bao don-bao-loi"><c:out value="${flashError}"/></p>
</c:if>
<c:if test="${not empty error}">
    <p class="don-bao don-bao-loi"><c:out value="${error}"/></p>
</c:if>

<c:choose>
    <c:when test="${empty addresses}">
        <div class="don-trong">
            <p>Bạn chưa lưu địa chỉ nào. Thêm một địa chỉ ở biểu mẫu bên dưới để lần sau đặt hàng khỏi nhập lại.</p>
        </div>
    </c:when>
    <c:otherwise>
        <div class="dc-ds">
            <c:forEach var="a" items="${addresses}">
                <div class="dc-the ${a.defaultAddress ? 'dc-the-macdinh' : ''}">

                    <div class="dc-dau">
                        <h3 class="dc-ten"><c:out value="${a.receiverName}"/></h3>
                        <c:if test="${a.defaultAddress}">
                            <span class="tt tt-COMPLETED">Mặc định</span>
                        </c:if>
                    </div>

                    <div class="dc-dong"><c:out value="${a.receiverPhone}"/></div>
                    <div class="dc-dong"><c:out value="${a.addressLine}"/></div>

                    <div class="dc-tt">
                        <a href="${pageContext.request.contextPath}/addresses?edit=<c:out value='${a.addressId}'/>">Sửa</a>
                        <c:if test="${not a.defaultAddress}">
                            <form action="${pageContext.request.contextPath}/addresses/action" method="post">
                                <input type="hidden" name="id" value="<c:out value='${a.addressId}'/>">
                                <input type="hidden" name="action" value="DEFAULT">
                                <input type="submit" value="Đặt mặc định">
                            </form>
                        </c:if>
                        <form action="${pageContext.request.contextPath}/addresses/action" method="post">
                            <input type="hidden" name="id" value="<c:out value='${a.addressId}'/>">
                            <input type="hidden" name="action" value="DELETE">
                            <input type="submit" class="btn-danger" value="Xóa" onclick="return confirm('Xóa địa chỉ này?')">
                        </form>
                    </div>

                </div>
            </c:forEach>
        </div>
    </c:otherwise>
</c:choose>

<%-- Khi có lỗi: giữ lại dữ liệu vừa nhập (param); mở để sửa: lấy từ địa chỉ đang sửa; còn lại: biểu mẫu trống --%>
<c:set var="submitted" value="${not empty param.receiverName or not empty param.receiverPhone or not empty param.addressLine}"/>

<h2 class="bh-muc"><c:choose><c:when test="${not empty editing}">Sửa địa chỉ</c:when><c:otherwise>Thêm địa chỉ mới</c:otherwise></c:choose></h2>
<p class="bh-mo">Mỗi tài khoản lưu tối đa ${maxAddresses} địa chỉ.</p>

<div class="bh-form">
    <form action="${pageContext.request.contextPath}/addresses/save" method="post">
        <c:if test="${not empty editing}">
            <input type="hidden" name="addressId" value="<c:out value='${editing.addressId}'/>">
        </c:if>

        <label for="receiverName">Họ tên người nhận</label>
        <input type="text" id="receiverName" name="receiverName" required maxlength="100"
               value="<c:out value='${submitted ? param.receiverName : editing.receiverName}'/>">

        <label for="receiverPhone">Số điện thoại</label>
        <input type="text" id="receiverPhone" name="receiverPhone" required
               value="<c:out value='${submitted ? param.receiverPhone : editing.receiverPhone}'/>">

        <label for="addressLine">Địa chỉ</label>
        <textarea id="addressLine" name="addressLine" rows="3" required maxlength="500"><c:out value="${submitted ? param.addressLine : editing.addressLine}"/></textarea>

        <div class="o-danh-dau">
            <input type="checkbox" name="makeDefault" id="makeDefault"
            ${submitted ? (not empty param.makeDefault ? 'checked' : '') : (editing.defaultAddress ? 'checked' : '')}>
            <label for="makeDefault">Đặt làm địa chỉ mặc định</label>
        </div>

        <div class="hang-nut">
            <input type="submit" value="${not empty editing ? 'Lưu thay đổi' : 'Thêm địa chỉ'}">
            <c:if test="${not empty editing}">
                <a href="${pageContext.request.contextPath}/addresses">Hủy sửa</a>
            </c:if>
        </div>
    </form>
</div>

</body>
</html>