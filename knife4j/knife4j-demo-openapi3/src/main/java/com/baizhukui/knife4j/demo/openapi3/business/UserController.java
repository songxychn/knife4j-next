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

import com.baizhukui.knife4j.demo.openapi3.business.model.AccountStatus;
import com.baizhukui.knife4j.demo.openapi3.business.model.DepartmentVO;
import com.baizhukui.knife4j.demo.openapi3.business.model.UserDetailVO;
import com.baizhukui.knife4j.demo.openapi3.business.model.UserPageQuery;
import com.baizhukui.knife4j.demo.openapi3.business.model.UserRole;
import com.baizhukui.knife4j.demo.openapi3.business.model.UserSaveRequest;
import com.baizhukui.knife4j.demo.openapi3.business.model.UserStatusPatchRequest;
import com.baizhukui.knife4j.demo.openapi3.model.ApiResult;
import com.baizhukui.knife4j.demo.openapi3.model.ErrorResponse;
import com.baizhukui.knife4j.demo.openapi3.model.PageResult;
import com.github.xiaoymin.knife4j.annotations.ApiOperationSupport;
import com.github.xiaoymin.knife4j.annotations.ApiSupport;
import io.swagger.v3.oas.annotations.Hidden;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Tag(name = "用户与组织管理", description = "标准 RESTful 资源增删改查、分页枚举筛选与多状态码响应示例")
@ApiSupport(order = 1, author = "Knife4j Team")
@RestController
@RequestMapping("/api/users")
public class UserController {

    private static final DepartmentVO INFRA_DEPT =
            new DepartmentVO("DEPT-INFRA-01", "基础架构研发部", "技术中心 / 云原生平台 / 基础架构研发部");
    private static final DepartmentVO SEC_DEPT =
            new DepartmentVO("DEPT-SEC-02", "平台安全与审计部", "技术中心 / 安全合规 / 平台安全与审计部");

    private static final List<UserDetailVO> SAMPLE_USERS = List.of(
            new UserDetailVO(
                    1001L,
                    "lin.zhou",
                    "周林",
                    "lin.zhou@example.com",
                    UserRole.ADMIN,
                    AccountStatus.ACTIVE,
                    INFRA_DEPT,
                    List.of("openapi", "spring-boot", "maintainer"),
                    "2026-12-09T21:15:00+08:00"),
            new UserDetailVO(
                    1002L,
                    "meng.su",
                    "苏檬",
                    "meng.su@example.com",
                    UserRole.DEVELOPER,
                    AccountStatus.ACTIVE,
                    INFRA_DEPT,
                    List.of("react", "typescript", "schema-engine"),
                    "2026-12-09T20:42:00+08:00"),
            new UserDetailVO(
                    1003L,
                    "hao.lu",
                    "陆昊",
                    "hao.lu@example.com",
                    UserRole.AUDITOR,
                    AccountStatus.LOCKED,
                    SEC_DEPT,
                    List.of("security", "compliance"),
                    "2026-12-08T17:30:00+08:00"));

    @Operation(summary = "分页检索用户列表", description = "支持通过 `@ParameterObject` 展开查询对象，按关键字、角色枚举和账号状态组合过滤，返回嵌套组织部门信息的用户分页列表。")
    @ApiOperationSupport(order = 1, author = "Knife4j Team")
    @GetMapping
    public ApiResult<PageResult<UserDetailVO>> page(@ParameterObject UserPageQuery query) {
        String kw = query.getKeyword() == null ? "" : query.getKeyword().trim().toLowerCase(Locale.ROOT);
        List<UserDetailVO> filtered = SAMPLE_USERS.stream()
                .filter(u -> kw.isEmpty()
                        || u.getUsername().toLowerCase(Locale.ROOT).contains(kw)
                        || u.getDisplayName().toLowerCase(Locale.ROOT).contains(kw)
                        || u.getEmail().toLowerCase(Locale.ROOT).contains(kw))
                .filter(u -> query.getRole() == null || u.getRole() == query.getRole())
                .filter(u -> query.getStatus() == null || u.getStatus() == query.getStatus())
                .toList();

        int pageNum = Math.max(1, query.getPageNum());
        int pageSize = Math.max(1, Math.min(query.getPageSize(), 50));
        int fromIndex = (int) Math.min(((long) pageNum - 1L) * pageSize, filtered.size());
        int toIndex = (int) Math.min((long) fromIndex + pageSize, filtered.size());
        return ApiResult.ok(new PageResult<>(pageNum, pageSize, filtered.size(), filtered.subList(fromIndex, toIndex)));
    }

    @Operation(summary = "根据 ID 查询用户详情", description = "输入预置 ID（如 `1001`、`1002`）返回完整档案；输入 `0` 或负数可触发 `404` 错误响应结构演示。", responses = {
            @ApiResponse(responseCode = "200", description = "查询成功", useReturnTypeSchema = true),
            @ApiResponse(responseCode = "404", description = "指定用户不存在", content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @ApiOperationSupport(order = 2, author = "Knife4j Team")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResult<UserDetailVO>> getById(
                                                           @Parameter(description = "用户唯一 ID（传 <= 0 可体验 404 响应）", example = "1001") @PathVariable Long id) {
        if (id == null || id <= 0) {
            throw new UserNotFoundException("未找到 ID 为 " + id + " 的用户档案");
        }
        UserDetailVO found = SAMPLE_USERS.stream()
                .filter(u -> u.getId().equals(id))
                .findFirst()
                .orElseGet(() -> new UserDetailVO(
                        id,
                        "demo.user." + id,
                        "演示用户 #" + id,
                        "user" + id + "@example.com",
                        UserRole.DEVELOPER,
                        AccountStatus.ACTIVE,
                        INFRA_DEPT,
                        List.of("demo"),
                        OffsetDateTime.now().toString()));
        return ResponseEntity.ok(ApiResult.ok(found));
    }

    @Operation(summary = "创建用户档案", description = "演示带多个 `@ExampleObject` 请求示例切换的创建接口。为保障公网在线演示环境纯净，服务端仅回显当次创建的标准化结构，不跨会话留存输入。")
    @ApiOperationSupport(order = 3, author = "Knife4j Team")
    @PostMapping
    public ApiResult<UserDetailVO> create(
                                          @io.swagger.v3.oas.annotations.parameters.RequestBody(description = "新用户档案信息", required = true, content = @Content(schema = @Schema(implementation = UserSaveRequest.class), examples = {
                                                  @ExampleObject(name = "研发工程师", summary = "创建常规研发账号", value = """
                                                          {
                                                            "username": "chen.xi",
                                                            "displayName": "陈曦",
                                                            "email": "chen.xi@example.com",
                                                            "role": "DEVELOPER",
                                                            "departmentCode": "DEPT-INFRA-01",
                                                            "tags": ["backend", "spring-boot-4"]
                                                          }
                                                          """),
                                                  @ExampleObject(name = "只读审计访客", summary = "创建外部只读审计账号", value = """
                                                          {
                                                            "username": "audit.guest",
                                                            "displayName": "外部审计员",
                                                            "email": "audit.guest@example.com",
                                                            "role": "VIEWER",
                                                            "departmentCode": "DEPT-SEC-02",
                                                            "tags": ["readonly", "external"]
                                                          }
                                                          """)
                                          })) @RequestBody UserSaveRequest request) {
        DepartmentVO dept = "DEPT-SEC-02".equalsIgnoreCase(request.getDepartmentCode()) ? SEC_DEPT : INFRA_DEPT;
        UserDetailVO created = new UserDetailVO(
                1009L,
                request.getUsername(),
                request.getDisplayName(),
                request.getEmail(),
                request.getRole() != null ? request.getRole() : UserRole.DEVELOPER,
                AccountStatus.ACTIVE,
                dept,
                request.getTags() != null ? request.getTags() : List.of("newly-created"),
                OffsetDateTime.now().toString());
        return ApiResult.ok("创建成功（无状态回显）", created);
    }

    @Operation(summary = "全量更新用户资料", description = "根据路径 ID 全量替换用户基础信息与角色标签。")
    @ApiOperationSupport(order = 4, author = "Knife4j Team")
    @PutMapping("/{id}")
    public ApiResult<UserDetailVO> update(
                                          @Parameter(description = "目标用户 ID", example = "1002") @PathVariable Long id,
                                          @RequestBody UserSaveRequest request) {
        DepartmentVO dept = "DEPT-SEC-02".equalsIgnoreCase(request.getDepartmentCode()) ? SEC_DEPT : INFRA_DEPT;
        UserDetailVO updated = new UserDetailVO(
                id,
                request.getUsername(),
                request.getDisplayName(),
                request.getEmail(),
                request.getRole() != null ? request.getRole() : UserRole.DEVELOPER,
                AccountStatus.ACTIVE,
                dept,
                request.getTags() != null ? request.getTags() : List.of(),
                OffsetDateTime.now().toString());
        return ApiResult.ok("更新成功", updated);
    }

    @Operation(summary = "局部变更账号状态", description = "演示 `PATCH` 方法对单一子资源（启用/风控锁定/归档状态）的幂等变更。")
    @ApiOperationSupport(order = 5, author = "Knife4j Team")
    @PatchMapping("/{id}/status")
    public ApiResult<Map<String, Object>> patchStatus(
                                                      @Parameter(description = "目标用户 ID", example = "1003") @PathVariable Long id,
                                                      @RequestBody UserStatusPatchRequest request) {
        AccountStatus target = request.getStatus() != null ? request.getStatus() : AccountStatus.ACTIVE;
        return ApiResult.ok(
                "账号状态已更新",
                Map.of(
                        "id", id,
                        "newStatus", target,
                        "reason", request.getReason() != null ? request.getReason() : "",
                        "updatedAt", OffsetDateTime.now().toString()));
    }

    @Operation(summary = "归档并移除用户", description = "演示 `DELETE` 操作并返回归档回执摘要。")
    @ApiOperationSupport(order = 6, author = "Knife4j Team")
    @DeleteMapping("/{id}")
    public ApiResult<Map<String, Object>> delete(
                                                 @Parameter(description = "待移除的用户 ID", example = "1003") @PathVariable Long id) {
        return ApiResult.ok(
                "用户已归档移除",
                Map.of(
                        "deletedId", id,
                        "archived", true,
                        "deletedAt", OffsetDateTime.now().toString()));
    }

    @Hidden
    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleUserNotFound(UserNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorResponse("USER_NOT_FOUND", ex.getMessage()));
    }

    private static final class UserNotFoundException extends RuntimeException {

        private UserNotFoundException(String message) {
            super(message);
        }
    }
}
