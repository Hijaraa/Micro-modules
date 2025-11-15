package org.example.microservice1.ws.converter;

import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.dao.ParsedLogDao;
import org.example.microservice1.ws.dto.ParsedLogDto;
import org.example.microservice1.ws.dto.SecretDetectionDto;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.List;
@Component
public class SecretDetectionConverter {
    @Autowired
    private ParsedLogDao parsedLogDao;
    public SecretDetection toBean(SecretDetectionDto dto){
        SecretDetection bean = new SecretDetection();
        BeanUtils.copyProperties(dto,bean);
        if (dto.getParsedLogDto() != null && dto.getParsedLogDto().getId() != null) {
            ParsedLog parsedLog = parsedLogDao.findById(dto.getParsedLogDto().getId())
                    .orElse(null);
            bean.setParsedLog(parsedLog);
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
            dto.setParsedLogDto(parsedLogDto);
        }
        return dto;
    }
    public List<SecretDetectionDto> toDtos(List<SecretDetection> beans){
        return beans.stream().map(this::toDto).toList();
    }
}
