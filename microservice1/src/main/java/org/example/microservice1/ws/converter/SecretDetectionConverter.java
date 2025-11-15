package org.example.microservice1.ws.converter;

import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.beans.SecretDetection;
import org.example.microservice1.ws.dto.ParsedLogDto;
import org.example.microservice1.ws.dto.SecretDetectionDto;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Component;

import java.util.List;
@Component
public class SecretDetectionConverter {
    public SecretDetection toBean(SecretDetectionDto dto){
        SecretDetection bean = new SecretDetection();
        BeanUtils.copyProperties(dto,bean);
        // ✅ MAPPER MANUELLEMENT ParsedLogDto → ParsedLog
        if (dto.getParsedLogDto() != null && dto.getParsedLogDto().getId() != null) {
            ParsedLog parsedLog = new ParsedLog();
            parsedLog.setId(dto.getParsedLogDto().getId());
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
            dto.setParsedLogDto(parsedLogDto);
        }
        return dto;
    }
    public List<SecretDetectionDto> toDtos(List<SecretDetection> beans){
        return beans.stream().map(this::toDto).toList();
    }
}
