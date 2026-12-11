package com.ecnu.lostfound.item.dto;

import com.ecnu.lostfound.domain.enums.ItemType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
public class ItemForm {

    @NotBlank(message = "物品标题不能为空")
    @Size(max = 50, message = "物品标题不能超过 50 个字符")
    private String title;

    @NotBlank(message = "物品描述不能为空")
    @Size(max = 500, message = "物品描述不能超过 500 个字符")
    private String description;

    @NotNull(message = "请选择物品类型")
    private ItemType type;

    @NotBlank(message = "请选择物品类别")
    @Size(max = 50, message = "物品类别不能超过 50 个字符")
    private String category;

    @NotBlank(message = "请填写颜色")
    @Size(max = 30, message = "颜色不能超过 30 个字符")
    private String color;

    @NotBlank(message = "请填写遗失或拾获地点")
    @Size(max = 100, message = "地点不能超过 100 个字符")
    private String location;

    @NotNull(message = "请选择丢失或拾取时间")
    @PastOrPresent(message = "时间不能晚于当前时间")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime eventTime;

    @Size(max = 5, message = "最多设置 5 个验证问题")
    private List<@NotBlank(message = "验证问题不能为空") String> questions;

    private List<String> retainedImageUrls;

    private Boolean imagesSpecified;
}
