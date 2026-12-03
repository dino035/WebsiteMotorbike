package com.nguyen.motoparts.vehicle.controller;

import com.nguyen.motoparts.catalog.dto.ProductSummaryResponse;
import com.nguyen.motoparts.compatibility.service.CompatibilityRuleService;
import com.nguyen.motoparts.vehicle.dto.VehicleYearOption;
import com.nguyen.motoparts.vehicle.service.VehicleModelService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vehicle-models")
@RequiredArgsConstructor
public class VehicleModelController {

    private final VehicleModelService vehicleModelService;

    private final CompatibilityRuleService ruleService;


    /** API: danh sách hãng xe. */
    @GetMapping("/brands")
    public List<String> brands() {
        return vehicleModelService.getBrands();
    }

    /** API: các dòng xe của một hãng. */
    @GetMapping("/models")
    public List<String> models(@RequestParam(name = "brand", required = false) String brand){
        return vehicleModelService.getModels(brand);
    }

    /** API: các năm của một dòng xe. */
    @GetMapping("/years")
    public List<VehicleYearOption> years(@RequestParam(name = "brand", required = false) String brand, @RequestParam(name = "model", required = false) String model){
        return vehicleModelService.getYears(brand, model);
    }
    
    /** API: các phụ tùng lắp được cho một dòng xe. */
    @GetMapping("/{modelId}/compatible-parts")
    public List<ProductSummaryResponse> compatibleParts(@PathVariable String modelId) {
        return ruleService.findCompatibleParts(modelId);
    }
}
