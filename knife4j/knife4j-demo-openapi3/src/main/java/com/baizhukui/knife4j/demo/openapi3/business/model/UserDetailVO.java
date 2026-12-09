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

@Schema(description = "用户档案详情")
public class UserDetailVO {

    @Schema(description = "用户唯一 ID", example = "1001")
    private Long id;

    @Schema(description = "登录账号标识", example = "lin.zhou")
    private String username;

    @Schema(description = "展示姓名", example = "周林")
    private String displayName;

    @Schema(description = "企业邮箱", example = "lin.zhou@example.com")
    private String email;

    @Schema(description = "系统角色", example = "DEVELOPER")
    private UserRole role;

    @Schema(description = "当前账号状态", example = "ACTIVE")
    private AccountStatus status;

    @Schema(description = "所属部门快照")
    private DepartmentVO department;

    @Schema(description = "职责与技能标签", example = "[\"openapi\", \"spring-boot\", \"gateway\"]")
    private List<String> tags;

    @Schema(description = "最近活跃时间（ISO-8601）", example = "2026-12-09T21:15:00+08:00")
    private String lastActiveAt;

    public UserDetailVO() {
    }

    public UserDetailVO(
                        Long id,
                        String username,
                        String displayName,
                        String email,
                        UserRole role,
                        AccountStatus status,
                        DepartmentVO department,
                        List<String> tags,
                        String lastActiveAt) {
        this.id = id;
        this.username = username;
        this.displayName = displayName;
        this.email = email;
        this.role = role;
        this.status = status;
        this.department = department;
        this.tags = tags;
        this.lastActiveAt = lastActiveAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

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

    public AccountStatus getStatus() {
        return status;
    }

    public void setStatus(AccountStatus status) {
        this.status = status;
    }

    public DepartmentVO getDepartment() {
        return department;
    }

    public void setDepartment(DepartmentVO department) {
        this.department = department;
    }

    public List<String> getTags() {
        return tags;
    }

    public void setTags(List<String> tags) {
        this.tags = tags;
    }

    public String getLastActiveAt() {
        return lastActiveAt;
    }

    public void setLastActiveAt(String lastActiveAt) {
        this.lastActiveAt = lastActiveAt;
    }
}
