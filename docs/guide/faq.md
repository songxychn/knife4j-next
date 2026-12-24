---
title: 常见问题
---

# 常见问题（FAQ）

## 关于本 fork

### 和 upstream knife4j 是什么关系

`knife4j-next` 是 [`xiaoymin/knife4j`](https://github.com/xiaoymin/knife4j) 的社区维护 fork。迁移时必须把 Maven `groupId` 从 `com.github.xiaoymin` 改为 `com.baizhukui`；项目优先保留既有 starter、Java 包名、`knife4j.*` 配置与 `/doc.html` 等外部契约，但不会承诺所有版本、前端能力和非规范输入都与 upstream 完全一致。详见 [维护政策](https://github.com/songxychn/knife4j-next/blob/master/MAINTENANCE.md) 和 [产品介绍](./introduction)。

### 如何从 `com.github.xiaoymin` 切到 `com.baizhukui`

改 Maven 依赖 `groupId`，业务代码不动。详见 [迁移指引](./migration)。

### 可以回滚到 upstream 吗

可以。`com.github.xiaoymin:knife4j-*` 在 Maven Central 仍在，业务代码从未修改，只需在 `pom.xml` 里把坐标改回去。

### upstream 文档还有效吗

**大多数情况仍然有效**。upstream 文档 <https://doc.xiaominfo.com/> 上关于 `@ApiOperationSupport`、`knife4j.*` 配置、UI 行为的内容，本 fork 保持兼容。使用时需要注意以下边界：

1. 版本发布节奏：upstream 最后一个 Maven Central 发布版本是 `4.5.0`（2024-01-08），fork 是 `5.10.0`（采用独立 SemVer 版本号）；fork 包含已确认并合入的兼容/安全修复和 React 新前端。
2. 新前端覆盖范围：能力基线是 upstream Vue2，不是本仓库的 Vue3 重写。Vue3（`front/vue3` / `knife4j-openapi2-ui`）与 React（`front/ui-react` / `knife4j-openapi3-ui`）都是维护者重写，各自可能漏掉 Vue2 能力。React 已补齐或重做 OAuth2、接口变化提示（NEW / 变化标记，UX 不同于 Vue2 小蓝点）、请求参数缓存、离线导出、自定义 Markdown 文档、自定义 Footer，以及受 `enable-after-script` 控制的声明式响应提取（不执行任意 JavaScript，不兼容旧 `ke.*` 脚本）。Vue2 / Vue3 仍有、React 尚未覆盖的典型能力是任意 JS 版 afterScript 与调试后刷新变量（`enable-reload-cache-parameter`）。三端都没有独立的 Postman Collection 导出器，真实能力是 OpenAPI 复制/下载（React 另外支持 YAML 与单接口闭包）。Vue3 相对 Vue2 的网关路由头拼写（`knife4j-gateway-request`）与 Tag 名称搜索展开回归已在本仓库修复。详见下文 [React 配置不生效](#react-setting-not-effective) 和 [功能概览](./features)。
3. Spring Security 注解展示：upstream 与本 fork 的实现都只位于 `knife4j-openapi2-spring-boot-starter`（OAS2 / Springfox）；OAS3 / springdoc 系列 starter 不会自动追加这些注解。详见 [Spring Security 注解展示](./features#spring-security-注解展示)。

### 本 fork 相比 upstream 多了哪些修复

下表按版本记录发布范围。Java `5.10.0` 的 OpenAPI 3.1 / 3.2 契约及其限制见
[OpenAPI 3.1 支持与迁移](./openapi31) 和 [OpenAPI 3.2 支持矩阵](./openapi32)。

| 版本 | 修复/新增内容 | 对应 upstream issue |
| --- | --- | --- |
| `5.10.0` | OAS3 React UI 新增深浅外观模式切换（跟随系统 / 浅色 / 深色）与 5 套无障碍主题色预设，离线 Markdown 导出支持两级标题序号，前端源码构建工具链升级至 Bun 1.5.x | — |
| `5.9.5` | OAS3 React UI 侧边栏分组自动展开与滚动定位、加深当前接口与所属分组三级高亮对比度，并保留多页签子页签及接口调试页请求/响应区状态 | — |
| `5.9.4` | `@ApiSupport` 未显式指定 `order` 时过滤 `Integer.MAX_VALUE` 默认哨兵；OAS3 React UI 忽略旧版哨兵、`x-order` 平局回退 `sorter`、支持个性化设置显式覆盖，并保留 OAS 3.2 资源图入口文档对象键顺序 | — |
| `5.9.3` | OAS3 React UI 与 OAS2 Vue3 UI 现代浅色视觉统一、顶部胶囊模式栏与短耗时解析提示降噪；升级 OpenAPI 3 三分组示例工程 | — |
| `5.9.2` | Boot4 升级至 Boot 4.1.3 / springdoc 3.1.1 并收敛传递依赖；OAS 3.0 查询对象参数展开与非请求体 binary 类型展示对齐 | — |
| `5.9.1` | OAS3 静态资源内容哈希与排序说明澄清；OAS2 Vue3 对齐 Vue2 兼容行为、Markdown 修复与按需加载 Mermaid | — |
| `5.9.0` | OAS3 声明式响应提取、调试布局和全局参数交互 | — |
| `5.8.5` | OAS3 接口文档的请求参数表显示 Schema 标题 | — |
| `5.8.4` | Java 文档鉴权和 starter 修复、OAS3 Schema 属性标题显示 | — |
| `5.8.3` | Polaris 启动条件、地址读取及匿名发现修复；源码构建切换 Bun | — |
| `5.8.2` | 窄屏导航、按需加载、键盘与标签语义、数组示例及响应类型标签修复 | — |
| `5.8.1` | Schema 跨文档引用与正则诊断、Markdown 路由及导出修复，布局与保存反馈改善 | — |
| `5.8.0` | Markdown 复制、OAS3 WebMVC 启动摘要、Schema 与 MVC Gateway 修复；源码构建要求 Node 26 | — |
| `5.7.10` | Boot4/Jackson 修补、Schema 示例生成修复及 OAS2/构建链依赖维护；Demo 专用修补不传递至 Boot2 starter | — |
| `5.7.9` | 前端维护与 JSONPath / Markdown / Schema 解析修复；两条 UI 浏览器下限提高 | — |
| `5.7.8` | springdoc 2.9.1 / Boot BOM、Schema 展示与 WebJar 构建修复；Boot3 生成器下限调整 | — |
| `5.7.7` | 依赖维护：Java 依赖更新、React Router 7 / Vite 8 / React 19 / Ant Design 6 迁移、外部资源面板适配与 WebJar 打包修复 | — |
| `5.7.6` | 补丁修复：调试页 JavaScript 格式化保真、JSON/XML 词法保真、表单快照合并与状态恢复 | — |
| `5.7.5` | 补丁修复：统一 JSON 示例与预览层级折叠，含请求预览词法保真与空容器折叠 | — |
| `5.7.4` | 补丁修复：OAS 3.2 标签 Tooltip 重复名称、Schema 元校验错误定位、普通 JSON 示例默认展示与调试 JSON 响应折叠 | — |
| `5.7.3` | 补丁修复：OAS 3.2 标签菜单重复名称、首页服务地址明细默认折叠、窄窗口首页统计卡片与外壳横向溢出 | — |
| `5.7.2` | 补丁修复：Vue3 网关路由头拼写与 Tag 名称搜索展开，并按 Vue2 基线澄清文档缺口 | — |
| `5.7.1` | 补丁修复：OAS 3.1 SchemaEngine 元校验失败后再次评估不再错误放行 | — |
| `5.7.0` | 次版本：OpenAPI 3.2.x 文档消费（独立解析、调试、导出与变化跟踪），调试页 Server 解析详情默认收起 | — |
| `5.6.1` | 补丁修复：OAS 3.1 非 ASCII 分组名下入口文档自引用 `$ref` 与 retrieval URI 身份对齐 | — |
| `5.6.0` | 次版本：浏览器登录会话调试、枚举输入过滤、目录分组吸顶与 Schema 根节点标签修复 | — |
| `5.5.0` | 次版本：OAS 3.1 / JSON Schema 2020-12、受控跨文档资源、示例与调试诊断、可移植/离线导出和变化提示；修复长类型名展示与聚合 Host 端口 | — |
| `5.4.0` | 次版本：页签左右关闭、响应状态概要、本地数据安全清理、单接口 OpenAPI 3.0.x 下载与接口变化提示 | — |
| `5.3.3` | 补丁修复：开启动态参数后，urlencoded / multipart Body 支持添加文档未声明的文本字段 | — |
| `5.3.2` | 补丁修复：恢复 OAS3 离线 HTML、DOC、DOCX 与整篇 Markdown 中的请求示例和响应示例 | — |
| `5.3.1` | 补丁修复：Word 导出两级大纲与原生编号、跨格式离线文档内容契约，以及请求参数批量选择 | — |
| `5.3.0` | 次版本：支持应用级与分组级两级请求参数，并将请求参数、Cookie 会话、OpenAPI 鉴权拆分为独立页面 | — |
| `5.2.4` | 补丁修复：宽屏固定页面布局与区域滚动，窄屏保留 document 滚动回退 | — |
| `5.2.3` | 补丁修复：独立聚合场景补齐并限制 `knife4j-gateway-request` 路由头发送范围，避免下游 api-docs 404 | — |
| `5.2.2` | 补丁修复：数组枚举多选与查询参数序列化、集合请求体分组校验、JSON example 原生类型，以及移除非规范 `extensions` 包装兼容 | — |
| `5.2.1` | 补丁修复：修复 JSON/XML 调试编辑器运行时错误，完善二进制响应、响应 Header、media type 与 example 的文档展示 | — |
| `5.2.0` | 次版本：React 分组级全局参数、请求取值、Cookie 会话与敏感值查看交互；聚合 starter 移除 Hutool，并更新兼容线依赖 | — |
| `5.1.0` | 次版本：React 嵌入式启动、调试器响应进度、multipart 必填文件校验、响应示例与长 Token 预览，以及中英日国际化 | — |
| `5.0.18` | 补丁修复：新增 Gateway Server Web MVC 聚合 starter 和 Boot 3.5 smoke，starter 发布包补齐 Spring Boot 配置元数据 | — |
| `5.0.17` | 补丁修复：React UI Tab 右键菜单只在标签上触发，避免文档内容区右键误弹菜单；在线 demo 仅随发布 tag 更新 | — |
| `5.0.16` | 补丁修复：React UI 调试页按接口请求历史、自定义 Markdown 超长英文换行，以及仓库按产品线重组与文档默认 Boot4 坐标 | — |
| `5.0.15` | 补丁修复：新增 Boot4 独立聚合 starter 和 smoke 验证，README 默认使用 Boot4 Maven 坐标，React UI 调试页保留数值参数输入精度，并清理闲置前端占位与历史备份文件 | — |
| `5.0.14` | 补丁修复：React UI Gateway 聚合调试地址、SSE 调试响应展示、多方法接口过滤、文档管理开关、OpenAPI 文档标题展示、请求体校验分组必填字段，以及 OpenAPI3 demo 升级 Boot4 | — |
| `5.0.13` | 补丁修复：React UI 请求示例显式值、调试默认示例值、自定义 Footer 配置优先级、描述换行展示，以及 `@ApiSupport` 全局扫描包排序 | — |
| `5.0.12` | 补丁修复：React UI 语言切换后重新请求接口文档、深层响应字段表格布局、`oneOf` / `anyOf` 分支展示、数据模型默认折叠 | — |
| `5.0.11` | 补丁修复：OpenAPI 3.2 文档信息展示、调试页服务地址选择和文件上传识别、首页空分组统计、OpenAPI3 starter `commons-lang3` 传递依赖安全基线 | — |
| `5.0.10` | 补丁修复：Gateway 聚合刷新非默认文档分组深链时的分组恢复、Boot4 Kotlin `is` 前缀字段文档命名、异常 `api-docs` 响应诊断提示 | — |
| `5.0.9` | 补丁修复：React UI 接入请求参数缓存默认值、自定义 Footer、自定义首页 Markdown 与 operation `x-author` 作者展示，并补充接口作者 smoke 覆盖 | — |
| `5.0.8` | 补丁修复：Jakarta 独立聚合 cloud route 缺少 `servicePath` 时的 `swagger-config` 500、React `x-order` 排序、Boot 2/3 WebFlux 与独立聚合 smoke 覆盖 | — |
| `5.0.7` | 补丁修复：Jakarta Swagger BOM 依赖版本统一、Vue3 独立验证脚本、Vue3 运行时调试输出清理、Vue3 Markdown 预览产物瘦身 | — |
| `5.0.6` | 补丁修复：React 调试页接口标签状态与响应结果保持、GitHub Release 正文直接取自文档站发布说明 | — |
| `5.0.5` | 补丁修复：Boot4 Gateway 聚合 starter、Gateway `Referer` 读取兼容 Spring 7、React 调试页请求参数缓存、GitHub Release 正文校验换行误报修复 | — |
| `5.0.4` | 补丁修复：GitHub Release 自动创建与正文一致性校验、release note 抽取边界修复、全局参数 ID 生成兼容性、本地 Vite 代理 Host 保留 | — |
| `5.0.3` | 补丁修复：调试器 baseUrl 支持 operation / path item / root `servers` 分级解析、HTTPS 同域调试不再降级、双前端首页信息展示优化、发布清单自动校验与协作门禁收口 | — |
| `5.0.2` | 补丁修复：Boot4 starter 构件补发与 release 发布清单校验、BOM 补登 Boot4 starter、Schema 路由守卫与 React 设置默认对齐（含读取后端 `enableHost` 等注入项）、调试器 raw body 多格式 Beautify（JSON/XML/HTML/JS）、调试器 baseUrl 智能解析（servers[0] 优先于 origin）、Cookie header 大小写合并 | — |
| `5.0.1` | 补丁修复：反向代理 prefix / swagger-config 发现、OAS2 webjar 构建产物、特殊字符路由、分组搜索状态、schema 显示细节 | — |
| `5.0.0` | Bug 修复 & 功能增强：petstore 闪烁、OAuth2 四种 flow 基础鉴权、离线文档 Markdown/OpenAPI JSON、tags-sorter | — |
| `1.0.0` | 正式版：全部 fork 安全修复 + Boot 3.4/3.5 兼容 + React UI 完整集成 | — |
| `4.6.0.3` (Preview) | `/v2/api-docs;xxx` 分号绕过 Basic 认证漏洞 | [#886](https://github.com/xiaoymin/knife4j/issues/886) |
| `4.6.0.3` (Preview) | Gateway context-path 导致 host 缺少斜杠 | [#954](https://github.com/xiaoymin/knife4j/issues/954) |
| `4.6.0.3` (Preview) | Spring Boot 3.4/3.5 兼容（springdoc 版本升级） | [#874](https://github.com/xiaoymin/knife4j/issues/874) [#882](https://github.com/xiaoymin/knife4j/issues/882) [#913](https://github.com/xiaoymin/knife4j/issues/913) |
| `4.6.0.3` (Preview) | 新 React 前端首次集成 | — |

## 访问与路径

### SpringBoot 访问 `doc.html` 404 {#doc-html-404}

按顺序排查：

1. **starter 是否真的在 classpath**：`mvn dependency:tree | grep knife4j`。
2. **`knife4j.enable=true` 是否加了**（openapi2 starter 需要，openapi3 starter 可选）。
3. **是否有 `server.servlet.context-path`**？应该访问 `http://host:port/<context-path>/doc.html`。
4. **是否有全局 `WebMvcConfigurer` 把 `/webjars/**` 排除了静态资源处理**？如果项目自定义了 `WebMvcConfigurer`，需要手动添加：

   ```java
   @Override
   public void addResourceHandlers(ResourceHandlerRegistry registry) {
       registry.addResourceHandler("doc.html")
               .addResourceLocations("classpath:/META-INF/resources/");
       registry.addResourceHandler("/webjars/**")
               .addResourceLocations("classpath:/META-INF/resources/webjars/");
   }
   ```

5. **是否同时引入了冲突的 Swagger UI**（`springfox-boot-starter`、`springdoc-openapi-ui` 非 Jakarta 版）？
6. **Spring Security / Shiro 是否拦截了 `/doc.html`、`/webjars/**`、`/v3/api-docs/**`**？需要放行这些路径。

### WebFlux 环境下 `doc.html` 404

WebFlux 没有 Servlet，不能混入 `spring-boot-starter-web`。确保：

1. 使用 `knife4j-openapi3-webflux-jakarta-spring-boot-starter`（而非 WebMvc 版）。
2. 不要引入 `spring-boot-starter-web`，只保留 `spring-boot-starter-webflux`。
3. 如果用了 Spring Cloud Gateway，不需要 webflux starter，Boot 3.x 改用 `knife4j-gateway-spring-boot-starter`，Boot 4.x 改用 `knife4j-gateway-boot4-spring-boot-starter`。详见 [WebFlux 接入](./webflux) 和 [Gateway 聚合](./gateway)。

### Spring MVC（非 Boot）工程看不到接口文档

通用的非 Boot Spring MVC 工程需要手动配置静态资源：

```xml
<mvc:resources mapping="/doc.html" location="classpath:/META-INF/resources/"/>
<mvc:resources mapping="/webjars/**" location="classpath:/META-INF/resources/webjars/"/>
<mvc:resources mapping="/swagger-ui/**" location="classpath:/META-INF/resources/webjars/swagger-ui/"/>
```

以及 `<mvc:default-servlet-handler/>` 和 `<mvc:annotation-driven/>`。

### Nginx 反向代理后路径不对

启用 `server.forward-headers-strategy: framework` 让 Spring 感知 `X-Forwarded-*` 头：

```yaml
server:
  forward-headers-strategy: framework
```

并在 Nginx 透传相关头：

```nginx
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
```

### `/doc.html` 需要带前缀

浏览器访问时仍然可以只写 `/doc.html`，但如果你想让前端 API 请求自动走前缀，请用 `server.servlet.context-path`。

## 生产环境 & 安全

### 生产环境怎么禁用 `doc.html`

<<< ../snippets/config/production.yml

这会屏蔽相应 starter 的默认文档入口并返回 JSON 错误响应。OAS3 返回 HTTP 403；OAS2 使用 `knife4j.setting.custom-code`，默认 HTTP 200，因此不能只凭 200 判断文档仍然可用。应同时检查响应内容，或将 OAS2 的 `custom-code` 显式设为 403，详见[配置参考](../reference/configuration#knife4j-setting)。

> WebMvc（Servlet）starter 的 production/basic 过滤器都要求 `knife4j.enable=true`；只设置保护开关不会注册过滤器。过滤器覆盖默认文档路径，自定义 `springdoc.api-docs.path` 应另行配置安全规则，见[配置参考](../reference/configuration#knife4j)。WebFlux starter 没有该过滤器，建议在网关层或 Spring Security 配置中限制访问。

### 只想给部分用户看文档

启用 Basic 认证：

<<< ../snippets/config/basic.yml

### 有安全修复吗

本 fork 从 `5.0.0` 起修复了 `/v2/api-docs;xxx` 利用分号绕过 `knife4j.basic` 认证的问题（[#886](https://github.com/xiaoymin/knife4j/issues/886)）。**生产环境建议至少升级到 `5.0.0` 或更高版本**。

<a id="schema-worker-csp"></a>

### CSP（Content-Security-Policy）限制导致 UI 白屏

React 前端使用的是**非 inline** 脚本。当前源码的 OAS 3.1 / 3.2 Schema 会话还使用同源 ES module Worker，CSP 需允许 `script-src 'self'` 和 `worker-src 'self'`。可参考：

```
default-src 'self';
script-src 'self';
worker-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data:;
font-src 'self' data:;
connect-src 'self';
```

`'unsafe-inline'` 对 style 暂时需要（前端组件库用到 style 插入）；后续新前端会移除该依赖。

以上示例针对静态 UI 与 Worker。Knife4x Go 宿主还会注入内联配置脚本，完整 CSP 需要按宿主原有方式允许该段脚本，例如使用匹配内容的 hash；不能把仅含 `script-src 'self'` 的示例直接当作所有宿主的完整策略。

如果页面能打开，但 Schema 示例提示 Worker 不可用，请检查 Worker 模块及其动态导入分块是否随 UI 一起部署、路径是否保留反向代理 / WebJar 前缀、响应是否为 JavaScript MIME。CSP 拒绝、404 或返回 HTML 都会导致启动失败。失败时会显示诊断并保留媒体层作者显式示例，校验状态为不可用；不会切回主线程执行。无需为此添加 `unsafe-eval`、`blob:` 或 `data:`。详见 [Schema Worker 部署要求](../reference/compatibility#schema-worker-部署要求)。

## 配置不生效

### 为什么我的 `knife4j.setting.*` 配置不生效 {#react-setting-not-effective}

如果你用的是 `knife4j-openapi3-spring-boot-starter` 或 `knife4j-openapi3-jakarta-spring-boot-starter`（也就是新 React 前端），React 会读取后端注入到 OpenAPI JSON 的 `x-openapi.x-setting`，并消费以下已接入字段：

- `knife4j.setting.language`
- `knife4j.setting.enable-search`
- `knife4j.setting.enable-debug`
- `knife4j.setting.enable-open-api`
- `knife4j.setting.enable-swagger-models` / `swagger-model-name`
- `knife4j.setting.enable-host` / `enable-host-text`
- `knife4j.setting.enable-group`
- `knife4j.setting.enable-footer`
- `knife4j.setting.enable-footer-custom` / `footer-custom-content`
- `knife4j.setting.enable-request-cache`
- `knife4j.setting.enable-version`
- `knife4j.setting.enable-after-script`（在 React UI 中控制安全的声明式响应后变量提取，不执行任意 JavaScript）
- `knife4j.setting.enable-response-code`
- `knife4j.setting.enable-dynamic-parameter`
- `knife4j.setting.enable-home-custom` / `home-custom-location`
- `knife4j.setting.enable-filter-multipart-apis` / `enable-filter-multipart-api-method-type`

用户在 React 设置面板里的本地选择会覆盖后端默认值。自定义首页只消费后端注入到 `homeCustomLocation` 的 Markdown 内容；React 不会读取 `homeCustomPath` 文件路径。注意：`enable-debug=false` 只是隐藏调试入口，不是安全控制；线上屏蔽请使用 `knife4j.production`、`knife4j.basic` 或外层安全框架。

`enable-dynamic-parameter=true` 在 React UI 中允许为 `application/x-www-form-urlencoded` 和 `multipart/form-data` Body 添加 OpenAPI 文档未声明的文本字段。它不控制现有的自定义 Query、Header、Cookie 参数能力；这些能力始终可用。Path 参数必须与 URL 模板一致，JSON/raw Body 可直接编辑，动态 file part 暂不在这个开关的支持范围内。

以下 UI 配置在 React 中暂不生效（Vue2 与 Vue3 端口均已提供）：

- `knife4j.setting.enable-reload-cache-parameter`

`enable-after-script` 已在 React 接通，但出于安全边界与严格 CSP 要求，React 提供的是声明式「响应提取」规则（JSONPath / Response Header 提取到请求参数），不执行旧版 `ke.*` 任意 JavaScript。`enable-version` 已在 React 接通：新增接口显示绿色 `NEW`，已有接口变化显示橙色标记；Vue2 / Vue3 仍使用侧边栏小蓝点，交互不同，但都受该开关控制。`enable-request-cache` 也已在 React 接通。

后端 `ProductionSecurityFilter`、`knife4j.basic`、`knife4j.documents` 等服务端侧能力不受影响。

过渡方案：

- 如果重度依赖任意 JS 版 afterScript（`ke.*`）或调试后刷新变量，使用 `knife4j-openapi2-spring-boot-starter`（本仓库 `front/vue3`），或 upstream `com.github.xiaoymin` 的同名依赖（upstream Vue2 webjar）。
- 或者在 [GitHub Issues](https://github.com/songxychn/knife4j-next/issues) 跟进覆盖进度。

### `knife4j.enable=true` 了但 UI 上看不到接口

通常是 springdoc 的 `packages-to-scan` 没配好，springdoc 不知道扫哪些 Controller：

```yaml
springdoc:
  group-configs:
    - group: default
      paths-to-match: /**
      packages-to-scan: com.your.project
```

### `No OpenAPI resource found for group: swagger-config` {#no-openapi-resource-found}

OpenAPI3 starter 下，前端会请求 `/v3/api-docs/swagger-config`。如果 404，通常是：

1. **未引入 `springdoc-openapi-*-ui` 依赖**——应由 starter 自动带入。如果你用的是本 fork `5.0.0` 或更高版本，starter 已包含该依赖，无需手动添加。如果你用的是 upstream `4.0.0`，需要手动加 `springdoc-openapi-ui`（已在 `4.1.0` 修复）。
2. **网关层把 `/v3/api-docs/**` 拦截了**。
3. **应用启动失败**，接口还未注册。

排查命令：

```bash
curl -I http://localhost:8080/v3/api-docs
curl -I http://localhost:8080/v3/api-docs/swagger-config
```

### `4.1.0` 之后接口响应显示 Base64 编码

如果你自定义了 `WebMvcConfigurer#configureMessageConverters`（比如加入 FastJson），springdoc 的 OpenAPI 接口可能返回 Base64 编码内容。解决方法是在自定义 converter 列表末尾追加 `ByteArrayHttpMessageConverter`：

```java
@Configuration
public class CommonWebMvcConfig implements WebMvcConfigurer {
    @Override
    public void configureMessageConverters(List<HttpMessageConverter<?>> converters) {
        converters.add(fastJsonHttpMessageConverter());
        // 必须追加，否则 springdoc-openapi 接口会响应 Base64 编码
        // 参考 https://github.com/springdoc/springdoc-openapi/issues/2143
        converters.add(new ByteArrayHttpMessageConverter());
    }
}
```

使用本 fork `5.0.0` 或更高版本且未自定义 MessageConverter 时不会遇到此问题。

### `@ParameterObject` 展开的参数在 UI 上是扁平列表

这是 springdoc 默认行为。`@ParameterObject` 会把对象内每个字段展开成独立 query 参数。这是**设计如此**，不是 bug。如果你希望作为整体 JSON 传入，用 `@RequestBody`。

### `GET /foo/{id}` 在调试页上所有 tab 都灰掉，无法编辑 path 参数 {#missing-path-variable}

**症状**：形如 `@GetMapping("/{id}") public Xxx get(@PathVariable Long id)` 的接口，调试页 Path / Query / Header / Body 全部 tab 都是灰的，点不开。查看 `/v3/api-docs` 发现该操作的 `parameters` 是 `[]`。

**根因**：编译时没开 `-parameters`，导致 class 文件里没有 `MethodParameters` 属性。Spring / Springdoc 无法通过反射拿到参数名 `id`，在参数没显式写 `name` 的情况下会**丢弃整个参数**。`@PathVariable` 不写 `value` / `@Parameter` 不写 `name` 时尤其明显。

**诊断**（任选其一）：

```bash
# 1. 看 OpenAPI 文档
curl -s http://localhost:8080/v3/api-docs | jq '.paths."/your/path/{id}".get.parameters'
# 输出 [] 就是这个问题

# 2. 看 class 字节码
javap -v target/classes/com/your/YourController.class | grep MethodParameters
# 没有任何输出就是没开 -parameters
```

**修复（推荐）**：在 Maven `maven-compiler-plugin` 里开启 `-parameters`：

```xml
<plugin>
  <groupId>org.apache.maven.plugins</groupId>
  <artifactId>maven-compiler-plugin</artifactId>
  <configuration>
    <parameters>true</parameters>
  </configuration>
</plugin>
```

继承 `spring-boot-starter-parent` 的项目默认已经带 `-parameters`，无需额外配置。如果你没继承、或者用的是 Gradle，自行在各自构建工具中开启即可（Gradle：`tasks.withType(JavaCompile) { options.compilerArgs << '-parameters' }`）。

**替代方案**：在注解里显式写参数名。适合不方便改构建配置的场景，但侵入代码：

```java
@GetMapping("/{id}")
public UserVO getById(
    @Parameter(name = "id", description = "用户 ID")
    @PathVariable("id") Long id) { ... }
```

**降级兜底**：Knife4j UI 会在 OpenAPI 文档里 `parameters: []` 但 URL 模板含 `{xxx}` 时，自动把占位符补成 `string` 类型的 path 参数输入框——因此**即便后端 OpenAPI 文档不完整，调试页也不会再整页灰掉**。但补出来的参数丢失了原始 `description` / `type` / `example`，仍建议按上面两种方式从源头修复。

### Spring Boot 3.4 / 3.5 启动报错

如果你用的是 upstream `4.5.0` 或更早版本，在 Boot 3.4+ 上会遇到 `NoSuchMethodError` 或 `ClassNotFoundException`。本 fork `5.0.0` 起已将 springdoc-openapi 升级到 `2.8.9`，解决了此问题。

修复方法：升级到本 fork；使用 `5.7.10` 时，Boot3 Jakarta 生成器须满足 Boot `3.4.7+` / `3.5.1+`，见[兼容矩阵](../reference/compatibility)。

## 全局响应封装导致文档异常

### Knife4j 文档请求异常弹窗

如果你在项目中对所有 Controller 返回值做了统一封装（比如 `Result<T>` 包装），可能导致 `/v3/api-docs` 或 `/swagger-resources` 的响应也被包装，使得前端解析失败。

**症状**：打开 `doc.html` 弹出"Knife4j文档请求异常"。

**排查**：

1. 用浏览器 F12 → Network 查看 `/v3/api-docs/swagger-config` 和 `/v3/api-docs` 的响应。
2. 如果响应体被 `{"code": 0, "data": {...}}` 之类的外壳包裹，说明全局封装拦截了文档接口。

**解决**：在全局封装逻辑中排除文档相关路径：

```java
@Component
public class GlobalResponseWrapper implements ResponseBodyAdvice<Object> {
    @Override
    public boolean supports(MethodParameter returnType, Class<? extends HttpMessageConverter<?>> converterType) {
        return true;
    }

    @Override
    public Object beforeBodyWrite(Object body, MethodParameter returnType, MediaType selectedContentType,
            Class<? extends HttpMessageConverter<?>> selectedConverterType,
            ServerHttpRequest request, ServerHttpResponse response) {
        String path = request.getURI().getPath();
        // 排除 OpenAPI 文档相关接口
        if (path.startsWith("/v3/api-docs") || path.startsWith("/v2/api-docs")
                || path.startsWith("/swagger-resources") || path.startsWith("/swagger-ui")) {
            return body;
        }
        // 正常封装
        return Result.ok(body);
    }
}
```

### `/v3/api-docs` 返回非法 JSON

另一种常见情况：List 类型字段的 `@ApiModelProperty(example = "{'id':'xxx'}")` 生成了非法 JSON。springdoc 在解析时可能把 example 原样写入，导致前端 `JSON.parse()` 失败。

**解决**：移除集合属性上的 `example`，让框架自动生成。或确保 example 是合法 JSON。

## 注解 / 字段说明

### `@DynamicParameters` 怎么不生效了

`@DynamicParameters` 和 `@DynamicResponseParameters` 是 Springfox 专属特性。在：

- `knife4j-openapi2-spring-boot-starter`：**仍然生效**。
- `knife4j-openapi3-spring-boot-starter` / `knife4j-openapi3-jakarta-spring-boot-starter`：**已在 upstream v4.0 弃用**，注解保留但不处理。

迁到 OpenAPI3 后，请改用实体类：

```java
public class UserCreateRequest {
    @Schema(description = "用户名", example = "alice")
    private String name;

    @Schema(description = "年龄", example = "18")
    private Integer age;
}
```

### `@ApiOperationSupport(ignoreParameters = ...)` 不生效

同上，`ignoreParameters` / `includeParameters` 是 Springfox Plugin 特性，只在 openapi2 starter 生效。在 openapi3 系列中只有 `author` 和 `order` 两个属性被处理。

### Swagger 字段属性说明不显示

OpenAPI3 下使用 `@Schema(description = "...")` 注解字段。OpenAPI2 下使用 `@ApiModelProperty(value = "...")`。注意**不要混用**。

### 文件上传没有文件选择控件

Controller 方法参数要么是 `MultipartFile`（webmvc）要么是 `FilePart`（webflux）。在 OpenAPI3 下加 `@RequestPart` 注解：

```java
@PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
public void upload(@RequestPart("file") MultipartFile file) { ... }
```

### `@Api` 和 `@ApiModel` 能不能用

- OpenAPI2 starter（Springfox）：`@Api`、`@ApiModel`、`@ApiModelProperty`、`@ApiOperation` 等正常使用。
- OpenAPI3 starter（springdoc）：这些注解**不建议使用**。springdoc 可以识别部分 Swagger 1.x 注解但行为不可预测，请统一使用 `@Tag`、`@Schema`、`@Operation`。

## 异常

### `java.lang.NumberFormatException: For input string: ""`

通常因为 `@ApiModelProperty(example = "")` 或 `@ApiImplicitParam(example = "")` 给了空字符串但字段是数值类型。把 `example` 改成合法数字或移除。

### `NoSuchMethodError` 相关 Springfox

多为 `springfox-swagger2` 不同版本混用。本 fork 使用 `springfox 2.10.5`，确保不要手动引入其他版本。

如果是 Boot 3.4+ 的 `NoSuchMethodError`，参见上文 [Spring Boot 3.4 / 3.5 启动报错](#spring-boot-34-35)。

### Spring Boot 3.4 / 3.5 启动报错 {#spring-boot-34-35}

upstream `4.5.0` 及更早版本在 Boot 3.4+ 上会遇到 `NoSuchMethodError` 或 `ClassNotFoundException`。本 fork `5.0.0` 起已将 springdoc-openapi 升级到 `2.8.9`，解决了此问题。

**修复**：升级到本 fork；使用 `5.7.10` 时，Boot3 Jakarta 生成器须满足 Boot `3.4.7+` / `3.5.1+`，见[兼容矩阵](../reference/compatibility)。

### `Servlet` 相关的 ClassNotFoundException（WebFlux 环境）

不要在 WebFlux 项目中引入 `spring-boot-starter-web` 或 WebMvc 版 starter。WebFlux 项目使用 `knife4j-openapi3-webflux-*-spring-boot-starter`。

## Gateway & 聚合

### Gateway 聚合后看不到子服务接口

1. 确认子服务的 `/v3/api-docs` 在 Gateway 内网可达。
2. Gateway starter 使用 DISCOVER 策略时，确认 `spring.cloud.discovery.reactive.enabled=true`。
3. 使用 MANUAL 策略时，确认 `knife4j.gateway.routes` 里的 `service-name` 和 `url` 配置正确。
4. 详见 [Gateway 聚合](./gateway)。

### 聚合模式（Disk / Cloud / Nacos / Eureka / Polaris）怎么选

- **Disk**：开发/测试环境，Swagger JSON 文件在本地 classpath。
- **Cloud**：显式配置下游 HTTP 地址并代理文档请求，不使用 Spring Cloud Discovery。
- **Nacos**：从 Nacos 注册中心拉取服务列表。
- **Eureka**：从 Eureka 注册中心拉取服务列表。
- **Polaris**：从北极星注册中心拉取服务列表。

详见 [独立聚合](./aggregation)。

## 访问控制与安全

### Spring Security 如何放行文档路径

如果你使用了 Spring Security，`/doc.html` 和相关 API 端点会被拦截。需要在 Security 配置中放行：

**OpenAPI3（springdoc）需要放行的路径：**

| 路径 | 用途 |
| --- | --- |
| `/doc.html` | Knife4j 文档页面 |
| `/webjars/**` | 前端静态资源 |
| `/v3/api-docs/**` | OpenAPI3 JSON 端点 |
| `/swagger-ui/**` | springdoc 自带的 Swagger UI（如需访问） |

**OpenAPI2（Springfox）额外需要放行的路径：**

| 路径 | 用途 |
| --- | --- |
| `/v2/api-docs` | Swagger2 JSON 端点 |
| `/swagger-resources/**` | 分组接口 |
| `/swagger-resources/configuration/ui` | UI 配置 |
| `/swagger-resources/configuration/security` | 安全配置 |

**Spring Boot 3.x 配置示例：**

```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(auth -> auth
                .requestMatchers(
                    "/doc.html",
                    "/webjars/**",
                    "/v3/api-docs/**"
                ).permitAll()
                .anyRequest().authenticated()
        );
        return http.build();
    }
}
```

**Spring Boot 2.x 配置示例：**

```java
@Configuration
@EnableWebSecurity
public class SecurityConfig extends WebSecurityConfigurerAdapter {

    @Override
    protected void configure(HttpSecurity http) throws Exception {
        http.authorizeRequests()
                .antMatchers("/doc.html", "/webjars/**",
                    "/v2/api-docs", "/v3/api-docs/**",
                    "/swagger-resources/**").permitAll()
                .anyRequest().authenticated();
    }
}
```

::: tip 替代方案
WebMvc starter 可在 `knife4j.enable=true` 的前提下使用 `knife4j.production` 或 `knife4j.basic`。这些过滤器与 Spring Security 共同生效，不会绕过已有的 Security 拦截；需要访问文档时仍应配置对应放行规则。
:::

### 生产环境屏蔽文档的多种方式

| 方式 | 适合场景 | 配置 |
| --- | --- | --- |
| `knife4j.enable: true` + `knife4j.production: true` | WebMvc 默认文档路径屏蔽；OAS3 返回 403，OAS2 按 custom-code | 两项配置同时开启 |
| `knife4j.enable: true` + `knife4j.basic` | WebMvc 文档密码保护 | 开启增强及 Basic，配置用户名密码 |
| Spring Security 规则 | 已有 Security 体系 | 代码配置 |
| Nginx 层拦截 | 前端独立部署 | Nginx `return 403` |
| Maven Profile 排除 UI jar | 完全不打入生产包 | `pom.xml` exclusion |

## 序列化 & 数据类型

### 枚举类型在文档中显示不正确

**问题**：枚举字段在 UI 上只显示类型名（如 `UserStatus`），不显示可选值。

先检查 `/v3/api-docs` 中对应 Schema 的 `enum`，再区分生成器与 UI 问题。枚举值由 Swagger 模型解析及 Jackson 的枚举序列化契约决定，不需要单独开启显示开关。当前 springdoc 没有 `show-enum-values` 配置；`swagger-ui.display-request-duration` 只控制 Swagger UI 的请求耗时显示。

例如默认按名称序列化的枚举：

```java
public enum UserStatus {
    ACTIVE,
    DISABLED
}
```

若业务使用 `@JsonValue` 或自定义序列化返回数字，应检查生成文档是否反映该契约。需要显式声明可选值时，使用与真实 JSON 值一致的 `@Schema(allowableValues = {"ACTIVE", "DISABLED"})`；字段注释不会自动变成枚举值说明。

### Date / LocalDateTime 显示为时间戳

先区分业务 JSON 的序列化格式与 OpenAPI Schema。Java 日期类型通常由 Swagger 映射为 `string` / `date` 或 `date-time`，不能把“springdoc 默认生成 integer”作为诊断前提；自定义类型映射、Jackson 配置或注解都可能影响最终结果。

若业务响应不应输出时间戳，应检查应用的 ObjectMapper。例如需要字符串时间时可按业务契约设置：

```yaml
spring:
  jackson:
    serialization:
      write-dates-as-timestamps: false
```

同时核对实际响应与 `/v3/api-docs`。`@Schema(example = "2024-01-01T00:00:00")` 只描述示例，不改变实际序列化格式。

### Map / JSONObject 类型的参数展示

OpenAPI3 规范对自由格式 Map 的描述有限。推荐做法：

1. **定义明确的 DTO**：替代 `Map<String, Object>`，使用强类型字段。
2. **`@DynamicParameters`**：仅在 openapi2 starter 中可用（前端为本仓库 `front/vue3`），详见 [Springfox 迁移](./springfox-migration)。
3. **`additionalProperties`**：OpenAPI3 的 Map 描述方式：

<<< ../snippets/java/MapExample.java#field

## 其他

### Jackson 依赖告警处理

`CVE-2026-110879` 涉及 Jackson 多态类型校验绕过。Boot4 starter 同时通过 Swagger 引入 Jackson 2、通过 Spring Boot 引入 Jackson 3，需要分别检查。
[Jackson 官方公告](https://github.com/FasterXML/jackson-databind/security/advisories/GHSA-m8xf-2cr7-77ph)
列出的修复版本包括 Jackson 2 `2.21.8` / `2.22.4`、Jackson 3 `3.1.8`。依赖处于影响范围不等于应用一定可利用，实际可达性取决于多态配置和不可信输入路径。

**单独升级 Boot 到 `4.1.2` 不足以修复这条告警**：该 BOM 仍管理 Jackson `2.21.7` / `3.1.7`（Spring Boot `4.1.3` BOM 已升级至修复版 `2.21.8` / `3.1.8`）。已发布 Knife4j `5.7.9` 也不包含此次修复。已发布 `5.7.10` 起的 Boot4 线采用 `2.22.4` / `3.1.8`，但 Maven 消费方的版本管理优先于 starter 的传递版本，必须在自己的工程里验证。

**导入 Boot BOM 的工程**：将以下两条 BOM 放在现有 Boot BOM **之前**，合并到已有的 `dependencyManagement` 中。Jackson 2 使用 `2.22.4` 保留当前 Swagger 依赖的 2.22 线；已经管理 Jackson 2.21 线的应用也可选该线修复版 `2.21.8` 并完成自身回归。

```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>com.fasterxml.jackson</groupId>
            <artifactId>jackson-bom</artifactId>
            <version>2.22.4</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
        <dependency>
            <groupId>tools.jackson</groupId>
            <artifactId>jackson-bom</artifactId>
            <version>3.1.8</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-dependencies</artifactId>
            <version>4.1.2</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
```

**继承 `spring-boot-starter-parent:4.1.2` 的工程**：可通过其 BOM 属性覆盖整条 Jackson 线：

```xml
<properties>
    <jackson-2-bom.version>2.22.4</jackson-2-bom.version>
    <jackson-bom.version>3.1.8</jackson-bom.version>
</properties>
```

仅导入 Boot BOM、没有继承 Boot parent 时，不要照搬上述属性方案；消费方同名属性不会替换被导入 BOM 内部的属性。企业 parent、其他 BOM 或直接声明的版本也可能影响结果。不要只升级 `jackson-databind` 而留下不配套的 core、YAML 或 JSR310 模块。

```bash
mvn dependency:tree -Dverbose '-Dincludes=com.fasterxml.jackson.*:*,tools.jackson.*:*'
mvn help:effective-pom
```

检查最终选中的版本而非 `omitted for conflict` 的候选，并验证 `/doc.html`、`/v3/api-docs`、业务 JSON、日期时间与多态反序列化。修复后，未经类型校验允许的泛型参数或数组元素类型会被拒绝；需要使用这些类型的应用应配置明确允许规则，不应关闭校验。

该配置针对本条 Jackson CVE，不保证扫描报告中的所有组件均无漏洞。提交其他告警时请提供具体 CVE、最终解析版本和脱敏依赖链。

### Boot4 starter 依赖树与多模块版本统一

在标准 Spring Boot 4 工程中，应通过继承 `spring-boot-starter-parent` 或在 `dependencyManagement` 中导入 `spring-boot-dependencies` BOM 统一管理 Spring、SLF4J、Jakarta Validation 与 Jackson 等基础依赖。如果工程没有任何 BOM 管理，执行 `mvn dependency:tree -Dverbose` 看到的 `omitted for conflict` 属于 Maven“近者优先”仲裁记录（例如 starter 为修补 `CVE-2026-110879` 显式覆盖传递链中的旧版 Jackson），本身不等于运行期类缺失。Starter 的运行期依赖不应改成 `<optional>true</optional>`，否则未手动补声明的应用会在启动时报错。

在多模块工程中，如果排在 starter 之前的业务公共模块（如 `common-dto`）传递引入了旧版 `swagger-annotations-jakarta` 或 `swagger-models-jakarta`（低于 `2.2.55`），可能导致 `swagger-core-jakarta` 与 `swagger-models-jakarta` 版本不一致，进而在解析 `Duration`、`LocalTime` 等类型时触发 `NoClassDefFoundError`（如找不到 `DurationSchema`、`TimeLocalSchema`）。此时可在根 POM 的 `dependencyManagement` 中导入 `knife4j-dependencies` 统一锁定 Swagger Jakarta 三件套版本：

```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>com.baizhukui</groupId>
            <artifactId>knife4j-dependencies</artifactId>
            <version>5.10.0</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
```

自 `5.9.2` 起（[#1113](https://github.com/songxychn/knife4j-next/issues/1113)），Boot4 线的 `springdoc-openapi` 已升级到 `3.1.1`（原生对齐 `swagger-core-jakarta:2.2.55`），并排除了冲突传递项以避免无 BOM 场景下反向降级 `jakarta.validation-api`。

### 历史旧版 FAQ 在哪

upstream `doc.xiaominfo.com` 仍在提供完整的历史 FAQ，如 Springfox 2.9.2 的相关异常、离线文档 Markdown 格式错乱等。fork 完全兼容，相关问题可以直接参考：

- [upstream FAQ 索引](https://doc.xiaominfo.com/docs/faq)
- [upstream Springfox 2.9.2 NoSuchMethodError](https://doc.xiaominfo.com/docs/faq/sp-nmerror)
- [upstream 文件上传问题](https://doc.xiaominfo.com/docs/faq/upload-error)
- [upstream Knife4j文档请求异常](https://doc.xiaominfo.com/docs/faq/knife4j-exception)

### 还是没解决？

- 查 [GitHub Issues](https://github.com/songxychn/knife4j-next/issues)
- 提 issue 时请带上：knife4j 版本、Spring Boot 版本、是否用 jakarta、关键配置片段、最小复现。
