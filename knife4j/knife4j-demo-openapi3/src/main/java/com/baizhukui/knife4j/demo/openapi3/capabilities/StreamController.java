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

import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.github.xiaoymin.knife4j.annotations.ApiSupport;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@Tag(name = "SSE 实时事件流", description = "演示 text/event-stream 实时推送、逐条复制与手动流终止")
@ApiSupport(order = 2, author = "Knife4j Team")
@RestController
@RequestMapping("/api/stream")
public class StreamController {

    private static final long SSE_TIMEOUT_MILLIS = 30_000L;
    private static final List<String> AI_CHUNKS = List.of(
            "正在解析 OpenAPI 3.1 接口契约...",
            "已识别 3 个业务分组与 2 套安全方案（BearerAuth / ApiKeyHeader）。",
            "自动生成嵌套请求体示例与字段约束校验规则。",
            "调试建议：开启响应面板「字段说明」可直接查看 JSON 字段中文释义。",
            "[DONE]");

    @Operation(summary = "定时心跳事件流", description = "按指定条数与时间间隔持续推送 JSON 事件帧，接收过程中可随时点击「终止」中断连接。", responses = {
            @ApiResponse(responseCode = "200", description = "SSE 事件流", content = @Content(mediaType = MediaType.TEXT_EVENT_STREAM_VALUE, schema = @Schema(type = "string", example = "data: {\"sequence\":1,\"stage\":\"HEARTBEAT\",\"message\":\"node healthy\"}\\n\\n")))
    })
    @ApiOperationSupport(order = 1)
    @GetMapping(value = "/sse", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter heartbeatStream(
                                      @Parameter(description = "推送事件总条数（1~20）", example = "6") @RequestParam(defaultValue = "6") int count,
                                      @Parameter(description = "相邻事件间隔毫秒（200~3000）", example = "600") @RequestParam(defaultValue = "600") long intervalMillis) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MILLIS);
        int safeCount = Math.max(1, Math.min(count, 20));
        long safeIntervalMillis = Math.max(200L, Math.min(intervalMillis, 3_000L));

        CompletableFuture.runAsync(() -> {
            try {
                for (int i = 1; i <= safeCount; i++) {
                    Map<String, Object> data = new LinkedHashMap<>();
                    data.put("sequence", i);
                    data.put("total", safeCount);
                    data.put("stage", i == safeCount ? "COMPLETED" : "STREAMING");
                    data.put("timestamp", OffsetDateTime.now().toString());

                    emitter.send(SseEmitter.event()
                            .id(String.valueOf(i))
                            .name("heartbeat")
                            .data(data, MediaType.APPLICATION_JSON));
                    if (i < safeCount) {
                        Thread.sleep(safeIntervalMillis);
                    }
                }
                emitter.complete();
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                emitter.completeWithError(ex);
            } catch (IOException | IllegalStateException ex) {
                emitter.completeWithError(ex);
            }
        });

        return emitter;
    }

    @Operation(summary = "模拟 AI 增量对话流式输出", description = "模拟大模型接口常见的 `text/event-stream` 分段增量输出（`delta` + `finishReason`），方便验证 AI 网关或 Agent 流式接口调试体验。", responses = {
            @ApiResponse(responseCode = "200", description = "增量生成流", content = @Content(mediaType = MediaType.TEXT_EVENT_STREAM_VALUE, schema = @Schema(type = "string")))
    })
    @ApiOperationSupport(order = 2)
    @GetMapping(value = "/ai-completion", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter aiCompletionStream(
                                         @Parameter(description = "提示主题词", example = "分析当前服务的 OpenAPI 契约结构") @RequestParam(defaultValue = "分析当前服务的 OpenAPI 契约结构") String topic) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MILLIS);
        String safeTopic = topic == null ? "" : (topic.length() > 64 ? topic.substring(0, 64) : topic);

        CompletableFuture.runAsync(() -> {
            try {
                for (int i = 0; i < AI_CHUNKS.size(); i++) {
                    String chunk = AI_CHUNKS.get(i);
                    boolean done = "[DONE]".equals(chunk);
                    Map<String, Object> payload = new LinkedHashMap<>();
                    payload.put("index", i + 1);
                    payload.put("topic", safeTopic);
                    payload.put("delta", done ? "" : chunk);
                    payload.put("finishReason", done ? "stop" : null);

                    emitter.send(SseEmitter.event()
                            .id("chunk-" + (i + 1))
                            .name(done ? "done" : "message")
                            .data(payload, MediaType.APPLICATION_JSON));
                    if (!done) {
                        Thread.sleep(380L);
                    }
                }
                emitter.complete();
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                emitter.completeWithError(ex);
            } catch (IOException | IllegalStateException ex) {
                emitter.completeWithError(ex);
            }
        });

        return emitter;
    }
}
