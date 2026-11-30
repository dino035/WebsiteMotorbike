package com.nguyen.motoparts.catalog.dto;

import com.nguyen.motoparts.catalog.entity.Motorbike;

/**
 * Chi tiết xe cho trang quản trị: y hệt ProductDetailResponse nhưng kèm số khung
 * và số máy.
 *
 * Hai số này cố ý KHÔNG nằm trong ProductDetailResponse, vì endpoint /products/{id}
 * là endpoint công khai mà khách cũng gọi được, còn số khung số máy là danh tính
 * chiếc xe. Chỉ endpoint dưới /api/admin mới trả về chúng.
 */
public record MotorbikeAdminResponse(
        ProductDetailResponse product,
        String chassisNumber,
        String engineNumber) {

    public static MotorbikeAdminResponse from(Motorbike m) {
        return new MotorbikeAdminResponse(
                ProductDetailResponse.from(m),
                m.getChassisNumber(),
                m.getEngineNumber());
    }
}