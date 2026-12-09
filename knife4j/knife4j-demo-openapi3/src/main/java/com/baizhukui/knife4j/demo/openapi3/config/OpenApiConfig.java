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


package com.baizhukui.knife4j.demo.openapi3.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

@Configuration
public class OpenApiConfig {

    public static final String BEARER_AUTH = "BearerAuth";
    public static final String API_KEY_HEADER = "ApiKeyHeader";

    @Bean
    public OpenAPI knife4jDemoOpenApi() {
        String version = resolveDemoVersion();

        return new OpenAPI()
                .info(new Info()
                        .title("Knife4j Next OpenAPI 3 示例服务")
                        .summary("基于 Spring Boot 4 + springdoc-openapi 3.1 + React UI 的官方在线演示与工程接入模板。")
                        .description("覆盖多模块分组、多层嵌套泛型模型、Bearer/API-Key 鉴权与全局参数回显、`text/event-stream` 实时流、"
                                + "多文件混合 JSON 上传、二进制/PNG 内联预览以及 Bean Validation 字段约束推导。")
                        .version(version)
                        .contact(new Contact()
                                .name("Knife4j Next 社区维护组")
                                .url("https://knife4jnext.com"))
                        .license(new License()
                                .name("Apache 2.0")
                                .url("https://www.apache.org/licenses/LICENSE-2.0")))
                .components(new Components()
                        .addSecuritySchemes(BEARER_AUTH, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("在侧边栏「OpenAPI 鉴权」填入任意测试令牌（或调用签发令牌接口提取），即可在鉴权回显接口验证。"))
                        .addSecuritySchemes(API_KEY_HEADER, new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.HEADER)
                                .name("X-API-Key")
                                .description("应用级网关凭证（例如 ak_demo_knife4j_2026）。")));
    }

    static String resolveDemoVersion() {
        try (InputStream in = OpenApiConfig.class.getResourceAsStream("/knife4j-demo.properties")) {
            if (in != null) {
                Properties props = new Properties();
                props.load(in);
                String filtered = props.getProperty("knife4j.demo.version");
                if (filtered != null && !filtered.isBlank() && !filtered.startsWith("${")) {
                    return filtered.trim();
                }
            }
        } catch (IOException ignored) {
            // Fall through to package metadata.
        }
        String implVersion = OpenApiConfig.class.getPackage().getImplementationVersion();
        return (implVersion != null && !implVersion.isBlank()) ? implVersion.trim() : "dev";
    }
}
