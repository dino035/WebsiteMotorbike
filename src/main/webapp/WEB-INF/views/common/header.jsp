<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ taglib prefix="fmt" uri="jakarta.tags.fmt" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<fmt:setLocale value="vi_VN" scope="request"/>
<c:set var="ctx" value="${pageContext.request.contextPath}"/>
<c:set var="nguoiDung" value="${sessionScope.currentUser}"/>
<c:set var="laAdmin" value="${nguoiDung.userRole == 'ADMIN'}"/>

<nav>
    <a class="brand" href="${ctx}/products">MOTORBIKE<span>.</span>SHOP</a>
    <a href="${ctx}/products">Sản phẩm</a>

    <c:if test="${not laAdmin}">
        <a href="${ctx}/compare">So sánh xe</a>
    </c:if>

    <c:if test="${not empty nguoiDung and not laAdmin}">
        <a href="${ctx}/cart">Giỏ hàng</a>
    </c:if>

    <span class="tk-day"></span>

    <c:choose>
        <c:when test="${empty nguoiDung}">
            <a href="${ctx}/login">Đăng nhập</a>
            <a href="${ctx}/register">Đăng ký</a>
        </c:when>
        <c:otherwise>
            <div class="tk">
                <button type="button" class="tk-nut" aria-haspopup="menu" aria-expanded="false"
                        aria-label="Mở menu tài khoản">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="8" r="4"/>
                        <path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>
                    </svg>
                </button>

                <div class="tk-bang" role="menu" aria-label="Menu tài khoản">
                    <div class="tk-dau" style="--i:0">
                        <b><c:out value="${laAdmin ? 'Quản trị viên' : 'Tài khoản của tôi'}"/></b>
                        <span><c:out value="${nguoiDung.email}"/></span>
                    </div>

                    <c:choose>
                        <c:when test="${laAdmin}">
                            <a href="${ctx}/products/add" role="menuitem" tabindex="-1" style="--i:1">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 3v12M3 9h12"/></svg>
                                <span>Thêm sản phẩm</span>
                            </a>
                            <a href="${ctx}/admin/stock" role="menuitem" tabindex="-1" style="--i:2">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 6.5 9 3l6 3.5v5L9 15l-6-3.5z"/><path d="M3 6.5 9 10l6-3.5M9 10v5"/></svg>
                                <span>Nhập kho</span>
                            </a>
                            <a href="${ctx}/admin/orders" role="menuitem" tabindex="-1" style="--i:3">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 5h12v10H3z"/><path d="M3 8h12"/></svg>
                                <span>Quản lý đơn hàng</span>
                            </a>
                            <a href="${ctx}/admin/installations" role="menuitem" tabindex="-1" style="--i:4">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="2.4"/><path d="M9 2v2M9 14v2M2 9h2M14 9h2"/></svg>
                                <span>Quản lý lắp đặt</span>
                            </a>
                            <a href="${ctx}/admin/warranty" role="menuitem" tabindex="-1" style="--i:5">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 2l6 2.5v4C15 12 12.6 15 9 16c-3.6-1-6-4-6-7.5v-4z"/></svg>
                                <span>Quản lý bảo hành</span>
                            </a>
                            <a href="${ctx}/admin/accounts" role="menuitem" tabindex="-1" style="--i:6">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="6.2" r="3.2"/><path d="M3 16c.6-3.2 3-5 6-5s5.4 1.8 6 5"/></svg>
                                <span>Quản lý tài khoản</span>
                            </a>
                            <a href="${ctx}/admin/reports" role="menuitem" tabindex="-1" style="--i:7">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 15V8M8 15V3M13 15v-5"/></svg>
                                <span>Báo cáo</span>
                            </a>
                            <div class="tk-ngan" role="separator" style="--i:8"></div>
                            <a href="${ctx}/notifications" role="menuitem" tabindex="-1" style="--i:9">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 7.5a4.5 4.5 0 0 1 9 0c0 3 1 4.5 1 4.5h-11s1-1.5 1-4.5z"/><path d="M7.5 14.5a1.6 1.6 0 0 0 3 0"/></svg>
                                <span>Thông báo</span>
                            </a>
                            <a class="tk-thoat" href="${ctx}/logout" role="menuitem" tabindex="-1" style="--i:10">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M7 3H4.5A1.5 1.5 0 0 0 3 4.5v9A1.5 1.5 0 0 0 4.5 15H7"/><path d="M11.5 12.5 15 9l-3.5-3.5M15 9H7.5"/></svg>
                                <span>Đăng xuất</span>
                            </a>
                        </c:when>

                        <c:otherwise>
                            <a href="${ctx}/vehicles" role="menuitem" tabindex="-1" style="--i:1">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="4.5" cy="12.5" r="2.5"/><circle cx="13.5" cy="12.5" r="2.5"/><path d="M4.5 12.5h3l2.5-5h3"/></svg>
                                <span>Xe của tôi</span>
                            </a>
                            <a href="${ctx}/orders" role="menuitem" tabindex="-1" style="--i:2">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 5h12v10H3z"/><path d="M3 8h12"/></svg>
                                <span>Đơn hàng</span>
                            </a>
                            <a href="${ctx}/warranty" role="menuitem" tabindex="-1" style="--i:3">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 2l6 2.5v4C15 12 12.6 15 9 16c-3.6-1-6-4-6-7.5v-4z"/></svg>
                                <span>Bảo hành</span>
                            </a>
                            <a href="${ctx}/addresses" role="menuitem" tabindex="-1" style="--i:4">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 16s5-4.2 5-8A5 5 0 0 0 4 8c0 3.8 5 8 5 8z"/><circle cx="9" cy="8" r="1.8"/></svg>
                                <span>Địa chỉ</span>
                            </a>
                            <a href="${ctx}/notifications" role="menuitem" tabindex="-1" style="--i:5">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 7.5a4.5 4.5 0 0 1 9 0c0 3 1 4.5 1 4.5h-11s1-1.5 1-4.5z"/><path d="M7.5 14.5a1.6 1.6 0 0 0 3 0"/></svg>
                                <span>Thông báo</span>
                            </a>
                            <div class="tk-ngan" role="separator" style="--i:6"></div>
                            <a class="tk-thoat" href="${ctx}/logout" role="menuitem" tabindex="-1" style="--i:7">
                                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M7 3H4.5A1.5 1.5 0 0 0 3 4.5v9A1.5 1.5 0 0 0 4.5 15H7"/><path d="M11.5 12.5 15 9l-3.5-3.5M15 9H7.5"/></svg>
                                <span>Đăng xuất</span>
                            </a>
                        </c:otherwise>
                    </c:choose>
                </div>
            </div>
        </c:otherwise>
    </c:choose>
</nav>

<script>
    (function () {
        var khung = document.querySelector('.tk');
        if (!khung) return;

        var nut = khung.querySelector('.tk-nut');
        var muc = [].slice.call(khung.querySelectorAll('.tk-bang a'));

        function dangMo() { return khung.classList.contains('is-open'); }

        function mo(viTri) {
            khung.classList.add('is-open');
            nut.setAttribute('aria-expanded', 'true');
            muc.forEach(function (a) { a.tabIndex = 0; });
            if (viTri != null) muc[(viTri + muc.length) % muc.length].focus({ preventScroll: true });
        }

        function dong(veNut) {
            if (!dangMo()) return;
            khung.classList.remove('is-open');
            nut.setAttribute('aria-expanded', 'false');
            muc.forEach(function (a) { a.tabIndex = -1; });
            if (veNut) nut.focus({ preventScroll: true });
        }

        nut.addEventListener('click', function () { if (dangMo()) dong(); else mo(); });

        nut.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                mo(e.key === 'ArrowDown' ? 0 : -1);
            } else if (e.key === 'Escape') {
                dong();
            }
        });

        khung.querySelector('.tk-bang').addEventListener('keydown', function (e) {
            var i = muc.indexOf(document.activeElement);
            if (e.key === 'ArrowDown') { e.preventDefault(); muc[(i + 1) % muc.length].focus(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); muc[(i - 1 + muc.length) % muc.length].focus(); }
            else if (e.key === 'Home') { e.preventDefault(); muc[0].focus(); }
            else if (e.key === 'End') { e.preventDefault(); muc[muc.length - 1].focus(); }
            else if (e.key === 'Escape') { e.preventDefault(); dong(true); }
            else if (e.key === 'Tab') { dong(); }
        });

        document.addEventListener('pointerdown', function (e) {
            if (dangMo() && !khung.contains(e.target)) dong();
        }, true);
    })();
</script>