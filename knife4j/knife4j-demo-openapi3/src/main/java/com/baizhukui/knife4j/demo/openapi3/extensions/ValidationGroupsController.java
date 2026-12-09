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
import com.baizhukui.knife4j.demo.openapi3.validation.Update;
import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.github.xiaoymin.knife4j.annotations.ApiSupport;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Tag(name = "分组校验 (Validation Groups)", description = "演示同一请求 DTO 在不同校验分组下自动推导差异化必填字段集合")
@ApiSupport(order = 1, author = "Knife4j Team")
@RestController
@RequestMapping("/api/validation/groups")
public class ValidationGroupsController {

    @Operation(summary = "新增成员（Create 分组必填推导）", description = "复用 `MemberFormRequest`，通过 `@ApiOperationSupport(validationGroups = Create.class)` 自动将 `name` 与 `email` 标记为当前接口必填，而 `id` 保持可选。")
    @ApiOperationSupport(order = 1, author = "Knife4j Team", validationGroups = {Create.class})
    @PostMapping("/member")
    public ApiResult<Map<String, Object>> createMember(@RequestBody @Validated(Create.class) MemberFormRequest request) {
        return ApiResult.ok(
                "Create 分组校验通过",
                Map.of(
                        "validationGroup", "Create",
                        "assignedId", 2001L,
                        "name", request.getName(),
                        "email", request.getEmail()));
    }

    @Operation(summary = "修改成员（Update 分组必填推导）", description = "同样复用 `MemberFormRequest`，切换到 `Update.class` 分组后，文档与调试器自动将 `id` 与 `name` 标记为必填，`email` 变为可选。")
    @ApiOperationSupport(order = 2, author = "Knife4j Team", validationGroups = {Update.class})
    @PutMapping("/member")
    public ApiResult<Map<String, Object>> updateMember(@RequestBody @Validated(Update.class) MemberFormRequest request) {
        return ApiResult.ok(
                "Update 分组校验通过",
                Map.of(
                        "validationGroup", "Update",
                        "id", request.getId(),
                        "name", request.getName(),
                        "email", request.getEmail() != null ? request.getEmail() : ""));
    }

    @Schema(description = "多场景复用成员表单（按 Create / Update 分组切换必填规则）")
    public static class MemberFormRequest {

        @Schema(description = "成员 ID（仅修改时必填）", example = "2001")
        @NotNull(groups = Update.class)
        private Long id;

        @Schema(description = "成员姓名（新增与修改均必填）", example = "林知夏")
        @NotBlank(groups = {Create.class, Update.class})
        private String name;

        @Schema(description = "工作邮箱（新增时必填，修改时可选）", example = "zhixia.lin@example.com")
        @NotBlank(groups = Create.class)
        private String email;

        @Schema(description = "分机或联系电话（始终可选）", example = "13900139000")
        private String phone;

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPhone() {
            return phone;
        }

        public void setPhone(String phone) {
            this.phone = phone;
        }
    }
}
