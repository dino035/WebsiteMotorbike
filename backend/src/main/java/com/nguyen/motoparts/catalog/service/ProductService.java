package com.nguyen.motoparts.catalog.service;

import com.nguyen.motoparts.catalog.dto.ProductDetailResponse;
import com.nguyen.motoparts.catalog.dto.ProductSummaryResponse;
import com.nguyen.motoparts.catalog.entity.Product;
import com.nguyen.motoparts.catalog.entity.SparePart;
import com.nguyen.motoparts.catalog.repository.ProductRepository;
import com.nguyen.motoparts.catalog.repository.ProductSpecifications;
import com.nguyen.motoparts.common.dto.PageResponse;
import com.nguyen.motoparts.common.enums.ProductStatus;
import com.nguyen.motoparts.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;
import com.nguyen.motoparts.common.exception.BadRequestException;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final StockService stockService;

    /**
     * Tìm sản phẩm theo từ khóa, loại, trạng thái, khoảng giá, sắp theo tên và phân trang. Số còn bán của các phụ tùng
     * trong trang được hỏi một lần cho cả trang.
     */
    public PageResponse<ProductSummaryResponse> search(String keyword, String type, ProductStatus status,
                                                       BigDecimal minPrice, BigDecimal maxPrice,
                                                       int page, int size) {

        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new BadRequestException("Khoảng giá không hợp lệ: giá từ đang lớn hơn giá đến.");
        }

        Specification<Product> spec = Specification.allOf(
                ProductSpecifications.nameContains(keyword),
                ProductSpecifications.ofType(type),
                ProductSpecifications.hasStatus(status),
                ProductSpecifications.priceAtLeast(minPrice),
                ProductSpecifications.priceAtMost(maxPrice)
        );

        Pageable pageable = PageRequest.of(page, size, Sort.by("name"));

        Page<Product> found = productRepository.findAll(spec, pageable);
        Map<String, Integer> stock = stockService.availableFor(found.getContent().stream()
                .filter(p -> p instanceof SparePart).map(Product::getProductId).toList());
        Page<ProductSummaryResponse> result = found.map(p -> ProductSummaryResponse.from(p, stock.get(p.getProductId())));
        return PageResponse.from(result);
    }

    /** Chi tiết một sản phẩm, kèm số còn bán nếu là phụ tùng. */
    public ProductDetailResponse getDetail(String id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm: " + id));
        int stock = product instanceof SparePart ? stockService.available(product.getProductId()) : 0;
        return ProductDetailResponse.from(product, stock);
    }
}
