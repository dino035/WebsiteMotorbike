<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Thông báo</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/account.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/ux.css">
</head>
<body class="ux">
<jsp:include page="/WEB-INF/views/common/header.jsp" />

<div class="don-dau">
    <h1>Thông báo</h1>
</div>

<c:if test="${not empty flashMessage}">
    <p class="don-bao don-bao-ok"><c:out value="${flashMessage}"/></p>
</c:if>
<c:if test="${not empty flashError}">
    <p class="don-bao don-bao-loi"><c:out value="${flashError}"/></p>
</c:if>

<c:choose>
    <c:when test="${empty notifications}">
        <div class="don-trong">
            <p>Không có thông báo mới.</p>
            <a class="nut" href="${pageContext.request.contextPath}/orders">Xem đơn hàng của tôi</a>
        </div>
    </c:when>
    <c:otherwise>

        <div class="tb-dau">
            <span class="tb-dem">
                Bạn có <strong><c:out value="${unreadCount}"/></strong> thông báo chưa đọc.
            </span>
            <c:if test="${unreadCount > 0}">
                <form method="post" action="${pageContext.request.contextPath}/notifications/read">
                    <button type="submit">Đánh dấu tất cả đã đọc</button>
                </form>
            </c:if>
        </div>

        <div class="tb-ds">
            <c:forEach var="n" items="${notifications}">
                <div class="tb-muc">

                    <div class="tb-than">
                        <div class="tb-meta">
                            <c:choose>
                                <c:when test="${n.isRead}">
                                    <span class="tt">Đã đọc</span>
                                </c:when>
                                <c:otherwise>
                                    <span class="tt tt-FAILED">Chưa đọc</span>
                                </c:otherwise>
                            </c:choose>
                            <span class="tb-loai"><c:out value="${n.type.label}"/></span>
                            <span class="tb-gio"><c:out value="${n.createdAtDisplay}"/></span>
                        </div>
                        <div class="tb-noi"><c:out value="${n.content}"/></div>
                    </div>

                    <div class="tb-tt">
                        <c:if test="${not n.isRead}">
                            <form method="post" action="${pageContext.request.contextPath}/notifications/read">
                                <input type="hidden" name="id" value="<c:out value='${n.notificationId}'/>">
                                <button type="submit">Đánh dấu đã đọc</button>
                            </form>
                        </c:if>
                    </div>

                </div>
            </c:forEach>
        </div>

    </c:otherwise>
</c:choose>

</body>
</html>