<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Đặt hàng</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />
<h1>Đặt hàng</h1>

<ol class="bc">
    <li class="is-done"><span class="bc-cham">1</span><span class="bc-ten">Giỏ hàng</span></li>
    <li class="is-cur"><span class="bc-cham">2</span><span class="bc-ten">Đặt hàng</span></li>
    <li><span class="bc-cham">3</span><span class="bc-ten">Thanh toán</span></li>
    <li><span class="bc-cham">4</span><span class="bc-ten">Hoàn tất</span></li>
</ol>

<c:if test="${not empty error}">
    <p class="msg-error"><c:out value="${error}"/></p>
</c:if>
<c:forEach var="item" items="${unavailable}">
    <p class="msg-notice"><c:out value="${item.message}"/></p>
</c:forEach>

<form class="dh-form" action="${pageContext.request.contextPath}/checkout" method="post">
    <div class="gh">
        <div>
            <h2 class="dh-muc">Thông tin nhận hàng</h2>

            <c:if test="${not empty addresses}">
                <label class="dh-o">
                    <span>Chọn địa chỉ đã lưu</span>
                    <select id="savedAddress" onchange="fillAddress(this)">
                        <option value="">-- Nhập địa chỉ khác --</option>
                        <c:forEach var="a" items="${addresses}">
                            <option value="<c:out value='${a.addressId}'/>"
                                    data-name="<c:out value='${a.receiverName}'/>"
                                    data-phone="<c:out value='${a.receiverPhone}'/>"
                                    data-line="<c:out value='${a.addressLine}'/>">
                                <c:out value="${a.receiverName}"/> - <c:out value="${a.addressLine}"/><c:if test="${a.defaultAddress}"> (mặc định)</c:if>
                            </option>
                        </c:forEach>
                    </select>
                </label>
            </c:if>

            <label class="dh-o">
                <span>Họ tên người nhận</span>
                <input type="text" name="receiverName" required maxlength="100"
                       value="<c:out value='${empty param.receiverName ? (not empty defaultAddress ? defaultAddress.receiverName : "") : param.receiverName}'/>">
            </label>

            <label class="dh-o">
                <span>Số điện thoại</span>
                <input type="text" name="receiverPhone" required
                       value="<c:out value='${empty param.receiverPhone ? (not empty defaultAddress ? defaultAddress.receiverPhone : defaultPhone) : param.receiverPhone}'/>">
            </label>

            <h2 class="dh-muc">Hình thức nhận hàng</h2>
            <div class="dh-nhom">
                <c:forEach var="m" items="${deliveryMethods}">
                    <%-- Lắp đặt tại cửa hàng chỉ hiện khi đơn có ít nhất một phụ tùng --%>
                    <c:if test="${m.name() != 'INSTALL' or hasSparePart}">
                        <label class="dh-the">
                            <input type="radio" name="deliveryMethod" value="${m}"
                                ${(empty param.deliveryMethod ? 'DELIVERY' : param.deliveryMethod) == m.name() ? 'checked' : ''}>
                            <span class="dh-cham" aria-hidden="true"></span>
                            <span class="dh-ten"><c:out value="${m.label}"/></span>
                        </label>
                    </c:if>
                </c:forEach>
            </div>

            <label class="dh-o">
                <span>Địa chỉ giao hàng (bắt buộc khi chọn giao tận nơi)</span>
                <textarea name="shippingAddress" rows="3" maxlength="500"><c:out value="${empty param.shippingAddress ? (not empty defaultAddress ? defaultAddress.addressLine : '') : param.shippingAddress}"/></textarea>
            </label>

            <label class="dh-tich">
                <input type="checkbox" name="saveAddress" ${not empty param.saveAddress ? 'checked' : ''}>
                <span>Lưu địa chỉ này vào sổ địa chỉ (khi giao hàng tận nơi)</span>
            </label>

            <c:if test="${hasSparePart}">
                <label class="dh-o" data-lapdat>
                    <span>Ngày hẹn lắp đặt (bắt buộc khi chọn lắp đặt tại cửa hàng)</span>
                    <input type="date" name="installDate" min="${minInstallDate}" max="${maxInstallDate}"
                           value="<c:out value='${param.installDate}'/>">
                </label>
                <p class="dh-phi" data-lapdat>
                    Lắp đặt tại cửa hàng có thêm phí công
                    <fmt:formatNumber value="${laborFee}" type="number" groupingUsed="true"/> đ (cộng vào tổng đơn),
                    tối đa ${maxPerDay} lượt mỗi ngày.
                </p>
            </c:if>

            <h2 class="dh-muc">Phương thức thanh toán</h2>
            <div class="dh-nhom">
                <c:forEach var="pm" items="${paymentMethods}">
                    <label class="dh-the">
                        <input type="radio" name="paymentMethod" value="${pm}"
                            ${(pm.name() == 'VNPAY' and not vnpayEnabled) ? 'disabled' : ''}
                            ${(empty param.paymentMethod ? 'COD' : param.paymentMethod) == pm.name() ? 'checked' : ''}>
                        <span class="dh-cham" aria-hidden="true"></span>
                        <span class="dh-ten">
                            <c:out value="${pm.label}"/>
                            <c:if test="${pm.name() == 'VNPAY' and not vnpayEnabled}">
                                <span class="dh-phu">Chưa cấu hình trên máy chủ</span>
                            </c:if>
                        </span>
                    </label>
                </c:forEach>
            </div>

            <a class="dh-quay" href="${pageContext.request.contextPath}/cart">← Quay lại giỏ hàng</a>
        </div>

        <aside class="gh-tk">
            <h2>Đơn hàng của bạn</h2>

            <c:forEach var="line" items="${lines}">
                <div class="gh-hang">
                    <span><c:out value="${line.name}"/> × <c:out value="${line.quantity}"/></span>
                    <span><fmt:formatNumber value="${line.lineTotal}" type="number" groupingUsed="true"/></span>
                </div>
            </c:forEach>

            <c:if test="${hasSparePart}">
                <div class="gh-hang" data-lapdat>
                    <span>Phí công lắp đặt</span>
                    <span><fmt:formatNumber value="${laborFee}" type="number" groupingUsed="true"/></span>
                </div>
            </c:if>

            <div class="gh-hang is-tong">
                <span>Tổng cộng</span>
                <span>
                    <span data-khong-lapdat><fmt:formatNumber value="${total}" type="number" groupingUsed="true"/></span>
                    <c:if test="${hasSparePart}">
                        <span data-lapdat hidden><fmt:formatNumber value="${total + laborFee}" type="number" groupingUsed="true"/></span>
                    </c:if>
                    đ
                </span>
            </div>

            <label class="dh-tich">
                <input type="checkbox" name="acceptPolicy" ${not empty param.acceptPolicy ? 'checked' : ''}>
                <span>Tôi đã đọc và đồng ý với chính sách miễn đổi trả (cửa hàng chỉ kinh doanh xe đã qua
                      sử dụng; chỉ bảo hành khi lỗi do nhà sản xuất).</span>
            </label>

            <button type="submit" class="gh-chinh">Đặt hàng</button>
        </aside>
    </div>
</form>

<script>
    // Chọn địa chỉ đã lưu thì điền sẵn họ tên, số điện thoại và địa chỉ (người dùng vẫn sửa được)
    function fillAddress(select) {
        var option = select.options[select.selectedIndex];
        if (!option.value) {
            return;
        }
        document.getElementsByName('receiverName')[0].value = option.getAttribute('data-name');
        document.getElementsByName('receiverPhone')[0].value = option.getAttribute('data-phone');
        document.getElementsByName('shippingAddress')[0].value = option.getAttribute('data-line');
    }

    // Ngày hẹn, phí công và tổng gồm phí chỉ áp dụng khi chọn lắp đặt tại cửa hàng.
    // Ô ngày hẹn bị tắt khi ẩn để giá trị cũ không chặn hay đi theo đơn giao hàng.
    function capNhatLapDat() {
        var chon = document.querySelector('input[name="deliveryMethod"]:checked');
        var lapDat = chon !== null && chon.value === 'INSTALL';
        document.querySelectorAll('[data-lapdat]').forEach(function (el) { el.hidden = !lapDat; });
        document.querySelectorAll('[data-khong-lapdat]').forEach(function (el) {
            el.hidden = lapDat && document.querySelector('[data-lapdat]') !== null;
        });
        var ngayHen = document.querySelector('input[name="installDate"]');
        if (ngayHen) {
            ngayHen.disabled = !lapDat;
        }
    }
    document.querySelectorAll('input[name="deliveryMethod"]').forEach(function (radio) {
        radio.addEventListener('change', capNhatLapDat);
    });
    capNhatLapDat();
</script>
</body>
</html>