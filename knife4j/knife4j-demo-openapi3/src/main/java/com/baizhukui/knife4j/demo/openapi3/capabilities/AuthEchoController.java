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


package com.baizhukui.knife4j.demo.openapi3.capabilities;

import com.baizhukui.knife4j.demo.openapi3.config.OpenApiConfig;
import com.baizhukui.knife4j.demo.openapi3.model.ApiResult;
import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.github.xiaoymin.knife4j.annotations.ApiSupport;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Tag(name = "鉴权与上下文回显", description = "配合侧边栏「OpenAPI 鉴权 / 全局参数 / Cookie 会话」与调试页「响应提取」完成凭证闭环验证")
@ApiSupport(order = 1, author = "Knife4j Team")
@RestController
@RequestMapping("/api/auth")
public class AuthEchoController {

    @Operation(summary = "签发演示访问令牌", description = "生成一次性演示令牌载荷。可在调试页「响应提取」标签中添加 JSONPath 规则 `$.data.accessToken` 自动提取为全局参数，或复制到「OpenAPI 鉴权」中。")
    @ApiOperationSupport(order = 1, author = "Knife4j Team")
    @PostMapping("/token")
    public ApiResult<IssuedTokenVO> issueToken(@RequestBody(required = false) TokenIssueRequest request) {
        String subject = (request != null && request.getClientId() != null && !request.getClientId().isBlank())
                ? request.getClientId().trim()
                : "knife4j-web-console";
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        IssuedTokenVO vo = new IssuedTokenVO(
                "Bearer",
                "k4j_demo_jwt_" + subject + "_" + suffix,
                3600,
                "openapi:read openapi:debug");
        return ApiResult.ok("演示令牌签发成功", vo);
    }

    @Operation(summary = "验证鉴权凭证与全局参数回显", description = "脱敏回显当前请求实际携带的 `Authorization`、`X-API-Key`、所有 `X-*` 自定义全局 Header、Query 参数以及 Cookie 键名，方便验证鉴权和全局参数是否生效。", security = {
            @SecurityRequirement(name = OpenApiConfig.BEARER_AUTH),
            @SecurityRequirement(name = OpenApiConfig.API_KEY_HEADER)
    })
    @ApiOperationSupport(order = 2, author = "Knife4j Team")
    @GetMapping("/inspect")
    public ApiResult<AuthInspectionVO> inspect(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        String apiKeyHeader = request.getHeader("X-API-Key");

        boolean hasBearer = authHeader != null && authHeader.toLowerCase(Locale.ROOT).startsWith("bearer ");
        boolean hasApiKey = apiKeyHeader != null && !apiKeyHeader.isBlank();

        Map<String, String> customHeaders = new LinkedHashMap<>();
        for (String name : Collections.list(request.getHeaderNames())) {
            String lower = name.toLowerCase(Locale.ROOT);
            if (lower.startsWith("x-") && !"x-api-key".equals(lower)) {
                customHeaders.put(name, maskSecret(request.getHeader(name)));
            }
        }

        Map<String, String> queryParams = new LinkedHashMap<>();
        request.getParameterMap().forEach((k, v) -> queryParams.put(k, v != null && v.length > 0 ? v[0] : ""));

        List<String> cookieNames = new ArrayList<>();
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                cookieNames.add(cookie.getName());
            }
        }

        AuthInspectionVO result = new AuthInspectionVO(
                hasBearer || hasApiKey,
                hasBearer ? maskSecret(authHeader.substring(7).trim()) : "(未携带 Bearer Token)",
                hasApiKey ? maskSecret(apiKeyHeader.trim()) : "(未携带 X-API-Key)",
                customHeaders,
                queryParams,
                cookieNames);
        return ApiResult.ok(result);
    }

    private static String maskSecret(String raw) {
        if (raw == null || raw.isBlank()) {
            return "(empty)";
        }
        if (raw.length() <= 8) {
            return raw.charAt(0) + "*** (len=" + raw.length() + ")";
        }
        return raw.substring(0, 6) + "..." + raw.substring(raw.length() - 4) + " (len=" + raw.length() + ")";
    }

    @Schema(description = "令牌签发请求")
    public static class TokenIssueRequest {

        @Schema(description = "客户端应用标识", example = "knife4j-web-console")
        private String clientId = "knife4j-web-console";

        public String getClientId() {
            return clientId;
        }

        public void setClientId(String clientId) {
            this.clientId = clientId;
        }
    }

    @Schema(description = "已签发的演示访问令牌")
    public static class IssuedTokenVO {

        @Schema(description = "令牌类型", example = "Bearer")
        private String tokenType;

        @Schema(description = "访问令牌串（可用于响应提取 `$.data.accessToken`）", example = "k4j_demo_jwt_knife4j-web-console_9a81e0c4f12b7d33")
        private String accessToken;

        @Schema(description = "有效期（秒）", example = "3600")
        private int expiresIn;

        @Schema(description = "授权范围", example = "openapi:read openapi:debug")
        private String scope;

        public IssuedTokenVO() {
        }

        public IssuedTokenVO(String tokenType, String accessToken, int expiresIn, String scope) {
            this.tokenType = tokenType;
            this.accessToken = accessToken;
            this.expiresIn = expiresIn;
            this.scope = scope;
        }

        public String getTokenType() {
            return tokenType;
        }

        public void setTokenType(String tokenType) {
            this.tokenType = tokenType;
        }

        public String getAccessToken() {
            return accessToken;
        }

        public void setAccessToken(String accessToken) {
            this.accessToken = accessToken;
        }

        public int getExpiresIn() {
            return expiresIn;
        }

        public void setExpiresIn(int expiresIn) {
            this.expiresIn = expiresIn;
        }

        public String getScope() {
            return scope;
        }

        public void setScope(String scope) {
            this.scope = scope;
        }
    }

    @Schema(description = "请求鉴权与上下文回显结果")
    public static class AuthInspectionVO {

        @Schema(description = "是否检测到任一有效凭证（Bearer 或 X-API-Key）", example = "true")
        private boolean authenticated;

        @Schema(description = "脱敏后的 Bearer Token 摘要", example = "k4j_de...7d33 (len=49)")
        private String bearerTokenPreview;

        @Schema(description = "脱敏后的 X-API-Key 摘要", example = "ak_dem...2026 (len=20)")
        private String apiKeyPreview;

        @Schema(description = "收到的 X-* 自定义请求头（脱敏展示）")
        private Map<String, String> customXHeaders;

        @Schema(description = "收到的 Query 查询参数")
        private Map<String, String> queryParameters;

        @Schema(description = "收到的 Cookie 名称列表（不含敏感值）")
        private List<String> receivedCookieNames;

        public AuthInspectionVO() {
        }

        public AuthInspectionVO(
                                boolean authenticated,
                                String bearerTokenPreview,
                                String apiKeyPreview,
                                Map<String, String> customXHeaders,
                                Map<String, String> queryParameters,
                                List<String> receivedCookieNames) {
            this.authenticated = authenticated;
            this.bearerTokenPreview = bearerTokenPreview;
            this.apiKeyPreview = apiKeyPreview;
            this.customXHeaders = customXHeaders;
            this.queryParameters = queryParameters;
            this.receivedCookieNames = receivedCookieNames;
        }

        public boolean isAuthenticated() {
            return authenticated;
        }

        public void setAuthenticated(boolean authenticated) {
            this.authenticated = authenticated;
        }

        public String getBearerTokenPreview() {
            return bearerTokenPreview;
        }

        public void setBearerTokenPreview(String bearerTokenPreview) {
            this.bearerTokenPreview = bearerTokenPreview;
        }

        public String getApiKeyPreview() {
            return apiKeyPreview;
        }

        public void setApiKeyPreview(String apiKeyPreview) {
            this.apiKeyPreview = apiKeyPreview;
        }

        public Map<String, String> getCustomXHeaders() {
            return customXHeaders;
        }

        public void setCustomXHeaders(Map<String, String> customXHeaders) {
            this.customXHeaders = customXHeaders;
        }

        public Map<String, String> getQueryParameters() {
            return queryParameters;
        }

        public void setQueryParameters(Map<String, String> queryParameters) {
            this.queryParameters = queryParameters;
        }

        public List<String> getReceivedCookieNames() {
            return receivedCookieNames;
        }

        public void setReceivedCookieNames(List<String> receivedCookieNames) {
            this.receivedCookieNames = receivedCookieNames;
        }
    }
}
