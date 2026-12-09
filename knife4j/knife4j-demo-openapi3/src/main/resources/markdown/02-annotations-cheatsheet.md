# 常用注解与配置速查

本示例工程全部基于标准 `io.swagger.v3.oas.annotations.*` 与少量 `com.github.xiaoymin.knife4j.annotations.*` 增强注解构建，可直接作为 Spring Boot 3 / 4 项目接入模板。

## 注解对照表

| 场景 | 推荐注解 | 示例用法 |
| --- | --- | --- |
| 接口分组标题与排序 | `@Tag` + `@ApiSupport` | `@Tag(name = "用户与组织管理")` + `@ApiSupport(order = 1, author = "Team")` |
| 接口摘要、说明与排序 | `@Operation` + `@ApiOperationSupport` | `@Operation(summary = "创建用户")` + `@ApiOperationSupport(order = 3)` |
| GET 查询对象展开 | `@ParameterObject` | `public ApiResult<PageResult<UserVO>> page(@ParameterObject UserPageQuery query)` |
| 模型与字段描述 | `@Schema` | `@Schema(description = "结算币种", example = "CNY")` |
| 接口级鉴权声明 | `@SecurityRequirement` | `@SecurityRequirement(name = "BearerAuth")` |
| 分组校验必填推导 | `@ApiOperationSupport(validationGroups = ...)` | `@ApiOperationSupport(validationGroups = {Create.class})` |
| 文件 + JSON 混合上传 | `@Encoding` | `@Encoding(name = "meta", contentType = "application/json")` |

## 多分组推荐配置（`application.yml`）

```yaml
knife4j:
  enable: true
  setting:
    language: zh_cn

springdoc:
  group-configs:
    - group: business
      display-name: "1. 核心业务示例"
      packages-to-scan:
        - com.example.app.business
```
