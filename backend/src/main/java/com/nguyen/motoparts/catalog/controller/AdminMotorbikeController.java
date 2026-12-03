package com.nguyen.motoparts.catalog.controller;

import com.nguyen.motoparts.catalog.dto.ConditionAssessmentRequest;
import com.nguyen.motoparts.catalog.dto.MotorbikeAdminResponse;
import com.nguyen.motoparts.catalog.dto.MotorbikeRequest;
import com.nguyen.motoparts.catalog.dto.ProductDetailResponse;
import com.nguyen.motoparts.catalog.service.MotorbikeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/motorbikes")
@RequiredArgsConstructor
public class AdminMotorbikeController {

    private final MotorbikeService motorbikeService;

    /** API: Admin lấy dữ liệu một xe để sửa. */
    @GetMapping("/{productId}")
    public MotorbikeAdminResponse get(@PathVariable String productId) {
        return motorbikeService.getForAdmin(productId);
    }

    /** API: Admin thêm xe máy. */
    @PostMapping
    public ProductDetailResponse create(@Valid @RequestBody MotorbikeRequest req) {
        return motorbikeService.create(req);
    }

    /** API: Admin sửa xe máy. */
    @PutMapping("/{productId}")
    public ProductDetailResponse update(@PathVariable String productId,
                                        @Valid @RequestBody MotorbikeRequest req) {
        return motorbikeService.update(productId, req);
    }

    /** API: Admin xóa xe máy. */
    @DeleteMapping("/{productId}")
    public void delete(@PathVariable String productId) {
        motorbikeService.delete(productId);
    }

    /** API: Admin lưu đánh giá tình trạng xe. */
    @PutMapping("/{productId}/condition")
    public ProductDetailResponse saveAssessment(@PathVariable String productId,
                                                @Valid @RequestBody ConditionAssessmentRequest req) {
        return motorbikeService.saveAssessment(productId, req);
    }

    /** API: Admin tải lên một ảnh của xe. */
    @PostMapping(value = "/{productId}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProductDetailResponse addPhoto(@PathVariable String productId,
                                          @RequestParam("file") MultipartFile file,
                                          @RequestParam(value = "caption", required = false) String caption) {
        return motorbikeService.addPhoto(productId, file, caption);
    }

    /** API: Admin xóa một ảnh của xe. */
    @DeleteMapping("/{productId}/photos/{photoId}")
    public ProductDetailResponse deletePhoto(@PathVariable String productId,
                                             @PathVariable String photoId) {
        return motorbikeService.deletePhoto(productId, photoId);
    }
}