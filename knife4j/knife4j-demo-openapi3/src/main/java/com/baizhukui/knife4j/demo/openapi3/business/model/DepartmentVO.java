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

@Schema(description = "所属组织部门信息")
public class DepartmentVO {

    @Schema(description = "部门编码", example = "DEPT-INFRA-01")
    private String code;

    @Schema(description = "部门名称", example = "基础架构研发部")
    private String name;

    @Schema(description = "完整组织路径", example = "技术中心 / 云原生平台 / 基础架构研发部")
    private String fullPath;

    public DepartmentVO() {
    }

    public DepartmentVO(String code, String name, String fullPath) {
        this.code = code;
        this.name = name;
        this.fullPath = fullPath;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getFullPath() {
        return fullPath;
    }

    public void setFullPath(String fullPath) {
        this.fullPath = fullPath;
    }
}
