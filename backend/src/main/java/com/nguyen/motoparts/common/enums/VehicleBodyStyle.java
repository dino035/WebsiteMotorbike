package com.nguyen.motoparts.common.enums;

import lombok.Getter;

/**
 * Kiểu dáng xe máy, thuộc tính của DÒNG xe chứ không phải của từng chiếc, nên nằm ở VehicleModel.
 *
 * Có enum này để khách hỏi "xe tay ga đời 2020" thì trợ lý lọc được: trước đây chữ "tay ga" chỉ rơi vào
 * keyword rồi đem dò trong name, brand, model, không chuỗi nào chứa nên luôn ra rỗng.
 */
@Getter
public enum VehicleBodyStyle {
    SCOOTER("Xe tay ga"),
    UNDERBONE("Xe số"),
    MANUAL("Xe côn tay");

    private final String label;

    VehicleBodyStyle(String label) {
        this.label = label;
    }
}
