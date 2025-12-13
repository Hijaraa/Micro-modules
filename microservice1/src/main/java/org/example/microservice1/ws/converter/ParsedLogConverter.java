package org.example.microservice1.ws.converter;

import org.example.microservice1.beans.ParsedLog;
import org.example.microservice1.ws.dto.ParsedLogDto;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ParsedLogConverter {
    @Autowired
    private SecretDetectionConverter secretDetectionConverter;
    public ParsedLog toBean(ParsedLogDto dto){
        ParsedLog bean = new ParsedLog();
        BeanUtils.copyProperties(dto,bean);
        return bean;
    }
    public List<ParsedLog> toBeans(List<ParsedLogDto> dtos){
        return dtos.stream().map(this::toBean).toList();
    }
    public ParsedLogDto toDto(ParsedLog bean){
        ParsedLogDto dto = new ParsedLogDto();
        BeanUtils.copyProperties(bean,dto);
        if (bean.getSecretDetections() != null && !bean.getSecretDetections().isEmpty()) {
            dto.setSecretDetections(
                    secretDetectionConverter.toDtos(bean.getSecretDetections())
            );
        }
        return dto;
    }
    public List<ParsedLogDto> toDtos(List<ParsedLog> beans){
        return beans.stream().map(this::toDto).toList();
    }
}
