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


package com.baizhukui.knife4j.demo.openapi3.business;

import com.baizhukui.knife4j.demo.openapi3.model.ApiResult;
import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.github.xiaoymin.knife4j.annotations.ApiSupport;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.lang.management.ManagementFactory;

@Tag(name = "系统健康探针", description = "无请求参数、无请求体的轻量探针接口，演示文档页自动减噪效果")
@ApiSupport(order = 3, author = "Knife4j Team")
@RestController
@RequestMapping("/api/system")
public class SystemProbeController {

    @Operation(summary = "服务存活与运行时摘要", description = "供容器编排 Liveness / Readiness 探针调用，无需任何请求参数或请求体。")
    @ApiOperationSupport(order = 1)
    @GetMapping("/health")
    public ApiResult<HealthStatusVO> health() {
        long uptimeSeconds = ManagementFactory.getRuntimeMXBean().getUptime() / 1000L;
        return ApiResult.ok(new HealthStatusVO("UP", uptimeSeconds, Runtime.version().toString()));
    }

    @Schema(description = "节点健康状态摘要")
    public static class HealthStatusVO {

        @Schema(description = "健康度枚举", allowableValues = {"UP", "DEGRADED"}, example = "UP")
        private String status;

        @Schema(description = "实例已连续运行秒数", example = "3620")
        private long uptimeSeconds;

        @Schema(description = "JVM 运行时版本", example = "17.0.16")
        private String javaRuntime;

        public HealthStatusVO() {
        }

        public HealthStatusVO(String status, long uptimeSeconds, String javaRuntime) {
            this.status = status;
            this.uptimeSeconds = uptimeSeconds;
            this.javaRuntime = javaRuntime;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public long getUptimeSeconds() {
            return uptimeSeconds;
        }

        public void setUptimeSeconds(long uptimeSeconds) {
            this.uptimeSeconds = uptimeSeconds;
        }

        public String getJavaRuntime() {
            return javaRuntime;
        }

        public void setJavaRuntime(String javaRuntime) {
            this.javaRuntime = javaRuntime;
        }
    }
}
