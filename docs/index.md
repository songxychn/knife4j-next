---
layout: home

hero:
  name: Knife4j Next
  text: 更现代的 Knife4j
  tagline: 延续熟悉的 doc.html 接入方式，持续修复 Spring Boot 2.7 / 3.x / 4.x 的兼容性。这是 Knife4j 的社区维护 fork。
  image:
    src: /knife4j-next-mark.svg
    alt: Knife4j Next
  actions:
    - theme: brand
      text: 快速开始
      link: /guide/getting-started
    - theme: alt
      text: 从 upstream 迁移
      link: /guide/migration
    - theme: alt
      text: GitHub
      link: https://github.com/songxychn/knife4j-next

features:
  - title: 保持 doc.html 使用习惯
    details: Maven groupId 切到 com.baizhukui 即可替换原依赖，/doc.html、/v2/api-docs、/v3/api-docs 入口保持不变。
    link: /guide/migration
    linkText: 迁移指引
  - title: Spring Boot 2.7、3.4、3.5、4.1 都跑过
    details: 13 个 smoke 模块覆盖 Boot 2.7.18 的 OAS2/OAS3/WebFlux/独立聚合、Boot 3.4.x/3.5.x Jakarta/Gateway WebFlux/Server Web MVC/WebFlux/独立聚合、Boot 4.1.3 WebMVC/Gateway/独立聚合组合。
    link: /reference/compatibility
    linkText: 兼容矩阵
  - title: React + Vite 新前端
    details: knife4j-openapi3-ui webjar 已集成 React 前端，支持国际化、类型感知参数输入、OAuth2 四种 flow 的基础鉴权调试、响应复制/下载等。
    link: /release-notes/
    linkText: 发布说明
  - title: OpenAPI 3.1 契约
    details: 5.10.0 对 OpenAPI 3.1.x 使用同一 JSON Schema 2020-12、受控外部资源、调试诊断与可移植交付契约，并公开已知限制。
    link: /guide/openapi31
    linkText: 支持与迁移
  - title: OpenAPI 3.2 消费
    details: 5.10.0 可按 3.2 语义消费合法文档，不降级成 3.1；不能把 springdoc 3.0/3.1 输出改版本号冒充 3.2 生成。
    link: /guide/openapi32
    linkText: 支持矩阵
  - title: Gateway 与多服务聚合
    details: Gateway starter 覆盖 Boot 3.x WebFlux / Server Web MVC 与 Boot 4.x WebFlux，支持 DISCOVER / MANUAL 两种策略；aggregation starter 覆盖 Boot 2.x、3.x、4.x，提供 disk / cloud / nacos / eureka / polaris 五种聚合模式。
    link: /guide/gateway
    linkText: 网关接入
---

::: tip Knife4x 0.13.0 · Go 与 Rust
在 Go 或 Rust 服务中嵌入同一套 OpenAPI 3 文档与调试 UI。Go 提供标准库 Handler，Rust 提供框架无关核心和可选 Axum 适配。[Go 接入](/knife4x/) · [Rust 接入](/knife4x/rust)。
:::

## 这是 Knife4j 的 fork，不是重写

`knife4j-next` 是 [`xiaoymin/knife4j`](https://github.com/xiaoymin/knife4j) 的社区维护分支。

- 保留 `com.github.xiaoymin.knife4j.*` Java 包名，不做重命名。
- 保留 `doc.html` / `v2/api-docs` / `v3/api-docs` 访问入口。
- 保留 `@ApiOperationSupport`、`@ApiSupport`、`knife4j.*` 等全部既有注解与配置键。
- 只改 `groupId`：`com.github.xiaoymin` → `com.baizhukui`，其余业务代码不用动。

## 60 秒上手

默认推荐 **Spring Boot 4.x**：

```xml
<dependency>
    <groupId>com.baizhukui</groupId>
    <artifactId>knife4j-openapi3-boot4-spring-boot-starter</artifactId>
    <version>5.10.0</version>
</dependency>
```

仍在 **Spring Boot 3.x** 时：

```xml
<dependency>
    <groupId>com.baizhukui</groupId>
    <artifactId>knife4j-openapi3-jakarta-spring-boot-starter</artifactId>
    <version>5.10.0</version>
</dependency>
```

Spring Boot 2.x / Gateway / 独立聚合等场景，将 `artifactId` 换成对应 starter，见 [快速开始](/guide/getting-started)。

最小配置（使用 springdoc 默认 `/v3/api-docs` 和 `/swagger-ui.html`）：

```yaml
knife4j:
  enable: true
```

`knife4j.setting.language` 默认就是 `zh_cn`；`springdoc.swagger-ui.path` 和 `springdoc.api-docs.path`
也沿用 springdoc 默认值即可。真实项目可按需补充 `springdoc.packages-to-scan`、`paths-to-match`
或 `swagger-ui.tags-sorter` 等扫描与排序配置。

启动应用后访问 `http://localhost:8080/doc.html`。完整流程见 [快速开始](/guide/getting-started)。

## 5.10.0 版本亮点

Java `5.10.0` 与 Knife4x Go / Rust `0.13.0` 为共享 OpenAPI 3 React UI 新增深浅外观模式切换（跟随系统 / 浅色 / 深色）与 5 套无障碍主题色预设（兼容严格 CSP 无闪烁启动），离线 Markdown 文档导出新增两级标题序号，并将前端源码构建工具链升级至 Bun `1.5.x`。详见[发布说明](/release-notes/)。

## 5.9.5 版本亮点

Java `5.9.5` 与 Knife4x Go / Rust `0.12.5` 同步优化共享 OpenAPI 3 React UI：刷新或切换多页签时自动展开左侧祖先分组并滚动定位、加深当前接口与所属分组标题的三级高亮对比度，并保留含中文/空格分组下的多页签子页签与调试区折叠/子页签状态。详见[发布说明](/release-notes/)。

## 5.9.4 版本亮点

Java `5.9.4` 修复 `@ApiSupport` 未显式指定 `order` 时写入 `Integer.MAX_VALUE` 默认哨兵的问题；配套 Knife4x Go / Rust `0.12.4` 同步共享 React UI，忽略旧版 `x-order` 默认哨兵、支持 `x-order` 平局回退 `sorter` 与个性化设置单维度显式覆盖，并保留 OpenAPI 3.2 资源图入口文档对象键顺序。详见[发布说明](/release-notes/)。

## 5.9.3 版本亮点

Java `5.9.3` 与 Knife4x Go / Rust `0.12.3` 完成 OpenAPI 3 React UI 的现代浅色视觉重构、顶部胶囊模式栏与短耗时解析提示降噪，同时将 Java OAS2 Vue 3 兼容 UI（含 Ace 代码编辑器）对齐至同一套现代浅色设计体系，并升级 OpenAPI 3 三分组演示工程。详见[发布说明](/release-notes/)。

## 5.9.2 版本亮点

Java `5.9.2` 将 Boot 4 线升级至 Spring Boot `4.1.3` 与 `springdoc-openapi 3.1.1` 并收敛 starter 传递依赖排除；配套 Knife4x Go / Rust `0.12.2` 同步共享 React UI 的 OpenAPI 3.0 查询对象参数展开序列化、必填确认发送与非请求体 `binary` 参数类型展示对齐。详见[发布说明](/release-notes/)。

## 5.9.1 版本亮点

Java `5.9.1` 与 Knife4x Go / Rust `0.12.1` 为 OpenAPI 3 文档静态资源启用内容哈希以防升级后新旧缓存混用，明确排序配置说明；Java OAS2 Vue 3 UI 对齐上游 Vue 2 兼容行为，修复 Markdown 代码块转义并改为按需加载 Mermaid。详见[发布说明](/release-notes/)。

## 5.9.0 版本亮点

Java `5.9.0` 与 Knife4x Go `v0.11.0` 在 OpenAPI 3 调试页支持从响应中提取参数供后续请求使用，可折叠和调整请求与响应区域，并可直接查看已继承的全局参数。详见[发布说明](/release-notes/)。

## 5.8.5 版本亮点

Java `5.8.5` 与 Knife4x Go `v0.10.2` 补齐 OpenAPI 3 接口文档的请求参数标题展示。声明了 Schema `title` 的参数会在参数名下显示标题，详细说明仍位于说明列。详见[发布说明](/release-notes/)。

## 5.8.4 版本亮点

Java `5.8.4` 修复文档 Basic Auth、Jackson 依赖、OAS3 定制器和 CORS。Knife4x Go `v0.10.1` 同步共享 React UI，在 JSON 字段名下显示 Schema 属性标题，并统一文档 URL 校验。详见[发布说明](/release-notes/)。

## 5.8.2 版本亮点

Java `5.8.2` / Go `v0.9.2` 改善窄屏导航、按需加载、键盘与标签语义，修复数组自动示例与响应类型标签。Java/Go、浏览器与 OpenAPI 支持边界沿用上一版，详见[发布说明](/release-notes/)。

## 5.8.1 版本亮点

Java `5.8.1` / Go `v0.9.1` 修复 Schema 跨文档引用与正则诊断、Markdown 路由及导出，改善布局与保存反馈。Java/Go、浏览器与 OpenAPI 支持边界沿用上一版，详见[发布说明](/release-notes/)。

## 5.8.0 版本亮点

`5.8.0` 新增完整单接口 Markdown 复制和 OAS3 WebMVC 启动摘要，修复 Schema 示例生成与 MVC Gateway 发现刷新；配套 Go `v0.9.0` 同步共享 UI。Schema Worker 部署与 Node 26 源码构建要求见[发布说明](/release-notes/)。

- **OAS3 浏览器**：Chrome/Edge 112、Firefox 116、Safari/iOS Safari 17 起
- **OAS2 浏览器**：Chrome/Edge 117、Firefox 119、Safari/iOS Safari 17.4 起
- 浏览器下限沿用 Java `5.7.9` / Go `v0.8.8`；Java 8/17、Go 1.22 与 OpenAPI 支持范围不变，升级前查阅[兼容矩阵](/reference/compatibility#浏览器基线)

完整更新列表见 [发布说明](/release-notes/)。

::: warning 关于新前端覆盖范围
能力基线是 upstream Vue2。Vue3 与 React 都是维护者重写，各自可能漏掉 Vue2 能力。React 已读取部分 `knife4j.setting.*`（含自定义 Footer、接口变化提示、请求参数缓存、声明式响应后变量提取与后端注入的自定义首页 Markdown）；任意 JS 版 afterScript（`ke.*`）与调试后刷新变量不在 React 覆盖范围内。三端都没有独立的 Postman Collection 导出器，请使用 OpenAPI 复制/下载。切换前端前先查阅 [功能概览](/guide/features) 与 [配置参考](/reference/configuration)。`home-custom-path` 仍由后端读取，不是前端读取文件的入口。`knife4j-openapi2-ui` 由本仓库 `front/vue3` 构建，处于 OAS2 兼容维护状态。
:::

## 文档导航

**上手**

- [产品介绍](/guide/introduction)：这个 fork 的定位、与 upstream 的对照表
- [快速开始](/guide/getting-started)：Spring Boot 2.x / 3.x / 4.x 完整接入
- [迁移指引](/guide/migration)：从 `com.github.xiaoymin` 切到 `com.baizhukui`
- [OpenAPI 3.1 支持与迁移](/guide/openapi31)：3.1.x 矩阵、JSON Schema 方言、安全边界、迁移示例与有效夹具
- [Demo 预览](/guide/demo)：`knife4j-demo-openapi3`（OpenAPI 3）与 `knife4j-demo-openapi2`（OpenAPI 2）两条线的本地跑 / Docker Compose
- [常见问题](/guide/faq)：doc.html 404、生产环境禁用、Nginx 反向代理、React 配置不生效

**组件**

- [Gateway 聚合](/guide/gateway)：Spring Cloud Gateway + knife4j-gateway-starter
- [Aggregation 聚合](/guide/aggregation)：disk / cloud / nacos / eureka / polaris
- [WebFlux 方案](/guide/webflux)：当前 fork 中的 webflux 实际情况与替代路径

**参考**

- [兼容矩阵](/reference/compatibility)：Java、Spring、Boot、springdoc 基线
- [版本参考表](/reference/version-ref)：Boot 版本如何选 knife4j 版本
- [模块说明](/reference/modules)：Maven 模块的职责与选择决策
- [配置参考](/reference/configuration)：全部 `knife4j.*` YAML 选项
- [注解速查](/reference/annotations)：Springfox 专有 vs 通用注解

**其他**

- [GitHub Issues](https://github.com/songxychn/knife4j-next/issues)：任务跟踪与反馈入口
- [发布说明](/release-notes/)：版本更新记录
