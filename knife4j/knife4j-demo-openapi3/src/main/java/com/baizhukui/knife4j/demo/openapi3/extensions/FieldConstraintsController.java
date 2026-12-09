/*
 * Copyright © 2017-2023 Knife4j(xiaoymin@foxmail.com)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */


package com.baizhukui.knife4j.demo.openapi3.extensions;

import com.baizhukui.knife4j.demo.openapi3.model.ApiResult;
import com.baizhukui.knife4j.demo.openapi3.validation.Create;
import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.github.xiaoymin.knife4j.annotations.ApiSupport;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Tag(name = "字段约束推导 (Validator SPI)", description = "演示 Jakarta Bean Validation 长度、正则、数值区间与邮箱格式约束自动增强至 OpenAPI Schema")
@ApiSupport(order = 2, author = "Knife4j Team")
@RestController
@RequestMapping("/api/validation/constraints")
public class FieldConstraintsController {

    @Operation(summary = "注册租户应用（字段约束自动推导）", description = "服务端通过 `Knife4jValidatorAnnotationResolver` SPI 自动采集 `@Size`、`@Pattern`、`@Email`、`@Min` / `@Max` 注解并输出字段约束元数据。")
    @ApiOperationSupport(order = 1, author = "Knife4j Team", validationGroups = {Create.class})
    @PostMapping("/tenant-app")
    public ApiResult<Map<String, Object>> registerTenantApp(@RequestBody @Valid TenantAppRegisterRequest request) {
        return ApiResult.ok(
                "租户应用参数校验通过",
                Map.of(
                        "appCode", request.getAppCode(),
                        "ownerEmail", request.getOwnerEmail(),
                        "qpsQuota", request.getQpsQuota()));
    }

    @Schema(description = "租户应用接入注册请求")
    public static class TenantAppRegisterRequest {

        @Schema(description = "应用唯一编码（3~24 位小写字母、数字或连字符）", example = "order-gateway-prod")
        @NotBlank
        @Size(min = 3, max = 24)
        @Pattern(regexp = "^[a-z][a-z0-9-]{2,23}$")
        private String appCode;

        @Schema(description = "负责人联系邮箱", example = "arch.owner@example.com")
        @NotBlank
        @Email
        private String ownerEmail;

        @Schema(description = "告警接收手机号（11 位中国大陆手机号）", example = "13800138000")
        @Pattern(regexp = "^1[3-9]\\d{9}$")
        private String alertPhone;

        @Schema(description = "每秒请求配额上限（10~50000）", example = "2000")
        @Min(10)
        @Max(50000)
        private int qpsQuota = 2000;

        public String getAppCode() {
            return appCode;
        }

        public void setAppCode(String appCode) {
            this.appCode = appCode;
        }

        public String getOwnerEmail() {
            return ownerEmail;
        }

        public void setOwnerEmail(String ownerEmail) {
            this.ownerEmail = ownerEmail;
        }

        public String getAlertPhone() {
            return alertPhone;
        }

        public void setAlertPhone(String alertPhone) {
            this.alertPhone = alertPhone;
        }

        public int getQpsQuota() {
            return qpsQuota;
        }

        public void setQpsQuota(int qpsQuota) {
            this.qpsQuota = qpsQuota;
        }
    }
}
