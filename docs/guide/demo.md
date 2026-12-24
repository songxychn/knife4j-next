---
title: Demo 预览
---

# Demo 预览

knife4j-next 提供两个并列的 demo 工程，分别覆盖两条独立的 UI 产物线。可以在线直接体验，也可以拷回本地二次改造。

## 在线预览

| Demo | 后端 | UI 产物 | 在线地址 |
| --- | --- | --- | --- |
| `knife4j-demo-openapi3` | Spring Boot 4.x + springdoc + `knife4j-openapi3-boot4-spring-boot-starter` | React（`knife4j-openapi3-ui`） | [https://openapi3.demo.knife4jnext.com/doc.html](https://openapi3.demo.knife4jnext.com/doc.html) |
| `knife4j-demo-openapi2` | Spring Boot 2.7 + springfox 2.10.5 + `knife4j-openapi2-spring-boot-starter` | Vue 3（`knife4j-openapi2-ui`） | [https://openapi2.demo.knife4jnext.com/doc.html](https://openapi2.demo.knife4jnext.com/doc.html) |

Demo 镜像由正式 Java Release 核验后通过 `.github/workflows/deploy-demo.yml` 构建并推送版本标签、`latest` 与 `demo`。建议打开比对 OpenAPI 3 主线和 OpenAPI 2 兼容维护线在 UI 上的差异。

如果访问失败，优先在本地跑一遍，避免把预览环境问题当成功能问题。

## `knife4j-demo-openapi3`（OpenAPI 3 主线）

### 工程位置

- 模块路径：`knife4j/knife4j-demo-openapi3`
- 主类：`com.baizhukui.knife4j.demo.openapi3.DemoApplication`
- OpenAPI 与安全方案配置：`com.baizhukui.knife4j.demo.openapi3.config.OpenApiConfig`
- 三组业务与特性包：
  - `com.baizhukui.knife4j.demo.openapi3.business.*`（`1. 核心业务示例`）
  - `com.baizhukui.knife4j.demo.openapi3.capabilities.*`（`2. 鉴权、流式与文件`）
  - `com.baizhukui.knife4j.demo.openapi3.extensions.*`（`3. 参数校验与扩展特性`）
- 通用响应模型：`com.baizhukui.knife4j.demo.openapi3.model.*`
- 内置附加 Markdown 文档：`src/main/resources/markdown/*.md`

### 技术栈

| 组件 | 版本 | 说明 |
| --- | --- | --- |
| Spring Boot | `4.1.3` | 当前源码通过 Boot BOM 显式声明；自 `5.9.2` 起由 `4.1.2` 升级为 `4.1.3` |
| Jackson | 2：`2.22.4`；3：`3.1.8` | 当前源码优先导入两条 Jackson BOM |
| knife4j starter | `knife4j-openapi3-boot4-spring-boot-starter` | 本仓库 `5.10.0` |
| JDK | 17 | Dockerfile base image `eclipse-temurin:17-jre-alpine` |
| springdoc-openapi | `3.1.1` | 由 starter 管理（自 `5.9.2` 起由 `3.0.3` 升级为 `3.1.1`） |

Jackson 修复自 `5.7.10` 起提供，`5.9.2` 进一步将 Boot4 线升级至 Spring Boot `4.1.3` 与 springdoc `3.1.1`。`5.7.9` 及更早 Maven 包不包含这些 Jackson 修复。

### 展示了什么

示例按 `springdoc.group-configs` 拆分为 3 个独立分组，覆盖 OpenAPI 3（`io.swagger.v3.oas.annotations.*`）与 Knife4j 增强注解的典型组合：

- **多模块分组与附加文档**：`1. 核心业务示例`、`2. 鉴权、流式与文件`、`3. 参数校验与扩展特性` 三组切换，配合 `@ApiSupport` / `@ApiOperationSupport` 排序与 `knife4j.documents` 侧边栏 Markdown 指南
- **多层嵌套与递归 Schema**：统一泛型响应 `ApiResult<T>`、分页查询对象 `@ParameterObject`、三层嵌套订单模型、自引用类目树、多请求示例 `@ExampleObject` 与多状态码文档
- **鉴权与上下文回显闭环**：`BearerAuth`（JWT）与 `ApiKeyHeader`（`X-API-Key`）声明、演示令牌签发（配合调试页 JSONPath 响应提取）及请求头/Query/Cookie 脱敏回显校验
- **流式响应与二进制传输**：`text/event-stream` 定时心跳流与模拟 AI 增量对话流、`multipart/form-data` 文件 + JSON 元数据混合上传、附件报表下载及内存动态 PNG 图片响应内联预览
- **服务端校验扩展**：Validation Groups 按分组推导差异化必填集合（`x-validation-groups`）与 Bean Validation 字段约束自动推导（`x-field-constraints`）

建议作为接入 knife4j-next 的**基线模板**。

### 快速运行

源码构建需要 Maven、对应 JDK 与稳定 Bun（见[兼容矩阵](../reference/compatibility)）。仓库主工程没有 Maven wrapper，以下命令从仓库根目录开始；Maven 运行方式先安装 reactor 依赖，再仅启动 Demo 模块。

::: code-group

```bash [IDE]
# 1. 打开仓库根目录，让 IDE 识别 Maven 多模块
# 2. 运行 com.baizhukui.knife4j.demo.openapi3.DemoApplication
# 3. 浏览器打开 http://localhost:8080/doc.html
```

```bash [Maven]
cd knife4j
mvn -pl knife4j-demo-openapi3 -am install -DskipTests
mvn -pl knife4j-demo-openapi3 spring-boot:run
# 浏览器打开 http://localhost:8080/doc.html
```

```bash [打包后运行]
cd knife4j
mvn -pl knife4j-demo-openapi3 -am package -DskipTests
java -jar knife4j-demo-openapi3/target/knife4j-demo-openapi3-*.jar
```

```bash [Docker]
docker run --rm -p 8080:8080 \
  ghcr.io/songxychn/knife4j-next/knife4j-next-demo-openapi3:latest
```

:::

### 访问入口

| 入口 | 说明 |
| --- | --- |
| `http://localhost:8080/` | 重定向到 `/doc.html`（由 `RootRedirectController` 提供） |
| `http://localhost:8080/doc.html` | Knife4j UI（React 前端） |
| `http://localhost:8080/v3/api-docs` | 原始 OpenAPI JSON |
| `http://localhost:8080/swagger-ui.html` | springdoc 默认 Swagger UI（可对比） |

## `knife4j-demo-openapi2`（OpenAPI 2 兼容维护线）

### 工程位置

- 模块路径：`knife4j/knife4j-demo-openapi2`
- 主类：`com.baizhukui.knife4j.demo.openapi2.DemoApplication`
- Controller：`com.baizhukui.knife4j.demo.openapi2.UserController`、`UploadController`
- DTO：`com.baizhukui.knife4j.demo.openapi2.dto.*`

### 技术栈

| 组件 | 版本 | 说明 |
| --- | --- | --- |
| Spring Boot | `2.7.18` | 由根 pom `knife4j-spring-boot.version` 管理 |
| knife4j starter | `knife4j-openapi2-spring-boot-starter` | 本仓库 `5.10.0` |
| JDK | 8 | Dockerfile base image `eclipse-temurin:8-jre-alpine` |
| springfox | `2.10.5` | Swagger 2 注解解析 |

### 展示了什么

覆盖 OpenAPI 2 / Swagger 2 的核心使用场景（范围精简，不重复 OpenAPI 3 demo 中的 issue 复现内容）：

- `@Api` / `@ApiOperation` / `@ApiImplicitParam` 描述接口与参数
- `@ApiModel` / `@ApiModelProperty` 描述 DTO 字段
- 分页、CRUD、路径参数、请求体参数组合
- `multipart/form-data` 文件上传

> OpenAPI 2 是兼容维护线，**不接受新功能扩张**。如果你需要 OAuth2 弹窗授权、新的 Markdown 特性、导出能力等，建议迁移到 OpenAPI 3 主线。

### 快速运行

源码构建需要 Maven、对应 JDK 与稳定 Bun（见[兼容矩阵](../reference/compatibility)）。仓库主工程没有 Maven wrapper，以下命令从仓库根目录开始；Maven 运行方式先安装 reactor 依赖，再仅启动 Demo 模块。

::: code-group

```bash [IDE]
# 1. 打开仓库根目录，让 IDE 识别 Maven 多模块
# 2. 运行 com.baizhukui.knife4j.demo.openapi2.DemoApplication
# 3. 浏览器打开 http://localhost:8081/doc.html
```

```bash [Maven]
cd knife4j
mvn -pl knife4j-demo-openapi2 -am install -DskipTests
mvn -pl knife4j-demo-openapi2 spring-boot:run
# 浏览器打开 http://localhost:8081/doc.html
```

```bash [打包后运行]
cd knife4j
mvn -pl knife4j-demo-openapi2 -am package -DskipTests
java -jar knife4j-demo-openapi2/target/knife4j-demo-openapi2-*.jar
```

```bash [Docker]
docker run --rm -p 8081:8081 \
  ghcr.io/songxychn/knife4j-next/knife4j-next-demo-openapi2:latest
```

:::

### 访问入口

| 入口 | 说明 |
| --- | --- |
| `http://localhost:8081/` | 重定向到 `/doc.html`（由 `RootRedirectController` 提供） |
| `http://localhost:8081/doc.html` | Knife4j UI（Vue 3 前端） |
| `http://localhost:8081/v2/api-docs` | 原始 Swagger 2 JSON |
| `http://localhost:8081/swagger-resources` | knife4j / Vue 3 UI 依赖的分组列表端点 |

## 镜像发布

正式 `.github/workflows/release.yml` 会先核验发布 tag、Maven Central 公开制品与已经发布的 GitHub Release，再调用 `.github/workflows/deploy-demo.yml`，通过 matrix 构建并推送两个 demo 镜像。Demo 不再独立响应 `v*` tag；手工恢复必须显式填写当前 latest release 的 tag，旧版本不能回滚 `latest`：

- `ghcr.io/songxychn/knife4j-next/knife4j-next-demo-openapi3:latest`
- `ghcr.io/songxychn/knife4j-next/knife4j-next-demo-openapi2:latest`

官方在线预览站点结合 `watchtower` 做自动升级。

## 拿来改的最小清单

如果你想拷贝某个 demo 做自己的工程：

1. 选择和你后端栈匹配的目录：`knife4j/knife4j-demo-openapi3`（OpenAPI 3 + Boot 4）或 `knife4j/knife4j-demo-openapi2`（OpenAPI 2 + Boot 2）。
2. 改 `pom.xml` 的 `groupId`/`artifactId`/`name`。
3. 替换 package 命名空间为你的项目命名空间。
4. 按需调整 `application.yml`（OpenAPI 3 调 `springdoc.group-configs.packages-to-scan`，OpenAPI 2 调 `Docket` 中的 `basePackage`）。
5. 保留 `knife4j.enable: true` 以启用 knife4j 增强。

更详细的接入说明见 [快速开始](./getting-started)。
