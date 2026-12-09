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

import com.baizhukui.knife4j.demo.openapi3.model.ApiResult;
import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.github.xiaoymin.knife4j.annotations.ApiSupport;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Encoding;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.parameters.RequestBody;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.zip.CRC32;
import java.util.zip.Deflater;

@Tag(name = "文件上传与二进制下载", description = "演示 multipart/form-data + JSON 元数据混合上传、附件报表下载及 PNG 图片响应内联预览")
@ApiSupport(order = 3, author = "Knife4j Team")
@RestController
@RequestMapping("/api/files")
public class FileTransferController {

    private static final String REPORT_FILE_NAME = "knife4j-api-audit-report.csv";
    private static final byte[] REPORT_CONTENT = ("endpoint,method,avgLatencyMs,status\n"
            + "/api/users,GET,8.4,HEALTHY\n"
            + "/api/orders,POST,14.2,HEALTHY\n"
            + "/api/stream/sse,GET,3.1,STREAMING\n").getBytes(StandardCharsets.UTF_8);

    private static final byte[] DEMO_BADGE_PNG = buildStatusBadgePng();

    @Operation(summary = "单文件 + JSON 元数据混合上传", description = "演示 `multipart/form-data` 中 `meta` 字段声明 `encoding.contentType = application/json`，仅解析文件元信息回显，不落盘存储。", requestBody = @RequestBody(content = @Content(mediaType = MediaType.MULTIPART_FORM_DATA_VALUE, schema = @Schema(implementation = SingleUploadForm.class), encoding = {
            @Encoding(name = "meta", contentType = MediaType.APPLICATION_JSON_VALUE)
    })))
    @ApiOperationSupport(order = 1)
    @PostMapping(value = "/upload-with-meta", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResult<Map<String, Object>> uploadSingle(
                                                       @RequestPart("file") MultipartFile file,
                                                       @RequestPart("meta") UploadMetaDTO meta) {
        return ApiResult.ok(
                "文件元信息校验通过（未落盘）",
                Map.of(
                        "originalFilename", file.getOriginalFilename() != null ? file.getOriginalFilename() : "unnamed",
                        "contentType", file.getContentType() != null ? file.getContentType() : "application/octet-stream",
                        "sizeBytes", file.getSize(),
                        "category", meta.getCategory() != null ? meta.getCategory() : "general",
                        "description", meta.getDescription() != null ? meta.getDescription() : "",
                        "publicReadable", Boolean.TRUE.equals(meta.getIsPublic())));
    }

    @Operation(summary = "批量多文件 + JSON 元数据上传", description = "演示 `MultipartFile[]` 多文件控件与 JSON 元数据对象在同一表单中一并提交。", requestBody = @RequestBody(content = @Content(mediaType = MediaType.MULTIPART_FORM_DATA_VALUE, schema = @Schema(implementation = BatchUploadForm.class), encoding = {
            @Encoding(name = "meta", contentType = MediaType.APPLICATION_JSON_VALUE)
    })))
    @ApiOperationSupport(order = 2)
    @PostMapping(value = "/batch-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResult<Map<String, Object>> uploadBatch(
                                                      @RequestPart("files") MultipartFile[] files,
                                                      @RequestPart("meta") UploadMetaDTO meta) {
        List<Map<String, Object>> summaries = Arrays.stream(files)
                .map(f -> Map.<String, Object>of(
                        "filename", f.getOriginalFilename() != null ? f.getOriginalFilename() : "unnamed",
                        "sizeBytes", f.getSize()))
                .toList();
        return ApiResult.ok(
                "批量文件解析完成（未落盘）",
                Map.of(
                        "fileCount", files.length,
                        "category", meta.getCategory() != null ? meta.getCategory() : "batch",
                        "files", summaries));
    }

    @Operation(summary = "下载 CSV 审计报表附件", description = "演示 `application/octet-stream` 二进制附件响应与 `Content-Disposition` 下载文件名提取。", responses = {
            @ApiResponse(responseCode = "200", description = "报表文件流", headers = @Header(name = HttpHeaders.CONTENT_DISPOSITION, description = "附件下载文件名声明", schema = @Schema(type = "string", example = "attachment; filename=\"knife4j-api-audit-report.csv\"")), content = @Content(mediaType = MediaType.APPLICATION_OCTET_STREAM_VALUE, schema = @Schema(type = "string", format = "binary")))
    })
    @ApiOperationSupport(order = 3)
    @GetMapping(value = "/download/report", produces = MediaType.APPLICATION_OCTET_STREAM_VALUE)
    public ResponseEntity<byte[]> downloadReport() {
        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(REPORT_FILE_NAME).build().toString())
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(REPORT_CONTENT);
    }

    @Operation(summary = "获取状态徽章图片（PNG 内联预览）", description = "纯内存生成 `image/png` 渐变图标字节流（零外部字体或本地文件依赖），在调试面板点击「发送」即可直接体验图片响应内联预览。", responses = {
            @ApiResponse(responseCode = "200", description = "PNG 图像二进制流", content = @Content(mediaType = MediaType.IMAGE_PNG_VALUE, schema = @Schema(type = "string", format = "binary")))
    })
    @ApiOperationSupport(order = 4)
    @GetMapping(value = "/badge.png", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> previewBadgePng() {
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .body(DEMO_BADGE_PNG);
    }

    /**
     * Pure-Java RFC-2083 RGBA PNG generator (160x56 rounded blue badge with "N" mark)
     * so headless Alpine JRE containers never require native AWT/fontconfig packages.
     */
    private static byte[] buildStatusBadgePng() {
        final int width = 160;
        final int height = 56;
        try {
            ByteArrayOutputStream raw = new ByteArrayOutputStream();
            for (int y = 0; y < height; y++) {
                raw.write(0); // filter type None
                for (int x = 0; x < width; x++) {
                    boolean insideRounded = isInsideRoundedRect(x, y, width, height, 12);
                    if (!insideRounded) {
                        raw.write(new byte[]{0, 0, 0, 0});
                        continue;
                    }
                    // Smooth blue gradient background (#2563eb -> #1d4ed8)
                    double t = (x * 0.7 + y * 0.3) / (width * 0.7 + height * 0.3);
                    int r = (int) Math.round(37 * (1 - t) + 29 * t);
                    int g = (int) Math.round(99 * (1 - t) + 78 * t);
                    int b = (int) Math.round(235 * (1 - t) + 216 * t);

                    // Crisp white "N" monogram + right status bars
                    boolean isNLeft = (x >= 24 && x <= 29 && y >= 15 && y <= 41);
                    boolean isNRight = (x >= 44 && x <= 49 && y >= 15 && y <= 41);
                    double diagX = 26.5 + (y - 15) * (20.0 / 26.0);
                    boolean isNDiag = (y >= 15 && y <= 41 && Math.abs(x - diagX) <= 2.6);
                    boolean isTitleBar = (x >= 66 && x <= 134 && y >= 19 && y <= 25);
                    boolean isSubBar = (x >= 66 && x <= 114 && y >= 32 && y <= 37);

                    if (isNLeft || isNRight || isNDiag || isTitleBar) {
                        raw.write(new byte[]{(byte) 255, (byte) 255, (byte) 255, (byte) 255});
                    } else if (isSubBar) {
                        raw.write(new byte[]{(byte) 191, (byte) 219, (byte) 254, (byte) 255});
                    } else {
                        raw.write(new byte[]{(byte) r, (byte) g, (byte) b, (byte) 255});
                    }
                }
            }

            ByteArrayOutputStream png = new ByteArrayOutputStream();
            png.write(new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A});

            ByteArrayOutputStream ihdr = new ByteArrayOutputStream();
            DataOutputStream ihdrData = new DataOutputStream(ihdr);
            ihdrData.writeInt(width);
            ihdrData.writeInt(height);
            ihdrData.writeByte(8); // bit depth
            ihdrData.writeByte(6); // RGBA
            ihdrData.writeByte(0);
            ihdrData.writeByte(0);
            ihdrData.writeByte(0);
            writeChunk(png, "IHDR", ihdr.toByteArray());

            Deflater deflater = new Deflater(Deflater.DEFAULT_COMPRESSION);
            deflater.setInput(raw.toByteArray());
            deflater.finish();
            ByteArrayOutputStream compressed = new ByteArrayOutputStream();
            byte[] buf = new byte[1024];
            while (!deflater.finished()) {
                int len = deflater.deflate(buf);
                compressed.write(buf, 0, len);
            }
            deflater.end();
            writeChunk(png, "IDAT", compressed.toByteArray());
            writeChunk(png, "IEND", new byte[0]);
            return png.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to build badge PNG", ex);
        }
    }

    private static boolean isInsideRoundedRect(int x, int y, int w, int h, int radius) {
        int cx = x < radius ? radius : (x >= w - radius ? w - radius - 1 : x);
        int cy = y < radius ? radius : (y >= h - radius ? h - radius - 1 : y);
        int dx = x - cx;
        int dy = y - cy;
        return dx * dx + dy * dy <= radius * radius;
    }

    private static void writeChunk(ByteArrayOutputStream out, String type, byte[] data) throws IOException {
        byte[] typeBytes = type.getBytes(StandardCharsets.US_ASCII);
        DataOutputStream dos = new DataOutputStream(out);
        dos.writeInt(data.length);
        dos.write(typeBytes);
        dos.write(data);
        CRC32 crc = new CRC32();
        crc.update(typeBytes);
        crc.update(data);
        dos.writeInt((int) crc.getValue());
    }

    @Schema(description = "上传文件业务元数据")
    public static class UploadMetaDTO {

        @Schema(description = "文件用途说明", requiredMode = Schema.RequiredMode.REQUIRED, example = "2026 Q4 接口架构评审纪要")
        private String description;

        @Schema(description = "归档分类编码", example = "architecture-spec")
        private String category;

        @Schema(description = "是否公开可读", example = "true")
        private Boolean isPublic = Boolean.TRUE;

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public String getCategory() {
            return category;
        }

        public void setCategory(String category) {
            this.category = category;
        }

        public Boolean getIsPublic() {
            return isPublic;
        }

        public void setIsPublic(Boolean isPublic) {
            this.isPublic = isPublic;
        }
    }

    @Schema(description = "单文件 + JSON 元数据上传表单")
    static class SingleUploadForm {

        @Schema(description = "待上传文件二进制流", type = "string", format = "binary", requiredMode = Schema.RequiredMode.REQUIRED)
        public MultipartFile file;

        @Schema(description = "文件关联元数据（application/json）", requiredMode = Schema.RequiredMode.REQUIRED)
        public UploadMetaDTO meta;
    }

    @Schema(description = "批量多文件 + JSON 元数据上传表单")
    static class BatchUploadForm {

        @ArraySchema(schema = @Schema(type = "string", format = "binary", description = "待上传文件列表"), minItems = 1)
        public MultipartFile[] files;

        @Schema(description = "批次关联元数据（application/json）", requiredMode = Schema.RequiredMode.REQUIRED)
        public UploadMetaDTO meta;
    }
}
