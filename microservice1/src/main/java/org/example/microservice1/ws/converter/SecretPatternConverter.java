package org.example.microservice1.ws.converter;

import org.example.microservice1.beans.SecretPattern;
import org.example.microservice1.ws.dto.SecretPatternDto;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.List;

@Component

public class SecretPatternConverter {

    public SecretPattern toBean(SecretPatternDto dto){
        SecretPattern bean = new SecretPattern();
        BeanUtils.copyProperties(dto,bean);
        return bean;
    }
    public List<SecretPattern> toBeans(List<SecretPatternDto> dtos){
        return dtos.stream().map(this::toBean).toList();
    }
    public SecretPatternDto toDto(SecretPattern bean){
        SecretPatternDto dto = new SecretPatternDto();
        BeanUtils.copyProperties(bean,dto);
        return dto;
    }
    public List<SecretPatternDto> toDtos(List<SecretPattern> beans){
        return beans.stream().map(this::toDto).toList();
    }
}

