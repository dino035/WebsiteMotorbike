<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Website Mua Bán Xe Máy &amp; Phụ Tùng</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <style>
        .loi   { color: #c0392b; font-size: 13px; display: block; min-height: 18px; }
        .goiy  { color: #777;    font-size: 13px; display: block; }
        .hien  { font-weight: normal; font-size: 13px; display: block; margin: 4px 0; }
        input.sai { border: 1px solid #c0392b; }
    </style>
</head>
<body>
<jsp:include page="/WEB-INF/views/common/header.jsp" />
<h1>Đăng ký tài khoản</h1>

<p style="color: red;"><c:out value="${error}"/></p>

<form id="formDangKy" action="${pageContext.request.contextPath}/register" method="post" novalidate>
    <label>Email:</label>
    <input type="text" id="email" name="email" value="<c:out value='${param.email}'/>">
    <span class="loi" id="loiEmail"></span>

    <label>Mật khẩu:</label>
    <input type="password" id="password" name="password" maxlength="72">
    <label class="hien"><input type="checkbox" id="hienMatKhau"> Hiện mật khẩu</label>
    <span class="goiy">Ít nhất 8 ký tự, có chữ hoa, chữ thường và số</span>
    <span class="loi" id="loiPassword"></span>

    <label>Số điện thoại:</label>
    <input type="text" id="phone" name="phone" value="<c:out value='${param.phone}'/>">
    <span class="goiy">10 hoặc 11 chữ số, bắt đầu bằng 0</span>
    <span class="loi" id="loiPhone"></span>

    <input type="submit" value="Đăng ký">
</form>

<script>
    var quyTac = [
        { o: 'email', nhan: 'loiEmail',
            mau: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
            trong: 'Email không được để trống',
            sai:   'Email phải có dạng ten@tenmien.com' },
        { o: 'password', nhan: 'loiPassword',
            mau: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/,
            trong: 'Mật khẩu không được để trống',
            sai:   'Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số' },
        { o: 'phone', nhan: 'loiPhone',
            mau: /^0\d{9,10}$/,
            trong: 'Số điện thoại không được để trống',
            sai:   'Số điện thoại gồm 10 hoặc 11 chữ số và bắt đầu bằng 0' }
    ];

    function kiemTra(q) {
        var o = document.getElementById(q.o);
        var nhan = document.getElementById(q.nhan);
        var giaTri = q.o === 'password' ? o.value : o.value.trim();
        var loi = '';
        if (giaTri === '') {
            loi = q.trong;
        } else if (!q.mau.test(giaTri)) {
            loi = q.sai;
        }
        nhan.textContent = loi;
        if (loi === '') {
            o.classList.remove('sai');
        } else {
            o.classList.add('sai');
        }
        var goiy = nhan.previousElementSibling;
        if (goiy && goiy.classList.contains('goiy')) {
            goiy.style.display = loi === '' ? 'block' : 'none';
        }
        return loi === '';
    }

    quyTac.forEach(function (q) {
        var o = document.getElementById(q.o);
        o.addEventListener('blur', function () { kiemTra(q); });
        o.addEventListener('input', function () {
            if (o.classList.contains('sai')) { kiemTra(q); }
        });
    });

    document.getElementById('hienMatKhau').addEventListener('change', function () {
        document.getElementById('password').type = this.checked ? 'text' : 'password';
    });

    document.getElementById('formDangKy').addEventListener('submit', function (e) {
        var oSai = null;
        quyTac.forEach(function (q) {
            if (!kiemTra(q) && oSai === null) { oSai = document.getElementById(q.o); }
        });
        if (oSai !== null) {
            e.preventDefault();
            oSai.focus();
        }
    });
</script>
</body>
</html>