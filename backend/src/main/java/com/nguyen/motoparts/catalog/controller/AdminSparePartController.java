package com.nguyen.motoparts.catalog.controller;

import com.nguyen.motoparts.catalog.dto.ProductDetailResponse;
import com.nguyen.motoparts.catalog.dto.SparePartRequest;
import com.nguyen.motoparts.catalog.dto.StockReceiptRequest;
import com.nguyen.motoparts.catalog.dto.StockSummaryResponse;
import com.nguyen.motoparts.catalog.service.SparePartService;
import com.nguyen.motoparts.catalog.service.StockService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/spare-parts")
@RequiredArgsConstructor
public class AdminSparePartController {

    private final SparePartService sparePartService;
    private final StockService stockService;

    /** Tồn hiện tại và lịch sử nhập kho của một phụ tùng. */
    @GetMapping("/{productId}/stock")
    public StockSummaryResponse stock(@PathVariable String productId) {
        return stockService.summary(productId);
    }

    /** Nhập thêm hàng: ghi một phiếu nhập, trả lại tồn mới. */
    @PostMapping("/{productId}/stock-receipts")
    public StockSummaryResponse receive(@PathVariable String productId,
                                        @Valid @RequestBody StockReceiptRequest req) {
        return stockService.receive(productId, req.quantity(), req.note());
    }

    @PostMapping
    public ProductDetailResponse create(@Valid @RequestBody SparePartRequest req) {
        return sparePartService.create(req);
    }

    @PutMapping("/{productId}")
    public ProductDetailResponse update(@PathVariable String productId,
                                        @Valid @RequestBody SparePartRequest req) {
        return sparePartService.update(productId, req);
    }

    @DeleteMapping("/{productId}")
    public void delete(@PathVariable String productId) {
        sparePartService.delete(productId);
    }

    @PostMapping(value = "/{productId}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProductDetailResponse addPhoto(@PathVariable String productId,
                                          @RequestParam("file") MultipartFile file,
                                          @RequestParam(value = "caption", required = false) String caption) {
        return sparePartService.addPhoto(productId, file, caption);
    }

    @DeleteMapping("/{productId}/photos/{photoId}")
    public ProductDetailResponse deletePhoto(@PathVariable String productId,
                                             @PathVariable String photoId) {
        return sparePartService.deletePhoto(productId, photoId);
    }
}