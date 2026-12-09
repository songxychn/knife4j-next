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


package com.baizhukui.knife4j.demo.openapi3.business.model;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "创建或更新用户请求载荷")
public class UserSaveRequest {

    @Schema(description = "登录账号标识（字母、数字、点或连字符）", requiredMode = Schema.RequiredMode.REQUIRED, example = "chen.xi")
    private String username;

    @Schema(description = "展示姓名", requiredMode = Schema.RequiredMode.REQUIRED, example = "陈曦")
    private String displayName;

    @Schema(description = "企业邮箱", requiredMode = Schema.RequiredMode.REQUIRED, example = "chen.xi@example.com")
    private String email;

    @Schema(description = "授予的系统角色", requiredMode = Schema.RequiredMode.REQUIRED, example = "DEVELOPER")
    private UserRole role = UserRole.DEVELOPER;

    @Schema(description = "所属部门编码", example = "DEPT-INFRA-01")
    private String departmentCode = "DEPT-INFRA-01";

    @Schema(description = "自定义标签列表", example = "[\"backend\", \"reviewer\"]")
    private List<String> tags;

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public String getDepartmentCode() {
        return departmentCode;
    }

    public void setDepartmentCode(String departmentCode) {
        this.departmentCode = departmentCode;
    }

    public List<String> getTags() {
        return tags;
    }

    public void setTags(List<String> tags) {
        this.tags = tags;
    }
}
