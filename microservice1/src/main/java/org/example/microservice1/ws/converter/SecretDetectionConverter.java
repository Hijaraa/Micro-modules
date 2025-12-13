package org.example.microservice1.ws.converter;

import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.beans.SecretPattern;
import org.example.microservice1.dao.ParsedLogDao;
import org.example.microservice1.dao.SecretPatternDao;
import org.example.microservice1.ws.dto.ParsedLogDto;
import org.example.microservice1.ws.dto.SecretDetectionDto;
import org.example.microservice1.ws.dto.SecretPatternDto;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.List;
@Component
public class SecretDetectionConverter {
    @Autowired
    private ParsedLogDao parsedLogDao;
    @Autowired private SecretPatternDao secretPatternDao;
    public SecretDetection toBean(SecretDetectionDto dto){
        SecretDetection bean = new SecretDetection();
        BeanUtils.copyProperties(dto,bean);
        if (dto.getParsedLogDto() != null && dto.getParsedLogDto().getId() != null) {
            ParsedLog parsedLog = parsedLogDao.findById(dto.getParsedLogDto().getId())
                    .orElse(null);
            bean.setParsedLog(parsedLog);
        }
        if (dto.getSecretPatternDto() != null && dto.getSecretPatternDto().getId() != null) {
            SecretPattern secretPattern = secretPatternDao.findById(dto.getSecretPatternDto().getId())
                    .orElse(null);
            bean.setSecretPattern(secretPattern);
        }

        return bean;
    }
    public List<SecretDetection> toBeans(List<SecretDetectionDto> dtos){
        return dtos.stream().map(this::toBean).toList();
    }
    public SecretDetectionDto toDto(SecretDetection bean){
        SecretDetectionDto dto = new SecretDetectionDto();
        BeanUtils.copyProperties(bean,dto);
        if (bean.getParsedLog() != null) {
            ParsedLogDto parsedLogDto = new ParsedLogDto();
            parsedLogDto.setId(bean.getParsedLog().getId());
            parsedLogDto.setLogId(bean.getParsedLog().getLogId());
            parsedLogDto.setKeycloakId(bean.getParsedLog().getKeycloakId());
            parsedLogDto.setPlatform(bean.getParsedLog().getPlatform());
            parsedLogDto.setStatus(bean.getParsedLog().getStatus());
            parsedLogDto.setCreatedAt(bean.getParsedLog().getCreatedAt());
            // Ne pas mapper secretDetections pour éviter boucle infinie
            parsedLogDto.setSecretDetections(null);
            dto.setParsedLogDto(parsedLogDto);
        }
        if (bean.getSecretPattern() != null) {
            SecretPatternDto secretPatternDto = new SecretPatternDto();
            secretPatternDto.setId(bean.getSecretPattern().getId());
            secretPatternDto.setName(bean.getSecretPattern().getName());
            secretPatternDto.setRegex(bean.getSecretPattern().getRegex());
            secretPatternDto.setEnabled(bean.getSecretPattern().getEnabled());
            secretPatternDto.setSeverity(bean.getSecretPattern().getSeverity());
            secretPatternDto.setExample(bean.getSecretPattern().getExample());
            secretPatternDto.setCreatedBy(bean.getSecretPattern().getCreatedBy());
            secretPatternDto.setCreatedAt(bean.getSecretPattern().getCreatedAt());
            dto.setSecretPatternDto(secretPatternDto);
        }
        return dto;
    }
    public List<SecretDetectionDto> toDtos(List<SecretDetection> beans){
        return beans.stream().map(this::toDto).toList();
    }
}
