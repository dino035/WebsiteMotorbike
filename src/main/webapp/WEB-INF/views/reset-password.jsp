<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Đặt lại mật khẩu</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <style>
        .loi   { color: #c0392b; font-size: 13px; display: block; min-height: 18px; }
        .goiy  { color: #777;    font-size: 13px; display: block; }
        .hien  { font-weight: normal; font-size: 13px; display: block; margin: 4px 0; }
        input.sai { border: 1px solid #c0392b; }
    </style>
</head>
<body>
<jsp:include page="/WEB-INF/views/common/header.jsp" />
<h1>Đặt lại mật khẩu</h1>

<c:if test="${not empty error}">
    <p class="msg-error"><c:out value="${error}"/></p>
</c:if>

<c:choose>
    <c:when test="${invalid}">
        <p><a href="${pageContext.request.contextPath}/forgot-password">Yêu cầu liên kết mới</a></p>
    </c:when>
    <c:otherwise>
        <form id="formDatLai" action="${pageContext.request.contextPath}/reset-password" method="post" novalidate>
            <input type="hidden" name="token" value="<c:out value='${token}'/>">

            <label>Mật khẩu mới:</label>
            <input type="password" id="password" name="password" maxlength="72">
            <span class="goiy">Ít nhất 8 ký tự, có chữ hoa, chữ thường và số</span>
            <span class="loi" id="loiPassword"></span>

            <label>Nhập lại mật khẩu mới:</label>
            <input type="password" id="confirmPassword" name="confirmPassword" maxlength="72">
            <span class="loi" id="loiConfirm"></span>

            <label class="hien"><input type="checkbox" id="hienMatKhau"> Hiện mật khẩu</label>

            <input type="submit" value="Đặt lại mật khẩu">
        </form>

        <script>
            var MAU = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;
            var oMatKhau = document.getElementById('password');
            var oXacNhan = document.getElementById('confirmPassword');
            var loiMatKhau = document.getElementById('loiPassword');
            var loiXacNhan = document.getElementById('loiConfirm');

            function danhDau(o, nhan, loi) {
                nhan.textContent = loi;
                if (loi === '') { o.classList.remove('sai'); } else { o.classList.add('sai'); }
                var goiy = nhan.previousElementSibling;
                if (goiy && goiy.classList.contains('goiy')) {
                    goiy.style.display = loi === '' ? 'block' : 'none';
                }
                return loi === '';
            }

            function kiemMatKhau() {
                var v = oMatKhau.value;
                var loi = '';
                if (v === '') {
                    loi = 'Mật khẩu mới không được để trống';
                } else if (!MAU.test(v)) {
                    loi = 'Mật khẩu mới phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số';
                }
                return danhDau(oMatKhau, loiMatKhau, loi);
            }

            function kiemXacNhan() {
                var loi = '';
                if (oXacNhan.value === '') {
                    loi = 'Hãy nhập lại mật khẩu mới';
                } else if (oXacNhan.value !== oMatKhau.value) {
                    loi = 'Mật khẩu xác nhận không khớp';
                }
                return danhDau(oXacNhan, loiXacNhan, loi);
            }

            oMatKhau.addEventListener('blur', kiemMatKhau);
            oMatKhau.addEventListener('input', function () {
                if (oMatKhau.classList.contains('sai')) { kiemMatKhau(); }
                if (oXacNhan.value !== '') { kiemXacNhan(); }
            });
            oXacNhan.addEventListener('blur', kiemXacNhan);
            oXacNhan.addEventListener('input', function () {
                if (oXacNhan.classList.contains('sai')) { kiemXacNhan(); }
            });

            document.getElementById('hienMatKhau').addEventListener('change', function () {
                var kieu = this.checked ? 'text' : 'password';
                oMatKhau.type = kieu;
                oXacNhan.type = kieu;
            });

            document.getElementById('formDatLai').addEventListener('submit', function (e) {
                var okMatKhau = kiemMatKhau();
                var okXacNhan = kiemXacNhan();
                if (!okMatKhau || !okXacNhan) {
                    e.preventDefault();
                    (okMatKhau ? oXacNhan : oMatKhau).focus();
                }
            });
        </script>
    </c:otherwise>
</c:choose>
</body>
</html>