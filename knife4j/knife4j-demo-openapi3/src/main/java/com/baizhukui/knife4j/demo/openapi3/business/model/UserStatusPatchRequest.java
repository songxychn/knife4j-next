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

@Schema(description = "局部变更用户账号状态请求")
public class UserStatusPatchRequest {

    @Schema(description = "目标账号状态", requiredMode = Schema.RequiredMode.REQUIRED, example = "LOCKED")
    private AccountStatus status;

    @Schema(description = "状态变更备注原因", example = "连续异地登录触发临时锁定")
    private String reason;

    public AccountStatus getStatus() {
        return status;
    }

    public void setStatus(AccountStatus status) {
        this.status = status;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
