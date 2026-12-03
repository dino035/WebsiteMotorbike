package com.nguyen.motoparts.compatibility.service;

import com.nguyen.motoparts.catalog.dto.ProductSummaryResponse;
import com.nguyen.motoparts.catalog.entity.SparePart;
import com.nguyen.motoparts.catalog.repository.SparePartRepository;
import com.nguyen.motoparts.catalog.service.StockService;
import com.nguyen.motoparts.common.exception.BadRequestException;
import com.nguyen.motoparts.common.exception.ResourceNotFoundException;
import com.nguyen.motoparts.compatibility.dto.CreateRulesRequest;
import com.nguyen.motoparts.compatibility.dto.CreateRulesResult;
import com.nguyen.motoparts.compatibility.dto.RuleRow;
import com.nguyen.motoparts.compatibility.entity.CompatibilityRule;
import com.nguyen.motoparts.compatibility.repository.CompatibilityRuleRepository;
import com.nguyen.motoparts.vehicle.entity.VehicleModel;
import com.nguyen.motoparts.vehicle.repository.VehicleModelRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CompatibilityRuleService {

    private final CompatibilityRuleRepository ruleRepository;
    private final VehicleModelRepository vehicleModelRepository;
    private final SparePartRepository sparePartRepository;
    private final StockService stockService;

    /**
     * Tạo luật tương thích cho mọi năm của một dòng xe trong khoảng đã chọn; năm đã có luật thì bỏ qua. Trả số luật đã
     * tạo và số bỏ qua.
     */
    @Transactional
    public CreateRulesResult createRules(CreateRulesRequest req, String adminAccountId) {
        if (req.yearFrom() > req.yearTo()) {
            throw new BadRequestException("Năm bắt đầu phải nhỏ hơn hoặc bằng năm kết thúc.");
        }

        SparePart part = sparePartRepository.findById(req.sparePartId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phụ tùng."));

        List<VehicleModel> models = vehicleModelRepository
                .findByBrandAndModelAndYearFromBetweenOrderByYearFrom(
                        req.brand(), req.model(), req.yearFrom(), req.yearTo());

        if (models.isEmpty()) {
            throw new BadRequestException("Không tìm thấy dòng xe này trong khoảng năm đã chọn.");
        }

        int created = 0;
        int skipped = 0;
        for (VehicleModel vm : models) {
            if (ruleRepository.existsByVehicleModel_ModelIdAndSparePart_ProductId(
                    vm.getModelId(), part.getProductId())) {
                skipped++;
                continue;
            }
            CompatibilityRule rule = new CompatibilityRule();
            rule.setVehicleModel(vm);
            rule.setSparePart(part);
            rule.setUpdatedBy(adminAccountId);
            ruleRepository.save(rule);
            created++;
        }

        return new CreateRulesResult(created, skipped);
    }

    /** Các luật tương thích của một phụ tùng. */
    @Transactional(readOnly = true)
    public List<RuleRow> listRules(String sparePartId) {
        if (!sparePartRepository.existsById(sparePartId)) {
            throw new ResourceNotFoundException("Không tìm thấy phụ tùng.");
        }
        return ruleRepository.findBySparePartWithVehicle(sparePartId)
                .stream()
                .map(RuleRow::from)
                .toList();
    }

    /** Xóa một luật tương thích. */
    @Transactional
    public void deleteRule(String ruleId) {
        CompatibilityRule rule = ruleRepository.findById(ruleId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy luật tương thích."));
        ruleRepository.delete(rule);
    }

    /** Các phụ tùng lắp được cho một dòng xe, kèm số còn bán. */
    @Transactional(readOnly = true)
    public List<ProductSummaryResponse> findCompatibleParts(String modelId) {
        if (!vehicleModelRepository.existsById(modelId)) {
            throw new ResourceNotFoundException("Không tìm thấy dòng xe.");
        }
        List<SparePart> parts = ruleRepository.findCompatibleParts(modelId);
        Map<String, Integer> stock = stockService.availableFor(parts.stream().map(SparePart::getProductId).toList());
        return parts.stream()
                .map(p -> ProductSummaryResponse.from(p, stock.get(p.getProductId())))
                .toList();
    }
}