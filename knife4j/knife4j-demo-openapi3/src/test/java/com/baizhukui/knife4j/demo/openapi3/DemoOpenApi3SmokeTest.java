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


package com.baizhukui.knife4j.demo.openapi3;

import org.junit.After;
import org.junit.Assert;
import org.junit.Test;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;

public class DemoOpenApi3SmokeTest {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private ConfigurableApplicationContext context;

    @After
    public void closeContext() {
        if (context != null) {
            context.close();
        }
    }

    @Test
    public void shouldServeThreeGroupsCompleteSchemasAndSafeEndpoints() throws IOException {
        context = new SpringApplicationBuilder(DemoApplication.class)
                .web(WebApplicationType.SERVLET)
                .properties(
                        "server.port=0",
                        "logging.level.root=ERROR")
                .run();

        int port = context.getEnvironment().getRequiredProperty("local.server.port", Integer.class);

        HttpResult swaggerConfig = request(port, "GET", "/v3/api-docs/swagger-config", null, null);
        Assert.assertEquals(200, swaggerConfig.statusCode);
        JsonNode urls = OBJECT_MAPPER.readTree(swaggerConfig.text()).path("urls");
        Assert.assertEquals(3, urls.size());

        for (String group : new String[]{"business", "capabilities", "extensions"}) {
            HttpResult groupSpec = request(port, "GET", "/v3/api-docs/" + group, null, null);
            Assert.assertEquals(200, groupSpec.statusCode);
            JsonNode root = OBJECT_MAPPER.readTree(groupSpec.text());
            Assert.assertEquals("3.1.0", root.path("openapi").asText());
            String version = root.path("info").path("version").asText();
            Assert.assertFalse(version.isEmpty());
            Assert.assertFalse(version.startsWith("${"));
            Assert.assertNotEquals("dev", version);
            Assert.assertTrue(root.path("info").path("license").path("identifier").isMissingNode());
        }

        JsonNode businessDoc = OBJECT_MAPPER.readTree(request(port, "GET", "/v3/api-docs/business", null, null).text());
        JsonNode userGetByIdResponses = businessDoc.path("paths").path("/api/users/{id}").path("get").path("responses");
        String okRef = userGetByIdResponses.path("200").path("content").path("*/*").path("schema").path("$ref").asText(
                userGetByIdResponses.path("200").path("content").path("application/json").path("schema").path("$ref").asText());
        Assert.assertTrue("Expected ApiResultUserDetailVO ref on 200, got: " + okRef, okRef.contains("ApiResultUserDetailVO"));
        String notFoundRef = userGetByIdResponses.path("404").path("content").path("*/*").path("schema").path("$ref").asText(
                userGetByIdResponses.path("404").path("content").path("application/json").path("schema").path("$ref").asText());
        Assert.assertTrue("Expected ErrorResponse ref on 404, got: " + notFoundRef, notFoundRef.contains("ErrorResponse"));
        Assert.assertTrue(businessDoc.path("paths").path("/api/users").path("get").path("responses").path("404").isMissingNode());

        HttpResult userOk = request(port, "GET", "/api/users/1001", null, null);
        Assert.assertEquals(200, userOk.statusCode);
        Assert.assertEquals("lin.zhiyuan", OBJECT_MAPPER.readTree(userOk.text()).path("data").path("username").asText());

        HttpResult user404 = request(port, "GET", "/api/users/0", null, null);
        Assert.assertEquals(404, user404.statusCode);
        Assert.assertEquals("USER_NOT_FOUND", OBJECT_MAPPER.readTree(user404.text()).path("errorCode").asText());

        HttpResult overflowPage = request(port, "GET", "/api/users?pageNum=50000000&pageSize=50", null, null);
        Assert.assertEquals(200, overflowPage.statusCode);
        Assert.assertEquals(0, OBJECT_MAPPER.readTree(overflowPage.text()).path("data").path("records").size());

        HttpResult nullOrderItems = request(
                port,
                "POST",
                "/api/orders?dryRun=true",
                "{\"items\":[null]}",
                "8f14e45f-ceea-467a-a832-9c25b8431b19");
        Assert.assertEquals(200, nullOrderItems.statusCode);

        HttpResult png = request(port, "GET", "/api/files/badge.png", null, null);
        Assert.assertEquals(200, png.statusCode);
        Assert.assertTrue(png.bytes.length > 32);
        Assert.assertEquals((byte) 0x89, png.bytes[0]);
        Assert.assertEquals((byte) 0x50, png.bytes[1]);
        Assert.assertEquals((byte) 0x4E, png.bytes[2]);
        Assert.assertEquals((byte) 0x47, png.bytes[3]);
    }

    private static HttpResult request(int port, String method, String path, String jsonBody, String idempotencyKey) throws IOException {
        HttpURLConnection conn = (HttpURLConnection) URI.create("http://127.0.0.1:" + port + path).toURL().openConnection();
        conn.setRequestMethod(method);
        conn.setConnectTimeout(5000);
        conn.setReadTimeout(5000);
        if (idempotencyKey != null) {
            conn.setRequestProperty("Idempotency-Key", idempotencyKey);
        }
        if (jsonBody != null) {
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json");
            byte[] payload = jsonBody.getBytes(StandardCharsets.UTF_8);
            try (OutputStream out = conn.getOutputStream()) {
                out.write(payload);
            }
        }
        int status = conn.getResponseCode();
        InputStream stream = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
        byte[] bytes = stream == null ? new byte[0] : readAll(stream);
        conn.disconnect();
        return new HttpResult(status, bytes);
    }

    private static byte[] readAll(InputStream in) throws IOException {
        try (InputStream input = in; ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[4096];
            int n;
            while ((n = input.read(chunk)) != -1) {
                buffer.write(chunk, 0, n);
            }
            return buffer.toByteArray();
        }
    }

    private static final class HttpResult {

        private final int statusCode;
        private final byte[] bytes;

        private HttpResult(int statusCode, byte[] bytes) {
            this.statusCode = statusCode;
            this.bytes = bytes;
        }

        private String text() {
            return new String(bytes, StandardCharsets.UTF_8);
        }
    }
}
