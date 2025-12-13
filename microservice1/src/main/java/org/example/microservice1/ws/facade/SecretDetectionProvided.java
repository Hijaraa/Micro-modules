package org.example.microservice1.ws.facade;

import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.Severity;
import org.example.microservice1.service.facade.SecretDetectionService;
import org.example.microservice1.ws.converter.SecretDetectionConverter;
import org.example.microservice1.ws.dto.SecretDetectionDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin("*")
@RequestMapping("api/v1/secretDetection")
public class SecretDetectionProvided {
    @Autowired private SecretDetectionService service;
    @Autowired private SecretDetectionConverter converter;

    @Transactional
    @DeleteMapping("id/{id}")
    public int deleteById(@PathVariable long id){
        return service.deleteById(id);
    }
    @GetMapping("")
    public List<SecretDetectionDto> findAll(){
        List<SecretDetection> beans = service.findAll();
        return converter.toDtos(beans);
    }
    @PutMapping("id/{id}")
    public SecretDetection update(@PathVariable Long id,@RequestBody SecretDetectionDto dto){
        SecretDetection bean = converter.toBean(dto);
        return service.update(id, bean);

    }
    @PostMapping("")
    public int save(@RequestBody SecretDetectionDto dto){
        SecretDetection bean = converter.toBean(dto);
        return service.save(bean);
    }
    @GetMapping("parsedLog/logId/{parsedLogId}")
    public List<SecretDetectionDto> findByParsedLog_Id(@PathVariable Long parsedLogId){
        List<SecretDetection> beans = service.findByParsedLog_Id(parsedLogId);
        return converter.toDtos(beans);
    }
    /*@GetMapping("patternName/{patternName}")
    public List<SecretDetectionDto> findByPatternName(@PathVariable String patternName){
        List<SecretDetection> beans = service.findByPatternName(patternName);
        return converter.toDtos(beans);
    }*/
    @GetMapping("patternName")
    public List<SecretDetectionDto> findBySecretPattern_Name(@RequestParam String name){
        List<SecretDetection> beans = service.findBySecretPattern_Name(name);
        return converter.toDtos(beans);
    }
    @GetMapping("debug/pattern/{name}")
    public ResponseEntity<?> debugPattern(@PathVariable String name) {
        System.out.println("🔍 Recherche pattern: " + name);

        List<SecretDetection> beans = service.findBySecretPattern_Name(name);

        System.out.println("✅ Trouvé: " + beans.size() + " secrets");
        for (SecretDetection b : beans) {
            System.out.println("  - ID: " + b.getId() +
                    ", Pattern: " + (b.getSecretPattern() != null ? b.getSecretPattern().getName() : "NULL"));
        }

        if (beans.isEmpty()) {
            return ResponseEntity.ok("Aucun secret trouvé pour pattern: " + name);
        }

        return ResponseEntity.ok(converter.toDtos(beans));
    }

    @GetMapping("secretType/{secretType}")
    public List<SecretDetectionDto> findBySecretType(@PathVariable String secretType){
        List<SecretDetection> beans = service.findBySecretType(secretType);
        return converter.toDtos(beans);
    }
    @GetMapping("severity/{severity}")
    public List<SecretDetectionDto> findBySeverity(@PathVariable Severity severity){
        List<SecretDetection> beans = service.findBySeverity(severity);
        return converter.toDtos(beans);
    }
    @GetMapping("isResolved")
    public List<SecretDetectionDto> findByIsResolvedFalse(){
        List<SecretDetection> beans = service.findByIsResolvedFalse();
        return converter.toDtos(beans);
    }
    @GetMapping("isFalsePositive")
    public List<SecretDetectionDto> findByIsFalsePositiveTrue(){
        List<SecretDetection> beans = service.findByIsFalsePositiveTrue();
        return converter.toDtos(beans);
    }

}
