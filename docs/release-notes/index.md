---
title: 发布说明
---

# 发布说明

本页记录 knife4j-next 所有版本的变更。

> 判断"值不值得升"？对照 [兼容矩阵](/reference/compatibility) 和 [迁移指引](/guide/migration)。

---

## knife4j-next 版本

Java 当前版本为 `5.10.0`，Knife4x Go / Rust 当前版本为 `0.13.0`（见 [Knife4x 0.13.0](../knife4x/releases.md#v0-13-0)）。

### 5.10.0 <Badge type="tip" text="最新版本" />

Java `5.10.0` 与 Knife4x Go / Rust `0.13.0` 为共享 OpenAPI 3 React UI 新增深浅外观模式切换与多套主题色配置、离线 Markdown 导出两级标题序号，并将前端源码构建工具链升级至 Bun `1.5.x`。

**共享 React UI（OAS3 WebJar 与 Knife4x Go / Rust）**

- 深浅外观模式切换与 5 套主题色预设：支持「跟随系统 / 浅色 / 深色」外观模式，顶栏提供两态快捷切换按钮，设置抽屉提供三态模式选择与 5 套满足 WCAG AA ≥ 4.5:1 对比度的主题色预设（默认蓝 / 青碧 / 翡翠绿 / 极客紫 / 琥珀橙）；通过同源外部脚本 `theme-init.js` 实现严格 CSP（`script-src 'self'`）下的无闪烁首帧主题恢复，全工作区组件、吸顶分组标题、Ant Design 弹窗及 CodeMirror / Highlight.js 代码视图全面适配深色模式，偏好纳入本地存储治理并支持三语国际化与跨标签页同步。（[#1138](https://github.com/songxychn/knife4j-next/issues/1138)、[#1140](https://github.com/songxychn/knife4j-next/pull/1140)）
- 离线 Markdown 文档导出两级标题序号：基于共享导出模型 `ExportDocument` 的 `numberPath` 为分组标题（`## 1 分组名`）与接口标题（`### 1.1 接口名`）输出两级序号，与离线 Word 导出结构保持一致，同步更新目录锚点生成且保持原有 Markdown 转义与不完整诊断行为。（[#1137](https://github.com/songxychn/knife4j-next/issues/1137)、[#1139](https://github.com/songxychn/knife4j-next/pull/1139)）

**工程与文档维护**

- 前端源码构建工具链升级至 Bun `1.5.x`（最低 `1.5.0`），测试、格式化、Lint 与类型检查迁移至 Bun 原生工具链；直接消费 Maven 构件、Go module 或 Rust crate 无需安装 JavaScript 运行时。（[#1134](https://github.com/songxychn/knife4j-next/pull/1134)）

Java、Spring Boot、Go、Rust、浏览器及 OpenAPI 的支持范围沿用上一版。（[兼容矩阵](https://knife4jnext.com/reference/compatibility)）

### 5.9.5

Java `5.9.5` 与 Knife4x Go / Rust `0.12.5` 同步优化共享 OpenAPI 3 React UI 的侧边栏导航定位、选中高亮层级与多页签调试状态保留。

**共享 React UI（OAS3 WebJar 与 Knife4x Go / Rust）**

- 左侧分组联动展开与定位：非折叠状态下统一受控 `openKeys`，在页面刷新（F5）、切换顶部多页签或切换文档分组时自动展开目标接口所属祖先分组（覆盖 OAS 3.0/3.1 扁平分组、OAS 3.2 多级嵌套分组与 Markdown 分组）并滚动至可视区域，避让吸顶分组标题且不抢占用户手动折叠状态。（[#1129](https://github.com/songxychn/knife4j-next/issues/1129)、[#1130](https://github.com/songxychn/knife4j-next/pull/1130)）
- 加深左侧选中高亮与所属分组对比度：建立侧边栏底色 `#f8fafc` → 当前接口所属分组 `#dbeafe` → 当前选中接口 `#bfdbfe` 三级视觉层次，所属分组标题在展开、折叠及桌面端吸顶/悬停态下均可清晰辨识。（[#1129](https://github.com/songxychn/knife4j-next/issues/1129)、[#1130](https://github.com/songxychn/knife4j-next/pull/1130)）
- 多页签子页签与调试状态保留：统一对 `api.key` 的分组路径段进行 URL 编码并兼容旧版 `sessionStorage` 键，修复含中文或空格分组切换 `doc / debug / openapi / script` 子页签后切回重置回文档页的问题；在内存会话态内保留每个接口调试页的请求区与响应区子页签及折叠态，同时修复受控态下切换响应页签误收起诊断面板的问题。（[#1129](https://github.com/songxychn/knife4j-next/issues/1129)、[#1130](https://github.com/songxychn/knife4j-next/pull/1130)）

Java、Spring Boot、Go、Rust、浏览器及 OpenAPI 的支持范围沿用上一版。（[兼容矩阵](https://knife4jnext.com/reference/compatibility)）

### 5.9.4

Java `5.9.4` 与 Knife4x Go / Rust `0.12.4` 修复 OpenAPI 3 分组与接口排序链路，并修正 OAS 3.2 资源图的对象键保序与快照校验。

**Java（OAS3 `@ApiSupport` 排序扩展）**

- `@ApiSupport` 未显式指定 `order`（保持默认值 `Integer.MAX_VALUE`）时，不再向 Tag 扩展或方法级 Operation 扩展写入 `x-order: 2147483647` 默认哨兵，仅输出 `x-author` 等已配置扩展；显式指定 `order = 0` 等非哨兵值时正常写入 Tag 与 Operation `x-order`。（[#1123](https://github.com/songxychn/knife4j-next/issues/1123)、[#1125](https://github.com/songxychn/knife4j-next/pull/1125)）

**共享 React UI（OAS3 WebJar 与 Knife4x Go / Rust）**

- 侧边栏排序兼容与个性化覆盖：忽略旧版后端写入的 `x-order` 默认哨兵（`2147483647`）；默认跟随服务端配置时，在 `x-order` 取值相同（如仅类级声明 `@ApiSupport(order = N)`）或部分声明时回退到配置的 `tagsSorter` / `operationsSorter`；在「个性化设置」中显式选择分组或接口排序规则（非「自动（跟随后端）」）时，对应维度独立覆盖文档内的 `x-order`。（[#1124](https://github.com/songxychn/knife4j-next/issues/1124)、[#1126](https://github.com/songxychn/knife4j-next/pull/1126)）
- 保留 OpenAPI 3.2 资源图入口文档的对象键声明顺序，不再在深冻结克隆阶段按字典序重排对象属性，从而使未声明显式排序时的 `paths`、响应状态码、媒体类型与 Links 保持服务端原始顺序；同时收紧资源快照与当前入口文档的一致性比对，仅键顺序变化时也拒绝复用旧快照。（[#1105](https://github.com/songxychn/knife4j-next/issues/1105)、[#1122](https://github.com/songxychn/knife4j-next/pull/1122)）

Java、Spring Boot、Go、Rust、浏览器及 OpenAPI 的支持范围沿用上一版。（[兼容矩阵](https://knife4jnext.com/reference/compatibility)）

### 5.9.3

Java `5.9.3` 与 Knife4x Go / Rust `0.12.3` 同步完成 OpenAPI 3 React UI 的现代浅色视觉重构与解析提示降噪，同时将 Java OAS2 Vue 3 兼容 UI 对齐至同一视觉风格，并升级 OpenAPI 3 三分组示例工程。

**共享 React UI（OAS3 WebJar 与 Knife4x Go / Rust）**

- 全浅色现代视觉与工作区布局重构：建立 `--k4j-*` 语义化设计变量，将侧边栏重构为 `#f8fafc` 浅色表面，收窄 44px 顶栏、贴顶通栏多页签与 28px 底部状态栏；将接口页左侧竖向模式栏改为顶部水平胶囊切换栏以释放文档与调试水平空间，新增 `HttpMethodBadge` 统一全局 HTTP 方法徽章（保留 OAS 3.2 自定义方法大小写区分），并将主页 Hero 横幅与调试页 `text/event-stream` / OAS 3.2 顺序流面板统一为清透浅色表面。（[#1116](https://github.com/songxychn/knife4j-next/issues/1116)、[#1117](https://github.com/songxychn/knife4j-next/pull/1117)）
- 文档减噪与短耗时解析提示降噪：文档页新增端点信息条并按需隐藏未声明的空请求参数与请求体表格（显式声明的空 `requestBody` 仍保留区块）；引入延迟门控消除本地 Web Worker 短耗时解析造成的顶部提示条与无请求体面板瞬时闪现，精简中/英/日常规加载提示中的规范版本术语并完整保留真实规范结构诊断。（[#1116](https://github.com/songxychn/knife4j-next/issues/1116)、[#1117](https://github.com/songxychn/knife4j-next/pull/1117)）

**OAS2 兼容 UI（`knife4j-openapi2-ui` / Vue 3）**

- 对齐同一套现代浅色设计体系（纯视觉与布局收敛，保持全部 OAS2 路由、本地存储、复制按钮、右键菜单与 WebJar 兼容契约）：统一浅色侧边栏、OAS2 标识胶囊、44px 顶栏、顶部水平胶囊模式栏、统一方法徽章、清透冰蓝主页 Hero、无请求参数空表格按需隐藏及现代浅色 `SwaggerModels` 模型卡片；将在线调试请求地址栏改为单行弹性布局，修复窄屏下「重置」按钮折行。（[#1118](https://github.com/songxychn/knife4j-next/pull/1118)）
- 升级 Ace 代码编辑器为浅色行号区、矢量 SVG 折叠箭头、现代浅色语法配色与 20px 动态行高，隐藏 80 列竖向打印辅助线并保留响应字段中文说明偏移定位。（[#1118](https://github.com/songxychn/knife4j-next/pull/1118)）

**示例工程（`knife4j-demo-openapi3`）**

- 重构 OpenAPI 3 示例工程为核心业务、鉴权/流式/文件、参数校验与扩展三大业务分组，补齐多层嵌套泛型与递归模型、安全方案闭环、SSE 流、混合上传、纯 Java 动态 PNG 生成、附加 Markdown 文档与 `DemoOpenApi3SmokeTest` 契约冒烟测试，并通过 Maven 资源过滤自动同步示例服务版本号。（[#1117](https://github.com/songxychn/knife4j-next/pull/1117)）

Java、Spring Boot、Go、Rust、浏览器及 OpenAPI 的支持范围沿用上一版。（[兼容矩阵](https://knife4jnext.com/reference/compatibility)）

### 5.9.2

Java `5.9.2` 与 Knife4x Go / Rust `0.12.2` 同步更新共享 OpenAPI 3 React UI 的参数序列化与展示修复，并升级 Java Boot 4 线依赖基线与 starter 传递依赖收敛。

**Java（Boot 4 线依赖与 starter 收敛）**

- 将 Boot 4 线编译、验证与 Demo 基线从 Spring Boot `4.1.2` 升级为 `4.1.3`（BOM 原生集成修复 `CVE-2026-110879` 的 Jackson 版本及 `slf4j 2.0.20`），`springdoc-openapi` 从 `3.0.3` 升级为 `3.1.1`（原生对齐 `swagger-core-jakarta:2.2.55`），同时保持 starter 内 Jackson 2 `2.22.4` / Jackson 3 `3.1.8` 的直连传递修补。（[#1114](https://github.com/songxychn/knife4j-next/pull/1114)）
- 收敛 `knife4j-openapi3-boot4-spring-boot-starter` 与 `knife4j-aggregation-boot4-spring-boot-starter` 的传递依赖排除，避免无自有 BOM 的消费方工程将 Jakarta Validation `3.1.1` 反向降级为 `3.0.2`、将 `snakeyaml` `2.6` 降级为 `2.5` 或将 Spring 7 所需的 `commons-logging 1.3.x` 降级为 `1.2`。（[#1114](https://github.com/songxychn/knife4j-next/pull/1114)、[依赖树说明](https://knife4jnext.com/guide/faq#boot4-starter-依赖树与多模块版本统一)）

**共享 React UI（OAS3 WebJar 与 Knife4x Go / Rust）**

- 支持 OpenAPI 3.0 `in: query` 对象参数按规范 `style` / `explode` / `allowReserved` 序列化展开（默认 `style=form, explode=true` 展开为扁平查询参数），并对取消勾选非请求体必填参数后改用自定义参数发送提供校验确认弹窗。（[#1112](https://github.com/songxychn/knife4j-next/pull/1112)）
- 对齐 OpenAPI 3.0 / 3.1 非请求体参数（`path / query / header / cookie`）在 `format: binary` 下的展示类型为 `string`，与文档页及 OpenAPI 3.2 保持一致，不影响请求体文件上传识别。（[#1111](https://github.com/songxychn/knife4j-next/pull/1111)）

Java 8/17、Boot 2/3/4、Go 1.22+、Rust、浏览器及 OpenAPI 3.0/3.1/3.2 支持边界保持不变；Boot 4 线依赖更新详见[兼容矩阵](https://knife4jnext.com/reference/compatibility)与[版本对照](https://knife4jnext.com/reference/version-ref)。（[#1113](https://github.com/songxychn/knife4j-next/issues/1113)）

### 5.9.1

Java `5.9.1` 与 Knife4x Go / Rust `0.12.1` 同步更新共享 OpenAPI 3 React UI，并纳入 OAS2 Vue3 兼容维护修复。

**共享 React UI（OAS3 WebJar 与 Knife4x Go / Rust）**

- 为文档静态资源启用内容哈希，避免升级后浏览器缓存导致新旧静态资源混用。（[#1100](https://github.com/songxychn/knife4j-next/pull/1100)）
- 在设置页与文档中明确 `tagsSorter` / `operationsSorter` 的排序语义与保序配置说明。（[#1108](https://github.com/songxychn/knife4j-next/pull/1108)）

**OAS2 兼容 UI（`knife4j-openapi2-ui` / Vue 3）**

- 对齐上游 Vue2 的 OAS2 兼容行为，修复 Vue 3 / Ant Design Vue 4 / vue-i18n / Pinia 迁移回归，覆盖参数过滤、模型字段与 format 解析、XML 请求序列化、路由与标签斜杠转义、文件拖拽上传、OAuth2 请求体传参及离线 HTML 导出等。（[#1106](https://github.com/songxychn/knife4j-next/pull/1106)）
- 修复 Markdown 代码块未转义 HTML 的问题，改为仅在包含图表时按需加载 Mermaid，并清理未使用的状态、依赖、预压缩 `.gz` 产物及全局 `String.prototype` 扩展。（[#1101](https://github.com/songxychn/knife4j-next/pull/1101)、[#1102](https://github.com/songxychn/knife4j-next/pull/1102)、[#1103](https://github.com/songxychn/knife4j-next/pull/1103)）

Java、Spring Boot、Go、Rust、浏览器及 OpenAPI 的支持范围沿用上一版。（[兼容矩阵](https://knife4jnext.com/reference/compatibility)）

### 5.9.0

Java `5.9.0` 与 Knife4x Go `v0.11.0` 同步更新 OpenAPI 3 调试页。

- 新增声明式响应提取。可以从成功响应的 JSON 正文或响应头提取值，写入当前分组或全部分组的 Header、Query 参数，供后续请求使用。规则支持试运行，提取结果默认遮盖。Java 可通过 `knife4j.setting.enable-after-script` 控制该功能，React 设置面板也提供开关。（[#1094](https://github.com/songxychn/knife4j-next/pull/1094)、[功能说明](https://knife4jnext.com/guide/features#afterscript-请求后脚本-与-react-响应提取)）
- 请求区与响应区可以折叠和拖动调整大小。响应诊断默认收起，便于查看响应正文。（[#1092](https://github.com/songxychn/knife4j-next/pull/1092)）
- 调试页集中显示已继承的全局参数，可直接跳转到管理页面。未声明参数时可直接添加本接口参数，减少空表格。（[#1096](https://github.com/songxychn/knife4j-next/pull/1096)）

Java、Spring Boot、Go、浏览器及 OpenAPI 的支持范围沿用上一版。（[兼容矩阵](https://knife4jnext.com/reference/compatibility)）

### 5.8.5

Java `5.8.5` 与 Knife4x Go `v0.10.2` 同步更新 OpenAPI 3 接口文档的请求参数表。

- 参数名列在实际参数名下显示 Schema 的 `title`，空白标题不占行，`description` 继续显示在说明列。（[#1088](https://github.com/songxychn/knife4j-next/pull/1088)）

Java、Spring Boot、Go、浏览器及 OpenAPI 的支持范围沿用上一版。（[兼容矩阵](https://knife4jnext.com/reference/compatibility)）

### 5.8.4

相较于 `5.8.3`，修复 Java 文档访问保护和 starter 兼容问题，并改善 OpenAPI 3 字段表的标题展示。Knife4x Go `v0.10.1` 同步共享 UI，并更新文档 URL 校验和语言偏好解析。

**Java**

- 修复文档 Basic Auth 路径匹配问题，补齐 MVC Gateway 文档资源和配置端点的保护，避免未认证请求创建 Session。（[#1066](https://github.com/songxychn/knife4j-next/pull/1066)）
- 修复 `knife4j-core` 对 Jackson 3 的硬依赖。修正 Jakarta `operationId` 的回退行为，将 Kotlin `is` 前缀定制限定在 Jackson 3 环境，并修复启用凭据时通配来源的 CORS 配置。（[#1066](https://github.com/songxychn/knife4j-next/pull/1066)）
- 收口聚合和 OAS3 WebMVC starter 的共享源码，统一 Maven 与冒烟测试中的版本来源。（[#1070](https://github.com/songxychn/knife4j-next/pull/1070)、[#1079](https://github.com/songxychn/knife4j-next/pull/1079)、[#1080](https://github.com/songxychn/knife4j-next/pull/1080)）

**共享 React UI 与 Knife4x Go**

- 请求体、响应体和数据模型的字段表在 JSON 字段名下显示属性的 Schema `title`，`description` 继续显示在说明列。（[#1086](https://github.com/songxychn/knife4j-next/pull/1086)）
- 精简本地存储协调和 React 热路径，收口表单与参数序列化、Schema 注册、调试、鉴权及文档导出的实现。（[#1068](https://github.com/songxychn/knife4j-next/pull/1068)、[#1069](https://github.com/songxychn/knife4j-next/pull/1069)、[#1081](https://github.com/songxychn/knife4j-next/pull/1081)、[#1082](https://github.com/songxychn/knife4j-next/pull/1082)、[#1083](https://github.com/songxychn/knife4j-next/pull/1083)、[#1084](https://github.com/songxychn/knife4j-next/pull/1084)、[#1085](https://github.com/songxychn/knife4j-next/pull/1085)）
- Go 的 `SpecURL` 与 `Specs[].URL` 统一拒绝反斜线和 URL 内的凭据。`UISettings.Language` 交由共享 UI 解析，不支持的值沿用语言检测。（[Go 配置参考](https://knife4jnext.com/knife4x/configuration)、[#1070](https://github.com/songxychn/knife4j-next/pull/1070)、[#1078](https://github.com/songxychn/knife4j-next/pull/1078)）

Java 8/17、Boot 2/3/4、Go 1.22 和 Gin 示例 Go 1.26+ 的支持范围沿用上版。UI 可消费 OpenAPI 3.0/3.1/3.2 JSON。源码构建使用 Bun `1.4.x`（最低 `1.4.4`）。（[兼容矩阵](https://knife4jnext.com/reference/compatibility)）

### 5.8.3

相较于 `5.8.2`，修复独立聚合的 Polaris 启动条件与服务查询，纳入共享 UI、构建与验证维护。配套 Knife4x Go `v0.10.0` 新增宿主配置能力。

**Java 独立聚合**

- Boot2、Boot3 Jakarta 与 Boot4 的 Polaris 模式修复 `service-url` 回退读取丢失赋值的问题，按 `knife4j.polaris.service-auth` 绑定鉴权配置；鉴权关闭时允许匿名实例查询，启用时仍校验用户名和密码并保留登录流程（PR [#1061](https://github.com/songxychn/knife4j-next/pull/1061)）。是否可匿名查询仍由 Polaris 服务端权限决定。
- Boot2 与 Jakarta 的相同聚合实现改为共享源码、分别编译进原模块，保留框架适配与既有发布坐标（PR [#1043](https://github.com/songxychn/knife4j-next/pull/1043)）。

**Knife4x Go 与共享 UI**

- Go `v0.10.0` 增加 `BasicAuth`、`Disabled`、静态多分组 `Specs`、`UISettings` 和 Markdown `Documents`。文档鉴权覆盖 UI 与配置中的本地 spec，业务鉴权和远端 spec 鉴权保持独立；`Disabled` 不会关闭宿主自行注册的 spec 路由。旧单 `SpecURL` / `BasePath` 接法保持兼容（PR [#1053](https://github.com/songxychn/knife4j-next/pull/1053)）。完整语义见[Go 配置参考](../knife4x/configuration.md)。
- 共享 UI 保留分组加载失败后的切换入口，拆分调试表单与预览组件，清理未使用的前端文件（PR [#1053](https://github.com/songxychn/knife4j-next/pull/1053)、[#1044](https://github.com/songxychn/knife4j-next/pull/1044)、[#1039](https://github.com/songxychn/knife4j-next/pull/1039)）。

**源码构建与验证**

- OAS3、Vue3、文档站及 Knife4x UI 同步改用稳定 Bun `1.4.x`（最低 `1.4.4`），不再要求单独安装 Node.js；直接消费 Maven 或 Go module 无需 JavaScript 运行时。补齐 WebJar 测试的 Undici 预加载与覆盖（PR [#1047](https://github.com/songxychn/knife4j-next/pull/1047)、[#1049](https://github.com/songxychn/knife4j-next/pull/1049)、[#1051](https://github.com/songxychn/knife4j-next/pull/1051)）。
- 收敛 smoke 模块证据与公开制品核验，增加文档与源码、配置示例及代理部署契约检查；保留 Schema Worker Chrome 启动失败诊断。诊断增强不等于已修复尚未定位的 CI Chrome 启动超时（PR [#1040](https://github.com/songxychn/knife4j-next/pull/1040)、[#1042](https://github.com/songxychn/knife4j-next/pull/1042)、[#1055](https://github.com/songxychn/knife4j-next/pull/1055)、[#1057](https://github.com/songxychn/knife4j-next/pull/1057)、[#1060](https://github.com/songxychn/knife4j-next/pull/1060)）。

**兼容边界**

Java 依赖、Boot2/3/4 矩阵、Java 8/17、Go 公共库 1.22 与 Gin 示例 1.26+ 下限沿用 `5.8.2` / Go `v0.9.2`。Maven/module 坐标、starter 默认配置与 OpenAPI 3.0/3.1/3.2 JSON 消费范围不变；springdoc 仍生成 3.0/3.1，不新增 YAML 或规范版本支持。浏览器仍为 OAS3 Chrome/Edge 112、Firefox 116、Safari/iOS Safari 17，OAS2 Chrome/Edge 117、Firefox 119、Safari/iOS Safari 17.4，不增加最低浏览器实机覆盖承诺。Schema Worker 部署继续要求保留 Worker/动态分块及既有 CSP、JavaScript MIME 配置。

### 5.8.2

相较于 `5.8.1`，改善窄屏导航、按需加载与键盘操作，修复数组自动示例和响应类型标签。配套 Knife4x Go `v0.9.2` 同步共享 React UI。

**共享 React UI**

- 数组自动示例优先生成一个元素，避免无约束数组只显示空数组；保留 `minItems` / `maxItems`、方向、预算及完整校验边界，作者提供的示例不变（PR [#1028](https://github.com/songxychn/knife4j-next/pull/1028)）。
- 响应类型标签同时保留实际类型和模型名，避免仅显示模型名而丢失数组等类型信息（PR [#1030](https://github.com/songxychn/knife4j-next/pull/1030)）。
- 800px 及以下采用抽屉导航，约束设置抽屉宽度；支持焦点进入、关闭后恢复焦点与背景隔离。重页面和离线导出按需加载，高亮库仅注册实际使用的语言；首次进入相应页面可能显示加载状态（PR [#1034](https://github.com/songxychn/knife4j-next/pull/1034)）。
- 补齐中英日控件名称、编辑器名称和标题层级，改善已定位的文字对比度；侧栏与 Schema 列宽支持键盘调整。调试页标签使用具名分组，将关闭/溢出操作置于 tablist 外，保留标签切换、关闭及键盘交互。不声明全站 WCAG 合规（PR [#1034](https://github.com/songxychn/knife4j-next/pull/1034)、[#1035](https://github.com/songxychn/knife4j-next/pull/1035)）。

**兼容维护与构建**

- OAS2 Vue3 增加标准滚动条样式与 WebKit 条件回退，继续仅做兼容维护（PR [#1034](https://github.com/songxychn/knife4j-next/pull/1034)）。
- Demo 基础镜像改用官方地址，保留原版本；移除过时工具链残留与未参与实际 reactor 的 smoke 目录，当前 Java 验证包含 13 个有效 smoke 模块。增加当前入口版本文案检查并收窄纯文档 CI 范围（PR [#1031](https://github.com/songxychn/knife4j-next/pull/1031)、[#1022](https://github.com/songxychn/knife4j-next/pull/1022)、[#1021](https://github.com/songxychn/knife4j-next/pull/1021)、[#1023](https://github.com/songxychn/knife4j-next/pull/1023)、[#1024](https://github.com/songxychn/knife4j-next/pull/1024)）。

**兼容边界**

Java 依赖、Boot2/3/4 矩阵、Java 8/17、Go 公共库 1.22 与 Gin 示例 1.26+ 下限沿用 `5.8.1` / Go `v0.9.1`。Maven/module 坐标、Go Handler API/路由、starter 默认配置与 OpenAPI 3.0/3.1/3.2 JSON 消费范围不变；springdoc 仍生成 3.0/3.1，不新增 YAML 或规范版本支持。浏览器仍为 OAS3 Chrome/Edge 112、Firefox 116、Safari/iOS Safari 17，OAS2 Chrome/Edge 117、Firefox 119、Safari/iOS Safari 17.4，不增加最低浏览器实机覆盖承诺。源码构建仍要求稳定 Node `26.x`；Schema Worker 部署继续要求保留 Worker/动态分块及既有 CSP、JavaScript MIME 配置。

### 5.8.1

相较于 `5.8.0`，修复共享 React UI 的 Schema 引用、正则诊断、Markdown 路由及导出问题，改善布局与保存反馈。配套 Knife4x Go `v0.9.1` 同步相同 UI。

**共享 React UI 修复**

- 修复离线 Schema 按 retrieval URI 预加载后，通过另一文档声明的 `$id` 编译引用失败；使用公开 URI/media 插件查询当前 owner 的内存资源，补齐 owner / generation 交接、无效依赖恢复和卸载重载隔离。保留离线拒绝、资源身份、预算、取消及 OAS 3.1/3.2 既有边界（PR [#1015](https://github.com/songxychn/knife4j-next/pull/1015)）。
- Java 正则无法在浏览器 ECMAScript 编译时，提供字段级诊断及原始字段位置，保留手工输入（PR [#998](https://github.com/songxychn/knife4j-next/pull/998)）。
- 修复 `markdown` 标签的接口与文档工具路由冲突，保留既有接口定位和工具入口（PR [#1014](https://github.com/songxychn/knife4j-next/pull/1014)）。
- 优化接口文档、参数表、OpenAPI 与代码视图的宽度和内部滚动，保留 OAS2 调试响应高度显示修复；补齐配置保存成功/失败反馈，简化存储互斥与缓存清理协调（PR [#990](https://github.com/songxychn/knife4j-next/pull/990)、[#996](https://github.com/songxychn/knife4j-next/pull/996)、[#997](https://github.com/songxychn/knife4j-next/pull/997)、[#999](https://github.com/songxychn/knife4j-next/pull/999)）。

**依赖与维护**

- 更新 marked `18.1.2`、URI `1.4.0`、i18next 与 docx `9.15.0`，修复 Markdown 边界、URI 身份隔离、multipart 标签插值和合法 Word XML 输出（PR [#1008](https://github.com/songxychn/knife4j-next/pull/1008)、[#1010](https://github.com/songxychn/knife4j-next/pull/1010)、[#1011](https://github.com/songxychn/knife4j-next/pull/1011)、[#1012](https://github.com/songxychn/knife4j-next/pull/1012)）。
- 测试框架升级 Vitest 5，保留原有 mock 历史、配置隔离与测试语义；收窄 CI 变更分流、修复 PR 比较基线并加入生产 Schema Worker 浏览器门禁。拆分请求发送/响应消费和外部资源解析/遍历，增加聚合共享实现一致性检查（PR [#986](https://github.com/songxychn/knife4j-next/pull/986)、[#987](https://github.com/songxychn/knife4j-next/pull/987)、[#988](https://github.com/songxychn/knife4j-next/pull/988)、[#989](https://github.com/songxychn/knife4j-next/pull/989)、[#995](https://github.com/songxychn/knife4j-next/pull/995)、[#1013](https://github.com/songxychn/knife4j-next/pull/1013)）。

**兼容边界**

Java 依赖、Boot2/3/4 矩阵、Java 8/17、Go 公共库 1.22 与 Gin 示例 1.26+ 下限沿用 `5.8.0` / Go `v0.9.0`。Maven/module 坐标、Go Handler API/路由、starter 默认配置与 OpenAPI 3.0/3.1/3.2 JSON 消费范围不变；springdoc 仍生成 3.0/3.1，不新增 YAML 或规范版本支持。浏览器仍为 OAS3 Chrome/Edge 112、Firefox 116、Safari/iOS Safari 17，OAS2 Chrome/Edge 117、Firefox 119、Safari/iOS Safari 17.4，不增加最低浏览器实机覆盖承诺。源码构建仍要求稳定 Node `26.x`；Schema Worker 部署继续要求保留 Worker/动态分块及既有 CSP、JavaScript MIME 配置。

### 5.8.0

相较于 `5.7.10`，新增完整单接口 Markdown 复制与 Java OAS3 WebMVC 启动摘要，修复 Schema 示例生成与 MVC Gateway 服务发现刷新。配套 Knife4x Go `v0.9.0` 同步共享 React UI。

**共享 React UI**

- 单接口「复制文档 Markdown」复用完整文档的请求/响应字段与示例导出规则，保留 H1 标题，省略封面、目录及其他接口；不完整内容需确认并保留诊断，切换接口或文档时取消过期准备（PR [#970](https://github.com/songxychn/knife4j-next/pull/970)）。
- 修复对象候选截断使调试 Body 留空，以及合法 allOf 无类型字符串约束重复搜索的问题；普通千字段对象在安全预算内生成完整示例，保留作者示例、方向、授权资源图和完整根校验（PR [#965](https://github.com/songxychn/knife4j-next/pull/965)、[#967](https://github.com/songxychn/knife4j-next/pull/967)、[#975](https://github.com/songxychn/knife4j-next/pull/975)）。
- Schema 会话在同源 ES module Worker 中执行，保持取消与有界时限。部署须保留 Worker 及其动态分块，允许相应 `worker-src` / `script-src` 并返回正确 JavaScript MIME；加载失败有诊断，不回退主线程执行。Go 宿主内联配置仍须遵循原有 CSP 授权方式，详见 [部署说明](https://knife4jnext.com/guide/deployment)。

**Java starter**

- OAS3 WebMVC（Boot2/3/4）应用启动完成后默认在 INFO 输出 banner、实际版本与增强/文档屏蔽/Basic Auth 配置摘要；`knife4j.banner=false` 可关闭。凭据只显示配置状态；摘要不证明鉴权或屏蔽实际生效，不改变现有访问控制。不扩展到 OAS2、WebFlux、Gateway 或独立聚合（PR [#972](https://github.com/songxychn/knife4j-next/pull/972)）。
- Boot3.5 MVC Gateway 的 DISCOVER 文档列表增加 5 秒按需缓存刷新，保留事件刷新；并发共用刷新，查询异常保留旧快照，首次查询失败返回 503。MANUAL 路径不变，不新增定时任务、配置项或动态路由承诺（PR [#971](https://github.com/songxychn/knife4j-next/pull/971)）。

**源码工具链与维护**

- OAS3、OAS2 Vue3、文档站与 Knife4x UI 同步统一要求稳定 Node `26.x`，CI 覆盖 `26.0.0` 与 26 当前补丁。仅影响源码开发、构建与测试；直接消费 Maven 包或 Go module 无需 Node。历史版本的构建要求保持原样（PR [#977](https://github.com/songxychn/knife4j-next/pull/977)）。
- OAS2 Vue3 移除多余 Node 兼容插件，保持浏览器目标；新增示例搜索同预算评估工具，不将局部测量宣称为完整产品性能提升（PR [#966](https://github.com/songxychn/knife4j-next/pull/966)、[#973](https://github.com/songxychn/knife4j-next/pull/973)）。

**兼容边界**

Java 依赖与 Boot2/3/4 矩阵沿用 `5.7.10`；Java 8/17、Go 公共库 1.22、Gin 示例 1.26+、坐标及 Go Handler API/路由保持不变。浏览器要求沿用上一版：OAS3 Chrome/Edge 112、Firefox 116、Safari/iOS Safari 17；OAS2 Chrome/Edge 117、Firefox 119、Safari/iOS Safari 17.4，不增加最低浏览器实机覆盖承诺。仍消费既有 OpenAPI 3.0/3.1/3.2 JSON，springdoc 仍生成 3.0/3.1，不新增 YAML 或规范版本支持。

### 5.7.10

相较于 `5.7.9`，纳入 Boot4/Jackson 依赖修补、共享 React UI 的 Schema 示例生成预算修复，以及 OAS2 和构建链依赖维护。配套 Knife4x Go 版本为 `v0.8.9`。

**Java Boot4 依赖**

- Boot4 WebMVC、独立聚合、Gateway、对应 smoke 及 Demo 从 Boot `4.0.8` 升至 `4.1.2`；Cloud 保持 `2025.1.3`，springdoc 保持 `3.0.3`，Java 下限仍为 17（PR [#944](https://github.com/songxychn/knife4j-next/pull/944)）。
- Jackson 2 BOM 对齐 `2.22.4`、Jackson 3 BOM 对齐 `3.1.8`，修补 `CVE-2026-110879` 并补充泛型类型参数校验回归。Boot `4.1.2` 自带的 Jackson 仍受影响；消费方旧 BOM 也可能覆盖 starter 的修补版本，须按 [Jackson 告警处理](https://knife4jnext.com/guide/faq#jackson-依赖告警处理) 核对最终依赖树。
- Boot2/3 发布依赖不作本轮升级；不改变历史发布制品，不作所有组件“无漏洞”承诺。

**共享 React UI 与依赖维护**

- Schema 示例生成复用同一对象展开中的属性候选，跳过相同完整/最小属性集合的重复搜索及无子属性叶节点的方向遍历，修复普通宽对象过早耗尽预算。回归覆盖 OAS 3.1/3.2 的 100 字段对象请求/响应示例；保留预算限制、取消、作者示例和校验语义（PR [#950](https://github.com/songxychn/knife4j-next/pull/950)）。Java OAS3 WebJar 与 Go 内嵌 UI 均纳入此修复。
- OAS3 构建/测试链修补 Babel、js-yaml 等依赖；OAS2 Vue3 修补 `follow-redirects`、`pbkdf2`、`qs`、`probe-image-size` 等间接依赖（PR [#951](https://github.com/songxychn/knife4j-next/pull/951)、[#952](https://github.com/songxychn/knife4j-next/pull/952)）。文档站同步 Vue 与构建链安全维护（PR [#953](https://github.com/songxychn/knife4j-next/pull/953)）。

**Demo 与镜像通道**

- Boot2 Demo 专用 POM 对齐 Tomcat `9.0.123`、Jackson `2.18.12`、Spring `5.3.39`、Logback `1.2.13`、SnakeYAML `1.33`、Log4j API/桥接 `2.25.5`、ClassGraph `4.8.112`，保留 Boot `2.7.18`、Java 8、Springfox 及原有 Demo 功能（PR [#955](https://github.com/songxychn/knife4j-next/pull/955)、[#958](https://github.com/songxychn/knife4j-next/pull/958)）。这些版本覆盖只作用于不可发布的 Demo，不会传递给 Boot2 starter 消费者；旧支持线剩余风险见 [安全评估](https://github.com/songxychn/knife4j-next/blob/master/knife4j/knife4j-demo-openapi2/SECURITY-ASSESSMENT.md) 与 [#957](https://github.com/songxychn/knife4j-next/issues/957)。
- 新增独立 Demo 镜像通道，同一 master SHA 的 Build 与两套候选验收通过后才推广 `demo` 标签；正式 Release 仍在公开制品核验后构建版本标签和 `latest`（PR [#960](https://github.com/songxychn/knife4j-next/pull/960)）。镜像发布不代表线上环境已经更新。

**兼容边界**

浏览器要求沿用 Java `5.7.9` / Go `v0.8.8`：OAS3 为 Chrome/Edge 112、Firefox 116、Safari/iOS Safari 17；OAS2 为 Chrome/Edge 117、Firefox 119、Safari/iOS Safari 17.4，不新增旧浏览器补齐或实机覆盖承诺。Java 8/17、Go 1.22、Gin 示例 Go 1.26+、Maven/module 坐标、公开 API、路由、starter 默认配置及 OpenAPI 3.0/3.1/3.2 消费范围保持不变；springdoc 仍生成 3.0/3.1，不承诺生成 3.2。

### 5.7.9

`5.7.9` 纳入两条前端线的依赖维护，以及 JSONPath 取值、Markdown 引用块、UTF-8 Schema 引用和深层 Schema 分析修复。配套 Knife4x Go 版本为 `v0.8.8`。**两条 UI 的浏览器下限均较 5.7.8 提高，升级前必须检查浏览器环境；本版本不承诺旧浏览器无感兼容。**

**浏览器兼容要求**

| UI / 产物 | 最低浏览器版本 | 调整原因 |
| --- | --- | --- |
| OAS3 React：Java OAS3 WebJar、Knife4x Go `v0.8.8` | Chrome / Edge `112`、Firefox `116`、Safari / iOS Safari `17` | JSONPath 11 需要原生 `RegExp` `v` 标志 |
| OAS2 Vue3：Java OAS2 WebJar | Chrome / Edge `117`、Firefox `119`、Safari / iOS Safari `17.4` | Mermaid 12 解析依赖需要原生 `Object.groupBy` |

OAS2 在 `5.7.8` 的下限为 Chrome/Edge `111`、Firefox `114`、Safari `16.4`；OAS3 原构建目标为 Chrome `87`、Edge `88`、Firefox `78`、Safari `14`，不能继续按这些旧目标判断新版本可用性。构建不会为上述原生 API 提供旧浏览器补齐。最低版本依据 API 兼容数据制定，不代表每个最低版本或 Safari/Firefox 都已逐一实机验收；合并记录中的 Chromium 验证不等于全浏览器验收。详见[兼容矩阵](https://knife4jnext.com/reference/compatibility#浏览器基线)。

**OAS3 React / Schema 修复与维护**

- JSONPath 更新至 `11.2.1`：修复带逗号、转义引号或反斜杠键名的取值，以及空切片错误匹配；继续禁用表达式求值，只接受唯一的 string/number/boolean 结果（PR #931）。
- marked 更新至 `18.1.1`：修复引用块中的标题、分隔线、HTML 块或注释之后，普通段落被错误纳入引用的问题；保留同步解析、清洗与导出契约（PR #932）。
- URI 库更新至 `1.3.9`：修复 UTF-8 百分号编码的相对 `$ref` 被误判为未授权外部资源，以及等价 `$id` 冲突漏检；保持离线注册与精确授权边界（PR #926）。
- Schema 请求/响应方向分析改用显式栈，避免长引用链提前触发 JavaScript 栈溢出；保留 2048 层预算及超限诊断，不扩大支持深度（提交 `f2423622`）。
- 更新 DOMPurify、i18next / react-i18next、react-resizable 及测试/lint 工具，保持语言同步、订阅清理与字段列拖动行为（PR #936、#938）。

**OAS2 Vue3 兼容维护**

- 升级 Ant Design Vue 4、vue-i18n 11、Pinia 4、Vue Router 5、Ace、Babel 8 与 marked 18，适配既有布局、路由、状态、文档渲染及代码生成；保留复杂标题的旧 Markdown 锚点和生成代码的泛型。
- Mermaid 升级至 12，采用新版默认主题、外观与 ELK 布局，图表视觉效果可能变化。OAS2 仍只做兼容维护，不新增 OpenAPI 支持范围。

**Java、Go 与源码构建**

- Java 依赖、Maven 坐标、starter 默认配置、Java 8 / 17 下限均沿用 `5.7.8`。Boot3 Jakarta 生成器继续要求 Boot `3.4.7+` / `3.5.1+`（Framework `6.2.8`）；springdoc 保持 `1.8.0` / `2.9.1` / Boot4 `3.0.3`。
- Knife4x Go `v0.8.8` 同步共享 React UI；公共库仍为 Go `1.22`，module、`Config`、`NewHandler` 和路由语义不变，独立 Gin 示例仍需 Go `1.26+`。
- Vue3 及完整源码构建要求 Node `^24.15.0 || >=26.0.0`（不支持 Node 25）；独立 OAS3 工具链及 Knife4x UI 同步继续要求 Node `22.13+` 或 `24+`。直接使用 Maven 包或 Go module 无需安装 Node。

OpenAPI 3.0 / 3.1 / 3.2 消费范围不变，生产 springdoc 仍生成 3.0 / 3.1，不承诺生成 3.2。历史发布版本的浏览器与依赖要求不反向改变。

### 5.7.8

`5.7.8` 纳入已合并的 springdoc / Boot BOM 兼容修复、Schema 字段展示与 WebJar 构建修复。同步发布 Knife4x Go `v0.8.7`。**Boot3 Jakarta 生成器支持下限调整，升级前须检查 Boot / Framework 组合。**

**Java 兼容与发布产物**

- Boot3 Jakarta MVC、WebFlux、独立聚合升级至 springdoc `2.9.1`；Swagger Jakarta annotations / models / core 统一为 `2.2.55`，使用真实 Boot BOM 编译和验证（PR #872）。Boot 3.4 线要求 `3.4.7+`，Boot 3.5 线要求 `3.5.1+`，共同要求 Framework `6.2.8`；Boot `3.5.0` 不满足此下限。Gateway 保持各自既有 Cloud/Boot 组合。Java 8 / 17 下限不变，Boot4 springdoc 仍为 `3.0.3`。
- OAS 3.1 raw Java `Object` 字段与 `List<Object>` 元素默认不声明对象类型，允许任意 JSON 值。需保留对象约束的应用可显式配置 `springdoc.explicit-object-schema=true` 或字段级 `@Schema(type = "object")`，见[迁移配置](https://knife4jnext.com/reference/configuration#生成-openapi-3-1-文档)。
- 修复 React WebJar 热工作区消费旧 core/schema 编译产物：显式构建当前源码，编译失败在 Vite 前停止（PR #871）。
- OAS2 Vue3 工具链迁移至 Vite `8.3.4`，JS/CSS 最低浏览器提高至 Chrome/Edge `111`、Firefox `114`、Safari `16.4`；仅适用于 OAS2 Vue3，React UI 浏览器要求不变（PR #881）；修复增量 WebJar 打包残留旧分块、图标、gzip 和源码包生命周期问题，保护外部符号链接目标（PR #882）。OAS2 仍为兼容维护。
- 发布工作流固定 Maven `3.9.16`，支持未发布既有标签的恢复，并校验目标主构件未发布；本次沿用已合并的发布流程（PR #873）。

**共享 React UI 与 Go**

- Schema 字段说明列展示枚举与默认值，长枚举展开后不再重复显示摘要（PR #876）。
- OAS3 编译器通过 `@typescript/native`（TypeScript `7.0.2`）/ `typescript`（`@typescript/typescript6` `6.0.2`）双别名迁移，保留既有输出目标、包入口和公开 API（PR #878）。
- Knife4x Go `v0.8.7` 同步上述共享 UI 与重新构建的内嵌资产；公共库保持 Go `1.22`、module、Handler API 与路由语义。独立 Gin 示例更新依赖并要求 Go `1.26+`，不会将其依赖传递给公共库（PR #875）。

OpenAPI 3.0 / 3.1 / 3.2 消费范围保持不变，生产 springdoc 仍生成 3.0 / 3.1，不承诺生成 3.2。历史版本的依赖与兼容记录保持原样。

### 5.7.7

`5.7.7` 是基于 `5.7.6` 的向后兼容补丁版本，纳入已合并的 Java 依赖维护、共享 React UI 工具链迁移与 WebJar 增量打包修复。同步发布 Knife4x Go `v0.8.6`。

**Java 与发布产物**

- Boot4 线更新至 Spring Boot `4.0.8` / Spring Cloud `2025.1.3`，并更新 SLF4J `2.0.20`、Lombok `1.18.48`、Gson `2.14.0` 与 commons-lang3 `3.21.0`（PR #845）。Java 8 / 17 下限与 Boot 2 / 3 / 4 支持边界保持不变；Boot3 Jakarta 线继续使用 springdoc `2.8.9`，其升级另由 issue #844 跟踪。
- 修复 React WebJar 增量构建遗留旧分块、源码包生命周期回跳清空输出的问题，并保护根符号链接的外部目标（PR #855）。

**共享 React UI 与开发工具**

- 更新前端同主版本依赖，更新 docx（PR #843、#847）；迁移 React Router `7.18.4`、Vite `8.3.4`、ESLint `10`、React `19.3.0` 与 Ant Design `6.6.5`，适配路由、页签滚动与组件接口；Tag、边框等细节随组件基线更新（PR #849、#851、#853、#857、#859、#861、#864）。
- 外部资源面板替换弃用的 List 组件，保留精确 URI 授权、默认拒绝和 registry-only 解析边界（PR #865）。
- OAS3 三个工作区统一使用 TypeScript `6.0.3`，迁出弃用编译配置并收紧 Web Crypto 字节数组类型；core 输出目标由 ES5 调整为 ES2015，不再提供 ES5 降级输出，包入口与公开 API 保持，Vite UI 编译目标保持（PR #867）。前端开发与 Knife4x UI 同步工具要求 Node `22.13+` 或 `24+`。

OpenAPI 3.0 / 3.1 / 3.2 消费范围保持不变，OAS2 继续兼容维护。Knife4x Go `v0.8.6` 纳入同一套共享 UI，保持 Go `1.22`、module、Handler API 与路由语义不变。

### 5.7.6

`5.7.6` 是基于 `5.7.5` 的向后兼容补丁版本，修复 React 调试页的 JavaScript 格式化与表单快照写入，并收敛表单状态恢复与测试边界。同步发布 Knife4x Go `v0.8.5`。

**React UI（OAS3）**

- 调试页手写 JavaScript 格式化改为懒加载 Prettier，保留正则与 ASI 语义；过期异步结果不能覆盖新编辑（PR [#837](https://github.com/songxychn/knife4j-next/pull/837)，issue [#836](https://github.com/songxychn/knife4j-next/issues/836)）。
- JSON 格式化保留大整数、重复键、转义与请求体空白等词法细节；XML/HTML 保留原文并拒绝不安全格式化（同上）。
- 无 Web Locks 时合并相邻同键表单快照，保留删除、读改写、清理及 generation fence 顺序（同上）。
- 收敛表单状态恢复为整体替换，并补充 unit 与真实 React/jsdom 集成回归（同上）。

OpenAPI 3.1 / 3.2 消费契约与 Java 依赖基线不变。Knife4x Go 同步发布 `v0.8.5`，纳入同一套共享 React UI 变更。

### 5.7.5

`5.7.5` 是基于 `5.7.4` 的向后兼容补丁版本，统一 React UI 的 JSON 示例与预览层级折叠体验，并修正请求预览词法保真与空容器折叠。同步发布 Knife4x Go `v0.8.4`。

**React UI（OAS3）**

- 请求/响应 JSON 示例、调试逻辑数据与 OpenAPI 原文统一为层级折叠：根层展开、非空子容器默认折叠，支持逐节点展开、全部展开和收起到第一层；JSON 请求预览接入同一查看器，JSON Body 编辑器补齐逐节点折叠（PR [#833](https://github.com/songxychn/knife4j-next/pull/833)，issue [#832](https://github.com/songxychn/knife4j-next/issues/832)）。
- 普通 JSON 展示通过词法 token 排版，保留大整数、重复键和转义；发送原文及显式请求预览保留原始空白；空对象/数组不提供折叠操作（同上）。

OpenAPI 3.1 / 3.2 消费契约与 Java 依赖基线不变。Knife4x Go 同步发布 `v0.8.4`，纳入同一套共享 React UI 变更。

### 5.7.4

`5.7.4` 是基于 `5.7.3` 的向后兼容补丁版本，修复 React UI 的 OAS 3.2 标签 Tooltip 重复名称，改进 OAS 3.2 文档 Schema 元校验错误定位，并改进普通 JSON 示例默认展示与调试 JSON 响应折叠。同步发布 Knife4x Go `v0.8.3`。

**React UI（OAS3）**

- OAS 3.2 标签 Tooltip：菜单显示标题与原始 `name` 相同时不再重复展示名称；无描述及其他元数据时不创建 Tooltip（PR [#826](https://github.com/songxychn/knife4j-next/pull/826)，issue [#823](https://github.com/songxychn/knife4j-next/issues/823)）。
- OAS 3.2 文档 Schema 元校验失败时给出原始文档 URI、JSON Pointer 与 Schema 关键字定位，并修复方向过滤后诊断索引误定位（PR [#828](https://github.com/songxychn/knife4j-next/pull/828)，issue [#824](https://github.com/songxychn/knife4j-next/issues/824)）。
- 普通 JSON 单示例默认展示逻辑数据，通过「查看发送原文（同一示例）」查看发送文本，并保留标题旁说明（PR [#827](https://github.com/songxychn/knife4j-next/pull/827)，issue [#825](https://github.com/songxychn/knife4j-next/issues/825)）。
- 调试普通 JSON 响应增加节点折叠、默认展开第一层、字段说明列与悬浮高亮；等价 cURL 默认折叠并优化排版（PR [#830](https://github.com/songxychn/knife4j-next/pull/830)，issue [#829](https://github.com/songxychn/knife4j-next/issues/829)）。

OpenAPI 3.1 / 3.2 消费契约与 Java 依赖基线不变。Knife4x Go 同步发布 `v0.8.3`，纳入同一套共享 React UI 变更。

### 5.7.3

`5.7.3` 是基于 `5.7.2` 的向后兼容补丁版本，修复 React UI 的 OAS 3.2 标签菜单重复名称、首页服务地址明细默认展开导致的布局拥挤，以及窄窗口首页统计卡片与外壳横向溢出。同步发布 Knife4x Go `v0.8.2`。

**React UI（OAS3）**

- OAS 3.2 标签菜单优先显示 `summary`，缺省时显示 `name`；仅当当前可见标签展示标题相同时补充原始名称以区分，避免普通标签同时显示为名称和 `name: "..."` 重复行（PR [#817](https://github.com/songxychn/knife4j-next/pull/817)，issue [#816](https://github.com/songxychn/knife4j-next/issues/816)）。
- 首页服务地址默认展示名称、最终地址和描述，将来源、声明 URL、替换结果、解析地址及文档位置收进默认折叠的解析详情，缓解双 Server / 长 URL 撑高布局（PR [#818](https://github.com/songxychn/knife4j-next/pull/818)，issue [#815](https://github.com/songxychn/knife4j-next/issues/815)）。
- 窄窗口下统计卡片按首页内容区宽度切换列数，并约束外壳宽度，避免 768px 分屏窗口横向溢出（PR [#820](https://github.com/songxychn/knife4j-next/pull/820)，issue [#819](https://github.com/songxychn/knife4j-next/issues/819)）。

OpenAPI 3.1 / 3.2 消费契约与 Java 依赖基线不变。Knife4x Go 同步发布 `v0.8.2`，纳入同一套共享 React UI 修复。

### 5.7.2

`5.7.2` 是基于 `5.7.1` 的向后兼容补丁版本，修复 Vue3 网关路由头拼写与 Tag 名称搜索展开，并按 Vue2 能力基线澄清文档缺口。

**Vue3（OAS2 兼容维护）**

- 聚合调试发送的网关路由头从错误拼写 `knfie4j-gateway-request` 改回 `knife4j-gateway-request`，与 Vue2、React 及 Java `RouteDispatcher` 对齐（PR [#813](https://github.com/songxychn/knife4j-next/pull/813)）。
- 侧边栏搜索在 Tag 名称命中时展开该 Tag 全部子接口，对齐 Vue2 `searchKey` 行为（PR [#813](https://github.com/songxychn/knife4j-next/pull/813)）。

**文档**

- 以 `legacy/vue2` 为能力基线重写缺口表述：React 已实现的 `enable-version` / `enable-request-cache`、三端均无独立 Postman Collection 导出器、跨分组搜索不是 Vue2 能力等（PR [#813](https://github.com/songxychn/knife4j-next/pull/813)）。

OpenAPI 3.1 / 3.2 消费契约与 Java 依赖基线不变。Knife4x Go 仍为 `v0.8.1`，本版本不发布 Go 补丁。

### 5.7.1

`5.7.1` 是基于 `5.7.0` 的向后兼容补丁版本，修复 OAS 3.1 SchemaEngine 在元校验失败后再次评估可能错误放行的问题。

**SchemaEngine 元校验（React UI）**

- 同一次登记内对非法 Schema 元数据保持稳定拒绝；重试、别名或不同指针不能绕过已失败的元校验。仅粘滞 `InvalidSchemaError`，预算 / `AbortSignal` 失败可恢复，`unregister` / `dispose` 或修正后重新登记可恢复（PR [#810](https://github.com/songxychn/knife4j-next/pull/810)，issue [#786](https://github.com/songxychn/knife4j-next/issues/786)）。

### 5.7.0

`5.7.0` 是基于 `5.6.1` 的向后兼容次版本，发布 OpenAPI 3.2.x 文档消费能力，并保持现有 OpenAPI 3.0.x / 3.1.x、OAS2 兼容维护线和 Java 依赖矩阵。

**OpenAPI 3.2 消费（React UI）**

- 合法 3.2 文档走独立解析、资源图、Schema 会话、导出与变化跟踪，不降级成 3.1（总路线 [#767](https://github.com/songxychn/knife4j-next/issues/767)，验收 PR [#807](https://github.com/songxychn/knife4j-next/pull/807)）。
- 支持 QUERY 固定字段、`additionalOperations` 自定义方法、层级 tags、server `name`、response `summary`、`dataValue` / `serializedValue`、`discriminator.defaultMapping`、XML `nodeType`、querystring、multipart 位置编码、顺序媒体，以及安全方案 URI 引用与 Device Authorization。
- SchemaEngine 执行官方 3.2 方言与 JSON Schema 2020-12；根级 `jsonSchemaDialect` 省略时按 OpenAPI 正文默认使用 `oas/3.1/dialect/base`，未知方言拒绝执行（PR [#808](https://github.com/songxychn/knife4j-next/pull/808)）。
- 单接口导出、HTML / Markdown / DOC / DOCX 离线快照与变化协议 `oas3.2-v1` 均与 3.0 / 3.1 基线隔离。
- WebJar `doc.html`、聚合 disk 与 Knife4x SpecURL 可承载合法 3.2 JSON；starter 真实 `/v3/api-docs` 仍是当前 springdoc 的 3.0 / 3.1 输出，不把版本字符串改成 3.2 冒充生成。

**调试体验（React UI）**

- 调试页 OAS 3.2 Server 解析详情默认收起，只保留选择 Server 下拉；存在 diagnostics 时仍默认展开。

**兼容范围与迁移**

Java 生产依赖仍为 springdoc `1.8.0` / `2.8.9` / Boot4 `3.0.3`。本版本不升级生成器，也不改变 starter 默认配置。Vue3 UI 继续只维护 OAS2。支持矩阵、浏览器限制与最小夹具见 [OpenAPI 3.2 支持与迁移](https://knife4jnext.com/guide/openapi32)。

> 外部资源仍受精确授权、CORS 与预算约束；浏览器不能直接设置 Cookie Header 或由 JavaScript 注入 mutualTLS 客户端证书，Webhook 仅作入站契约展示，不主动发送。示例生成不是通用 JSON Schema 求解器。

### 5.6.1

`5.6.1` 是基于 `5.6.0` 的向后兼容补丁版本，修复 OAS 3.1 文档在非 ASCII 分组名下把入口文档自引用 `$ref` 误判为未授权外部资源的问题。

**OAS 3.1 资源身份（React UI）**

- 登记与查找 http(s) Schema 身份时按 UTF-8 解码百分号路径，使中文等非 ASCII 分组的绝对自引用 `$ref` 与入口文档 retrieval URI 视为同一资源，不再触发外部资源拒绝与整篇接口降级（PR #798，issue #792）。

### 5.6.0

`5.6.0` 是基于 `5.5.0` 的向后兼容次版本，新增浏览器登录会话调试与目录交互能力，保持 Java 依赖矩阵和现有 OpenAPI 支持范围。

**接口调试与文档体验（React UI）**

- OAS 3.1 调试新增“浏览器会话”Cookie 来源，可复用登录请求建立的浏览器会话；旧缓存仍按手填模式恢复，默认同源，跨 origin 需显式选择 `include` 并满足服务端 CORS 和浏览器 Cookie 策略。浏览器 Cookie 值不进入预览或历史，cURL 提示需另行配置会话，手填 Cookie 真实发送仍阻断（PR #763，issue #718）。
- 枚举下拉框支持输入过滤，便于在较多候选值中定位选项（PR #757，issue #747）。
- 滚动接口目录时吸顶当前分组标题，保持长目录中的分组上下文（PR #762，issue #746）。
- 区分 Schema 根节点与真实 `items` 字段，避免根节点名称造成误解（PR #761，issue #748）。

支持范围与浏览器会话限制见 [OpenAPI 3.1 支持与迁移](https://knife4jnext.com/guide/openapi31)。本版本不改变 Maven 坐标、Java 依赖基线或 OAS2 兼容维护策略。

### 5.5.0

`5.5.0` 是基于 `5.4.0` 的向后兼容次版本，重点发布 OpenAPI 3.1.x 的文档消费、JSON Schema 2020-12、受控跨文档资源、调试诊断与导出能力，并保持现有 OpenAPI 3.0.x、OAS2 兼容维护线和 Java 依赖矩阵。

**OpenAPI 3.1 与 JSON Schema（React UI）**

- 引入文档级 SchemaEngine 会话，支持 OAS 3.1 Base Dialect 与 JSON Schema Draft 2020-12，将布尔 Schema、类型联合、`const`、组合/条件关键字与动态引用接入数据模型和接口字段树（PR #682、#687、#689、#692、#694）。
- 补齐 `paths`、`components`、`webhooks` 和 Reference Object 语义；规范扩展及未知关键字的普通载荷保持 opaque，不生成伪接口，也不将其中的 Schema 保留名误注册为资源（PR #717、#738、#743、#750）。
- 受控加载跨文档资源，按 retrieval URI、`$id`、anchor 与方言构建固定资源图；默认拒绝外部请求，仅按用户授权的精确 URI 无凭据加载，保留累计预算、撤销与过期操作隔离（PR #727、#750）。

**示例与接口调试（React UI）**

- 保留作者示例并报告不一致，无作者示例时在预算内生成经过 SchemaEngine 验证的确定性候选；无法解析的作者示例引用明确告警，不以生成值静默替换（PR #715、#750）。
- JSON 请求体、非 body Parameter、urlencoded 与 multipart Body 接入 Schema 诊断及规范序列化；修正 Header 字面值、结构化表单实际发送存在性和必填空值判断，保留针对当前请求快照的显式负向测试放行（PR #696、#716、#728、#730、#750）。
- JSON 响应按状态码、媒体类型及其参数选择 Schema，提供非阻断诊断；已授权外部 Response 可用于文档字段、示例与响应诊断（PR #713、#750）。

**单接口下载、变化提示与离线文档（React UI）**

- 完整资源图下可下载 OAS 3.1 单接口 OpenAPI JSON，保留 Schema 资源基址、默认 Server、OAuth 相对地址与 Link 调用上下文，并支持编码 anchor 和导出后重新载入；无法等价闭合时明确阻止下载（PR #732、#733、#750）。
- OAS 3.1 接口变化提示使用固定完整资源图生成语义指纹，并与 OAS 3.0 基线隔离；资源缺失或存在诊断时不建立错误基线（PR #736）。
- HTML、Markdown、DOC、DOCX 统一使用不可变 OAS 3.1 快照，离线入口复用同一 3.1.x 版本判断；资源或作者示例无法完整消费时取消，或明确标记降级/不完整（PR #734、#742、#750）。

**其他修复**

- 修复长全限定类型名及悬浮说明挤压字段列、溢出视口的问题，保留完整类型信息（PR #731，issue #729）。
- 独立聚合转发保留目标 Host 的端口，避免非默认端口场景下游识别错误（PR #680，issue #679）。

**兼容范围与迁移**

Boot 3 WebMVC/WebFlux + springdoc `2.8.9` 显式开启 3.1，以及 Boot 4 WebMVC + springdoc `3.0.3` 默认/显式 3.1，均有真实生成文档和端到端验证；Boot 2 + springdoc `1.8.0` 保持生成 OAS 3.0（PR #737）。支持矩阵、开启方式与迁移示例见 [OpenAPI 3.1 支持与迁移](https://knife4jnext.com/guide/openapi31)。

> 本版本不支持 OpenAPI 3.2 或任意自定义方言/词汇执行。外部资源仍受精确授权、CORS 与预算约束；浏览器不能直接设置 Cookie Header 或由 JavaScript 注入 mutualTLS 客户端证书，Webhook 仅作入站契约展示，不主动发送。示例生成不是通用 JSON Schema 求解器，具体限制以支持矩阵为准。

### 5.4.0

`5.4.0` 是基于 `5.3.3` 的向后兼容次版本，补齐接口工作区、本地数据治理、单接口 OpenAPI 下载与接口变化提示。

**接口工作区（React UI）**

- 接口页签右键菜单支持关闭左侧与关闭右侧，并保持固定页签、当前页签回退和持久化顺序语义（PR #664，issue #656）。
- 响应区域可按设置展示状态码概要；单响应仍保持简洁，多响应可显示状态码，并可选择同时展示描述、Schema 类型与媒体类型（PR #665，issue #657）。
- `enableVersion` 默认关闭；启用后按 OpenAPI 来源、应用路径、分组与文档地址隔离本地基线，在侧边栏标记新增和已变化接口，并支持单接口或当前分组全部确认（PR #674，issue #660）。

**本地数据与隐私（React UI）**

- 设置页提供“清理请求缓存”和“重置全部本地数据”两个明确边界的操作，只处理当前 origin 下 Knife4j 已登记的设置、参数、鉴权、页签、OAuth 临时状态、调试缓存与历史，不清理宿主应用数据或浏览器 Cookie（PR #668、#670，issue #659）。
- 重置与持久化写入使用 Web Locks 或安全回退协议协调多页签竞争；无法证明所有权、发布代次或完成清理时安全中止并报告失败，避免旧页签回填或误删新数据（PR #669，issue #659）。

**OpenAPI 文档（React UI）**

- `5.4.0` 的单接口下载覆盖 OpenAPI 3.0.x，闭合文档保留必要的 Path Item 参数、安全要求与可达组件（PR #666，issue #658）。

> 这条限制只描述已发布的 `5.4.0`。当前 `master` 的 OpenAPI 3.1.x 支持矩阵见
> [OpenAPI 3.1 支持与迁移](/guide/openapi31)，最终制品范围以对应版本发布说明为准。

### 5.3.3

`5.3.3` 是基于 `5.3.2` 的向后兼容补丁版本，修复动态参数开关未接入表单请求体的问题。

**接口调试（React UI）**

- 开启动态参数后，`application/x-www-form-urlencoded` 与 `multipart/form-data` Body 支持增删 OpenAPI 未声明的文本字段；预览、真实请求、缓存、历史、重置和媒体类型切换共用一致行为，且本地显式设置继续优先于服务端默认值（PR #650，issue #649）。

### 5.3.2

`5.3.2` 是基于 `5.3.1` 的向后兼容补丁版本，恢复 OAS3 离线文档中的请求示例与响应示例。

**离线文档导出（React UI）**

- HTML、DOC、DOCX 与整篇 Markdown 导出重新包含请求与响应示例；支持 media type `example`、首个 named example、本地 `components.examples` 引用与 schema 生成回退，并保留仅 example 无 schema、binary 响应和 Markdown 安全 fence 等边界行为（PR #644，issue #643）。

### 5.3.1

`5.3.1` 是基于 `5.3.0` 的向后兼容补丁版本，修复 Word 导出大纲与编号，并统一离线文档的跨格式内容契约，同时提升请求参数较多时的批量操作效率。

**离线文档导出（React UI）**

- Word `.doc` / `.docx` 导出使用一致的 `tag -> API` 两级标题结构与编号；DOCX 写入原生多级编号，API 摘要缺失时回退到 `METHOD path`（PR #633，issue #632）。
- HTML、DOC、DOCX 与整篇 Markdown 统一消费格式无关的导出模型，补齐 tag / operation 描述、版本、requestBody 元数据、嵌套请求字段与响应字段，并保留既有导出范围和单接口 Markdown 契约（PR #637，issue #634）。

**接口调试（React UI）**

- Path、Query、Header 与 Cookie 参数表支持对当前可见参数全选、取消全选和半选态；批量切换只改变启用状态并保留已填写值，不影响 Body、自定义参数和注入参数（PR #636，issue #635）。

### 5.3.0

`5.3.0` 是基于 `5.2.4` 的向后兼容次版本，恢复跨 OpenAPI 分组复用请求参数的能力，并将不同作用域的配置入口拆分得更清晰。

**请求参数与鉴权（React UI）**

- 请求参数支持“全部分组”和“当前分组”两级作用域，请求构建优先级为“应用级参数 < OpenAPI 鉴权 < 当前分组参数 < 接口参数”（PR #627，issue #626）。
- 请求参数、Cookie 会话与 OpenAPI 鉴权拆分为三个独立页面；Cookie 会话配置与手填鉴权凭据限定在当前分组，切组、直达旧标签、文档加载失败和 OAuth2 异步完成时均保持配置隔离。实际 Cookie 按浏览器规则共享，不按分组或端口隔离（PR #627）。
- 旧版共享参数仅在新的应用级存储不存在时迁移，减少升级后的重复配置，同时避免覆盖已保存的新配置（PR #627）。

### 5.2.4

`5.2.4` 是基于 `5.2.3` 的向后兼容补丁版本，修复 React UI 宽屏布局下 Header / 接口标签 / Footer 随 document 滚动离开视口的问题。

**布局与滚动（React UI）**

- 宽屏（>800px）固定视口布局，侧栏菜单、接口详情、Debug 主区域与历史区域分别独立滚动；窄屏保留 document 滚动回退，切换接口时复位滚动位置，并限制超长自定义 Footer 高度（PR #621，issue #620）。

### 5.2.3

`5.2.3` 是基于 `5.2.2` 的向后兼容补丁版本，修复独立聚合场景下下游文档拉取缺少路由头的问题。

**聚合与路由（React UI）**

- Nacos 等独立聚合模式加载下游 `api-docs` 时补齐 `knife4j-gateway-request` 路由头，避免下游文档 404；并限制该头仅在聚合路由请求中发送（PR #613，issue #612）。

### 5.2.2

`5.2.2` 是基于 `5.2.1` 的向后兼容补丁版本，修复调试页数组枚举与查询参数序列化、集合请求体分组校验，以及文档信息扩展字段与 JSON 示例类型展示问题。

**调试与请求体（React UI + OpenAPI3 starter）**

- 修复集合请求体字段上 `x-validation-groups` 分组校验失效的问题，后端扩展输出与前端必填判定对齐（PR #600，issue #598）。
- 数组类型枚举参数支持多选；查询参数按 OAS3 规范序列化，并收紧数组枚举取值行为（PR #601，issue #597）。

**文档展示（React UI）**

- OAS3 JSON media example 按原生类型序列化，避免数字、布尔等被错误写成字符串（PR #606，issue #604）。
- 首页文档信息移除非规范 `extensions` 包装兼容，只展示标准 `x-*` 扩展字段（PR #605，issue #603）。

### 5.2.1

`5.2.1` 是基于 `5.2.0` 的向后兼容补丁版本，修复调试页编辑器运行时错误，并完善文件下载等二进制响应的文档展示。

**响应文档（React UI）**

- 响应 Schema 会展示对应 media type；响应 Header 会展示类型、必填状态、说明与 example，并支持 `components.headers` 引用（PR #588，issue #579）。
- binary 响应未声明 example 时不再生成误导性的空字符串；显式 example 与 schema `$ref` 仍会正确展示（PR #588）。
- OpenAPI 3 demo 新增文件下载接口，覆盖实际二进制响应文档场景（PR #588）。

**调试器兼容**

- 修复重复 CodeMirror 依赖导致 JSON/XML 调试编辑器加载时报错的问题，并补充语言扩展回归测试（PR #589，issue #586）。

### 5.2.0

`5.2.0` 是基于 `5.1.0` 的向后兼容次版本，重点将 React UI 的全局参数收敛为分组级能力，支持请求取值、Cookie 会话与敏感值交互，并完成前后端兼容线依赖维护。

**分组级全局参数（React UI）**

- “全局参数”调整为当前 OpenAPI 分组级能力，并与 OpenAPI 鉴权预设统一入口；调试页会提前展示实际注入的 Header、Query 与 Cookie 参数，同名接口参数仍优先（PR #577，issue #552）。
- 参数值既可手工填写，也可由用户显式发送固定请求后通过 JSONPath 提取；支持浏览器管理的 Cookie 会话和 credentials 策略（PR #577）。
- 敏感值默认隐藏，支持复制真实值和临时显示；全局参数与调试页自定义参数统一为表格交互（PR #577）。

> 该能力仅适用于 OpenAPI 3 React UI；请求取值需用户主动触发，不自动处理 401/403、刷新或重试，也不读取 HttpOnly Cookie。

**依赖与构建维护**

- 更新 React/core、Vue3 与文档站的同主版本依赖，移除冗余 `@types/dompurify` 与 React Router v5 类型包，并同步 lockfile 和内嵌 UI 产物（PR #576）。
- Spring Boot 4 更新到 `4.0.7`、Spring Cloud Gateway 5 更新到 `2025.1.2`；Gateway Server Web MVC 使用 Spring Boot `3.5.16` 与 Spring Cloud `2025.0.3`（PR #578）。
- Boot 2 / Jakarta 聚合 starter 移除 Hutool，改用 JDK、Spring、Gson 与仓库现有工具，并以兼容测试锁定既有 MD5、空白字符、正则、JSON、线程和关闭语义（PR #580）。
- SLF4J 更新到 `2.0.18`、Lombok 更新到 `1.18.46`、JUnit Jupiter 更新到 `5.14.4`、Maven Surefire Plugin 更新到 `3.5.6`，均保留既有兼容主版本（PR #581）。

### 5.1.0

`5.1.0` 是基于 `5.0.18` 的向后兼容次版本，新增 React 嵌入式启动能力，集中增强调试与文档体验，并补齐中英日国际化链路。

**调试与文档体验（React UI）**

- React UI 支持通过 `window.__KNIFE4X_CONFIG__` 进入嵌入模式，校验 `specUrl` / `basePath`，直接加载单一 OpenAPI 3 文档且不请求 Java discovery 端点（PR #549，issue #548）。
- 响应文档示例优先展示 OpenAPI media type 中显式声明的 `example` / `examples.*.value`，没有显式示例时再回退到 schema 生成值（PR #560，issue #550）。
- 请求预览中的 Header / Query 长连续值不再撑坏表格；默认折叠为两行，可展开并复制完整值（PR #559，issue #551）。
- multipart schema `required` 声明的文件字段会在发送前校验；未选择必填文件时显示字段级错误并阻止请求（PR #570，issue #569）。
- 非 SSE 响应在接收阶段显示进度：可安全读取总长时展示百分比和总量，否则展示已接收大小（PR #571，issue #567）。

**中英日国际化**

- 后端补充 `ja-JP` 语言枚举；React 与 Vue3 统一 `zh-CN`、`en-US`、`ja-JP` 的规范化、旧缓存迁移、语言切换和 `Accept-Language` 行为，并补齐文档、Schema、导出与运行时提示等三语文案（PR #568）。

### 5.0.18

`5.0.18` 是基于 `5.0.17` 的补丁版本，新增 Spring Cloud Gateway Server Web MVC 聚合 starter，补齐 starter 发布包的 Spring Boot 配置元数据，并将提交前检查收敛为版本化 Git hook。

**Gateway Server Web MVC 聚合**

- 新增 `knife4j-gateway-webmvc-spring-boot-starter`，面向 Spring Boot 3.5 / Spring Cloud 2025.0.x 的 Gateway Server Web MVC；支持 MANUAL 路由、Basic 认证，以及只读取已配置 `lb://` + `Path` 路由的受限 DISCOVER 模式（PR #544，issue #540）。
- 新增 `boot35-gateway-webmvc-app` HTTP smoke，覆盖 MANUAL、DISCOVER、`/doc.html` 与 Basic 认证，并将 starter 纳入 BOM、发布模块清单和 CI smoke 汇总（PR #544）。

**发布产物 & 开发体验**

- 6 个含本地 `@ConfigurationProperties` 的 starter 发布 JAR 现在都会携带 `META-INF/spring-configuration-metadata.json`；新增最终 JAR 元数据门禁，确保 IDE 能识别 `knife4j.enable`、`knife4j.production` 等配置项（PR #542，issue #541）。
- 以版本化 `.githooks/pre-commit` 替换会引用旧 worktree 路径的 Lefthook；仅对暂存的 React/core 改动运行本地格式检查与 lint，CI 仍为合并门禁（PR #543）。

### 5.0.17

`5.0.17` 是基于 `5.0.16` 的补丁版本，修复 React UI 中 Tab 右键菜单误作用于文档内容区的问题，并让在线 demo 仅跟随正式发布版本更新。

**前端（React UI）**

- Tab 右键菜单的触发范围收窄到各个 Tab 标签；文档内容区右键不再弹出 Tab 关闭菜单，既有关闭当前、关闭其他和关闭全部操作保持不变（PR #537，issue #536）。

**交付 & 在线 Demo**

- 在线 demo 镜像仅在推送 `v*` 发布 tag 时构建部署，紧急情况可手动触发；`master` 合并不再自动更新，避免 demo 超前于 Maven Central 稳定版（PR #535）。

### 5.0.16

`5.0.16` 是基于 `5.0.15` 的补丁版本，重点增强 React UI 调试页按接口记录请求历史，修复自定义 Markdown 文档中超长连续英文撑开页面的问题，并完成仓库按产品线重组与文档默认 Boot4 坐标对齐。

**前端（React UI）**

- 调试页新增按接口维度的请求历史：发送时写入 `pending`，响应/失败/取消后补全；本机 `localStorage` 持久化，支持列表、详情、应用到表单、删除与清空，以及 `enableRequestHistory` 开关（PR #523）。
- 修复自定义 Markdown 文档中超长连续英文字符（如 API key）把页面横向撑开的问题；段落内可断行，代码块仅内部横向滚动（PR #531，issue #528）。

**文档 & 仓库**

- 按产品线重组 monorepo 顶层结构：前端收拢到 `front/`，文档与脚本迁至 `docs/`、`tools/`，历史模块归档到 `legacy/`，并新增 `knife4x/` 骨架（PR #525）。
- 文档站首页「60 秒上手」默认 Maven 示例切换为 Boot4 starter，并保留 Boot 3.x 示例（PR #526）。

### 5.0.15

`5.0.15` 是基于 `5.0.14` 的补丁版本，重点补齐 Boot4 独立聚合 starter，README 默认示例切换到 Boot4 坐标，并修复 React UI 调试页数值参数输入精度保留问题。

**后端 & 聚合**

- 新增 `knife4j-aggregation-boot4-spring-boot-starter`，覆盖 Spring Boot 4 独立聚合场景，并补充 `boot4-aggregation-app` smoke 验证与发布模块清单（PR #513）。

**前端（React UI）**

- 调试页数值参数输入会保留用户输入精度，避免 `1.0` 等文本过早转换成数字后丢失格式（PR #518）。

**文档 & 仓库**

- README 默认 Maven 示例切换为 Boot4 starter 坐标，并简化 Boot4 示例说明（PR #517）。
- 清理闲置历史备份文件、过时扩展占位 README，以及未启用的 Swagger2 / AsyncAPI parser 空壳，降低仓库维护噪音（PR #511）。
- 删除过期 Gitee issue 模板、Cloudflare Pages 手工部署备忘和无引用旧截图素材，减少仓库历史遗留文件（PR #520）。

### 5.0.14

`5.0.14` 是基于 `5.0.13` 的补丁版本，重点补强 React UI 在 Gateway 聚合、调试器、配置开关和请求体校验分组上的体验，并把 OpenAPI3 demo 升级到 Boot4。

**前端（React UI）**

- 修复 Gateway 聚合场景下调试 Base URL 未优先带上分组 `contextPath` 的问题；调试地址候选会先提供网关上下文地址，再回退到 operation、path 和文档级 `servers`（PR #476）。
- 稳定调试页枚举参数清空后的表格布局，避免清空按钮和输入区挤压错位（PR #498）。
- 调试响应面板补充 SSE 事件时间展示，并在 OpenAPI3 demo 中新增流式响应示例，便于验证事件流调试体验（PR #501）。
- 接入 `enableFilterMultipartApis`、`enableFilterMultipartApiMethodType` 与 `enableDocumentManage` 等后端注入设置，React UI 会按服务端配置过滤多方法接口并展示文档管理开关默认值（PR #502、#503）。
- 顶栏标题优先使用当前 OpenAPI 文档标题，避免固定品牌文案遮住实际文档身份（PR #506）。
- 请求体字段必填标记支持按 `x-validation-groups` 校验分组结果展示，并补充后端扩展字段输出测试（PR #507）。

**后端 & 文档**

- `knife4j-demo-openapi3` 升级到 Spring Boot 4，文档中的 demo 说明同步更新为 Boot4 + React UI 示例（PR #508）。
- GitHub Actions 升级到 Node 24 运行时，issue 表单改为结构化模板，降低后续发布和任务收集噪音（PR #495、#500）。

### 5.0.13

`5.0.13` 是基于 `5.0.12` 的补丁版本，重点修复 React UI 在请求示例、调试默认值、自定义 Footer 与多行描述展示上的细节问题，并修正 `@ApiSupport` 全局扫描包排序。

**前端（React UI）**

- 修复 OAS3 请求示例中的显式值展示：`example` / `examples` 中的空字符串、`false`、`0` 等有效值会被保留，不再被 schema 默认值或占位值覆盖（PR #484）。
- 调试页默认请求数据优先使用 OpenAPI 示例值，并按参数、request body 和媒体类型生成更贴近文档声明的初始调试内容（PR #485）。
- 调整响应字段说明布局，降低说明文本过长时与后续字段重叠的风险（PR #487）。
- 修复自定义 Footer 配置优先级，服务端注入的 `enableFooterCustom`、`footerCustomContent` 与本地设置的覆盖关系保持一致（PR #491）。
- 描述信息支持换行展示，接口详情、模型字段、首页分组说明、调试页参数说明等位置会保留 Markdown 或普通文本中的换行语义（PR #492）。

**后端 & 文档**

- 修复 `@ApiSupport` 全局 `order` 在 packages-to-scan 场景下未稳定参与排序的问题，并补充配置文档和 Boot4 smoke 断言（PR #486）。

### 5.0.12

`5.0.12` 是基于 `5.0.11` 的补丁版本，重点修复 React UI 在语言切换、深层响应字段、组合 schema 分支展示和数据模型默认展开策略上的使用体验问题。

**前端（React UI）**

- 接口文档请求会根据用户显式选择的语言构造 `Accept-Language`，右上角切换语言后会重新请求当前分组的 `api-docs`；未显式选择语言时继续保持浏览器默认请求行为（PR #474）。
- 优化深层响应字段表格布局：字段名列会按 schema 树深度动态加宽，窄容器下提供横向滚动，并支持拖拽调整字段名、类型、必填和说明列宽（PR #473）。
- 修复 `oneOf` / `anyOf` 字段树只展示第一个可解析分支的问题，模型字段页现在会生成 `oneOf[1]`、`oneOf[2]` 等分支节点，并保留分支 `$ref` 类型名与子字段（PR #471）。
- 数据模型页在没有 `schemaName` 路由参数时默认全部折叠，避免大文档一次性展开所有模型；从侧边栏或深链接进入具体模型时仍会自动展开并滚动到目标模型（PR #478）。

### 5.0.11

`5.0.11` 是基于 `5.0.10` 的补丁版本，重点补强 React UI 对 OpenAPI 3.2 文档信息、调试请求服务地址和文件上传场景的支持，并修复首页分组概览统计与 OpenAPI3 starter 传递依赖安全基线。

**前端（React UI）**

- 首页文档信息区支持展示 OpenAPI 3.2 的 `info.summary`、server 名称/描述、许可证标识，以及 `info` / `contact` / `license` 中的标量 `x-*` 扩展字段（PR #456）。
- 调试页 Base URL 输入支持从 OpenAPI `servers` 候选地址中选择，按 operation、path、document 顺序归一化并去重；未配置时保留原默认地址和手工输入能力（PR #454）。
- 修复后端未显式声明 `multipart/form-data`、但 request body schema 中存在 `format: binary` 文件字段时，调试页错误显示 JSON 编辑器的问题；`format: base64` 字符串保持原有 JSON 行为（PR #461）。
- 修复首页“分组概览”统计口径，只展示和统计包含接口的分组，避免顶层空 tag 与 operation 业务 tag 同时出现时被算成两套分组（PR #462）。

**后端 & 依赖管理**

- OpenAPI3 Boot 2.x、Boot 3.x Jakarta、WebFlux 与 Jakarta 聚合 starter 显式管理 `org.apache.commons:commons-lang3` 为 `3.20.0`，并在文档中说明 Spring Boot parent/BOM 仍可能覆盖传递版本，需要应用侧按依赖树结果显式管理（PR #463）。

### 5.0.10

`5.0.10` 是基于 `5.0.9` 的补丁版本，重点修复 Gateway 聚合场景下刷新非默认文档分组深链时的分组恢复问题，并补强 Boot4 + Kotlin DTO 与异常 `api-docs` 响应的兼容性。

**前端（React UI）**

- 修复 Gateway 聚合场景下刷新非默认文档分组深链时仍激活第一个 group，进而显示“未找到接口文档”的问题；React UI 初始化和 URL 变化时会优先恢复 URL 中匹配到的文档分组（PR #446）。
- 优化异常 `api-docs` 响应提示：对缺失或不完整 `info` 的 OpenAPI/Swagger 文档补充最小标题和版本，避免首页、导出等路径崩溃；对非文档 JSON、字符串响应和 Base64 编码的文档响应展示明确诊断信息（PR #448）。

**后端 & 兼容性**

- 修复 Boot4 + Kotlin DTO 中 `val isEnabled: Boolean` 被 OpenAPI schema 写成 `enabled` 的命名偏差；只针对 handler 中使用到的 Kotlin DTO 修正 `isXxx` boolean 字段，并保留显式 `@JsonProperty` / `@JsonGetter` 命名，不向 starter 引入 Kotlin 运行时依赖（PR #447）。

### 5.0.9

`5.0.9` 是基于 `5.0.8` 的补丁版本，重点补齐 React UI 对 Knife4j 后端注入设置的读取能力，覆盖请求参数缓存、自定义 Footer、自定义首页 Markdown 与接口作者展示。

**前端（React UI）**

- 调试页接入后端注入的 `enableRequestCache` 默认值；当服务端关闭请求参数缓存时，React UI 会默认禁用对应缓存行为，仍允许用户在本地设置面板中覆盖（PR #431）。
- 接入 `enableFooterCustom` 与 `footerCustomContent`，React UI 可按后端配置渲染自定义 Footer Markdown；未启用自定义内容时继续使用默认 Footer（PR #437）。
- 接入 `enableHomeCustom` 与 `homeCustomLocation`，React 首页可展示后端注入的自定义 Markdown 内容；`homeCustomPath` 仍由后端读取，不作为前端文件读取入口（PR #435）。
- ApiDoc 接口详情页展示 operation 级 `x-author` 作者信息，用于承接 `@ApiOperationSupport.author/authors` 与类级 `@ApiSupport.author/authors` 合并后的后端扩展字段（PR #436）。

**后端 & 验证**

- Boot 3 Jakarta smoke 覆盖补充接口作者断言，验证后端能把接口作者信息写入 OpenAPI 扩展并供 React UI 消费（PR #439）。

**文档**

- 同步更新配置参考、FAQ、路线图与首页说明，让 React UI 已覆盖的请求缓存、自定义 Footer、自定义首页与作者展示能力在文档中保持一致（PR #431、#435、#436、#437）。

### 5.0.8

`5.0.8` 是基于 `5.0.7` 的补丁版本，重点修复 Jakarta 独立聚合在 cloud 路由缺少 `servicePath` 时的 `swagger-config` 500 问题，并补齐 Gateway、WebFlux 与独立聚合场景的 smoke 验证覆盖。

**后端 & 聚合**

- 修复 `knife4j-aggregation-jakarta-spring-boot-starter` 在 cloud 模式下路由缺少 `servicePath` 时 `/v3/api-docs/swagger-config` 返回 500 的问题，避免单个不完整 route 影响聚合配置生成（PR #423）。
- 新增 Boot 3 Gateway smoke 覆盖，验证 Gateway 场景下 `/doc.html` 与 `/v3/api-docs/swagger-config` 的基础可用性（PR #418）。
- 补齐 Boot 2 独立聚合与 Boot 3 Jakarta 独立聚合 smoke 覆盖，并把对应模块纳入 Java smoke evidence gate 与 CI summary（PR #425、#427）。
- 新增 Boot 2 / Boot 3 WebFlux starter smoke 覆盖，验证 WebFlux 纯依赖编排场景下 `/doc.html` 与 `/v3/api-docs` 可用（PR #426）。

**前端（React UI）**

- React UI 支持按 Knife4j 扩展字段 `x-order` 排序 tag 与 operation；当文档中存在有效 `x-order` 时优先使用扩展排序，缺失时继续回退到既有 sorter 策略（PR #416）。

**文档 & 流程**

- 整理 README 信息结构并补充 Star History 曲线，降低新用户判断项目状态和接入路径的成本（PR #411、#412）。
- 增加 Codex 现场协作手册与 workflow 快照，移除冗余 PR 合并通知 workflow，让 agent 维护流程继续收敛在 issue / PR / CI 状态上（PR #419、#420）。

### 5.0.7

`5.0.7` 是基于 `5.0.6` 的补丁版本，重点修复 Jakarta Swagger BOM 版本管理问题，并继续收口 Vue3 / OAS2 兼容前端的构建验证、运行时输出与 Markdown 预览产物体积。

**后端 & 依赖管理**

- 统一 Jakarta Swagger v3 运行期依赖管理：`swagger-annotations-jakarta`、`swagger-models-jakarta`、`swagger-core-jakarta` 均由 BOM 管理为 `2.2.47`，避免下游导入 `knife4j-dependencies` 后把 springdoc 需要的 Swagger v3 依赖降级，并触发 `Schema.$dynamicRef()` 的 `NoSuchMethodError`（PR #401）。

**前端（Vue3 / OAS2 UI）**

- 新增 `./scripts/test-vue3.sh`，提供 Vue3 / OAS2 UI 独立构建验证入口，并断言 `dist/doc.html`、`dist/webjars/`、`dist/webjars/oauth/oauth2.html` 存在；`knife4j-vue3/README.md` 同步收敛推荐验证命令（PR #406）。
- 清理 Vue3 运行时无业务意义的 `console.log` 调试输出；`ContextMenu` 在组件卸载时移除全局事件监听，避免生命周期外残留监听（PR #407）。
- 将只读 Markdown 预览从完整 `editormd.css` 收敛到轻量 `markdown-preview.css`，避免旧 FontAwesome / editormd 字体资源进入构建产物；同时将 `OtherMarkdown`、设置页、接口页和 Markdown 预览入口改为异步加载，降低首屏静态包体积（PR #408）。

### 5.0.6

`5.0.6` 是基于 `5.0.5` 的补丁版本，重点修复 React 调试页在接口标签切换后的状态保持问题，并收口 GitHub Release 正文生成逻辑。

**前端（React UI）**

- 修复接口标签切换后子页状态丢失的问题：某个接口进入 `debug` 后切到其他接口，再切回原接口时会继续停留在 `debug`，不会退回文档页（PR #396）。
- 调试页按接口维度保留上次请求的响应结果、错误信息、构造请求与 SSE 事件展示；切换接口标签后再回来，仍能看到前一次调试结果（PR #396）。

**发布流程**

- GitHub Release 正文不再由 workflow 额外追加 `Links` 区块，后续 Release body 直接来自 `docs-site/release-notes/index.md` 的对应版本小节，避免发布说明与文档站内容漂移（PR #394）。

### 5.0.5

`5.0.5` 是基于 `5.0.4` 的补丁版本，重点发布 Boot4 Gateway 聚合 starter，修复 Gateway 在 Spring 7 下的请求头兼容问题，并补齐 React 调试页请求参数缓存。

**后端 & Gateway**

- 新增 `knife4j-gateway-boot4-spring-boot-starter`，面向 Spring Boot 4.x + Spring Cloud Gateway 5.x 聚合场景，使用 `spring-cloud-starter-gateway-server-webflux`，复用现有 Gateway 聚合能力并降低对 Boot 3.x 用户的影响（PR #390）。
- 新增 `knife4j-smoke-tests/boot4-gateway-app`，验证 Boot4 Gateway 下 `/doc.html` 与 `/v3/api-docs/swagger-config` 可用；Java smoke evidence gate 与 CI summary 已纳入该模块（PR #390）。
- 修复 Gateway 读取 `Referer` 时依赖 Spring 7 已移除签名的问题，改用 `HttpHeaders.getFirst(HttpHeaders.REFERER)`，避免 Boot4 Gateway 场景出现 `NoSuchMethodError`（PR #388）。

**前端（React UI）**

- 调试页接入已有的 `enableRequestCache` 开关，按接口维度恢复上次填写的 path、query、header、cookie、body 与自定义参数；`重置` 会清理当前接口缓存（PR #389）。
- 请求体 content-type 变化时不再套用旧 body / form 字段，避免切换接口后沿用不匹配的缓存内容（PR #389）。

**发布流程 & 文档**

- 修复 GitHub Release 正文校验的换行误报：读取 Release body 时改用 `gh release view --template` 原文输出，保留严格 diff，但不再被 `--jq .body` 追加的末尾换行干扰（PR #385）。
- 发布模块清单补充 `knife4j-gateway-boot4-spring-boot-starter`，并同步 README、文档站模块说明、兼容矩阵与 Gateway 接入文档（PR #390）。

### 5.0.4

`5.0.4` 是基于 `5.0.3` 的补丁版本，重点补强 GitHub Release 发布门禁、release note 抽取边界，以及 React UI 在普通 HTTP / 局域网访问下的全局参数兼容性。

**发布流程**

- Release workflow 限定只在 `v*` tag 上运行，并在 Maven Central 发布成功后自动创建或更新 GitHub Release；发布流程会校验 GitHub Release 存在，且正文与 `docs-site/release-notes/index.md` 中对应版本小节一致（PR #381）。
- 修复 release note 抽取脚本的章节边界判断；回补旧 tag 或重建旧 Release 时，目标版本位于 `knife4j-next 版本` 列表末尾也不会把 `## 历史版本` 和上游说明带进 Release body（PR #383）。

**前端（React UI）**

- 全局参数添加不再直接依赖 `crypto.randomUUID()`；在普通 HTTP、局域网 IP 或旧环境中缺少该 API 时，会依次回退到 `crypto.getRandomValues()` 或本地临时 ID，避免按钮 loading 卡住且参数无法添加（PR #382）。
- 清理 Ant Design Modal 弃用属性，并启用 React Router `v7_startTransition` future flag，减少本地运行时告警（PR #382）。

**本地开发体验**

- 调整 Vite dev 代理，保留 dev server 的 Host。通过局域网 IP 访问 `:5180` 时，springdoc 生成的调试地址不再误指向浏览器侧 `localhost:8080`（PR #382）。

### 5.0.3

`5.0.3` 是基于 `5.0.2` 的补丁版本，重点收口 5.0.2 Boot4 starter 发布清单、调试器 baseUrl 解析、双前端首页体验、协作门禁和 README 产品示例。

**后端 & 发布**

- 修复 Maven Central 发布模块清单，新增 `scripts/release-modules.txt` 与 `scripts/verify-release-modules.sh`，并在 Build / Release workflow 中校验 BOM 与发布模块一致，避免新增可发布模块时漏发（PR #370）。
- 同步 5.0.2 发布后的文档说明，明确 Boot4 starter 构件已补发并可从 Maven Central 直接拉取（PR #373）。

**前端（React UI）**

- 调试器请求 baseUrl 支持 operation-level 与 path-level `servers`，优先级为 `setting.enableHost` 覆盖 > operation `servers` > path item `servers` > root `servers` > 当前 UI origin，并补充回归测试（PR #374）。
- 修复 HTTPS 页面调试同域接口时被错误降级到 HTTP 的问题；同源相对地址保持当前页面协议，跨域或显式 server URL 则保持文档声明的协议（PR #377）。
- 美化 React 首页信息层级，展示文档标题、版本、分组和接口统计，并避免加载期显示无意义占位数据（PR #376）。

**前端（Vue3 UI）**

- 同步 Vue3 首页视觉与信息展示，补齐 `Knife4j Next` 品牌标识和多语言文案，使 OAS2 兼容前端与 OAS3 主线前端保持更一致的首屏体验（PR #376）。

**文档 & 流程**

- 强化 coordinator / worker / reviewer 门禁，明确 `status:review` 必须在本地验证、独立审查和 PR CI 通过后才能设置，并把规则同步到 `.agent/`、`AGENTS.md` 与 PR 模板（PR #375）。
- README 增加 OpenAPI 文档概览、接口文档详情和在线调试产品截图，替换过时示例图，便于新用户快速判断当前 UI 状态（PR #378）。

### 5.0.2

`5.0.2` 是基于 `5.0.1` 的补丁版本，集中修复 Boot4 starter 发布清单、BOM 缺漏、React UI 路由守卫与配置默认值的对齐、调试器细节，以及前端解析层的 cookie 大小写合并。

**后端 & 打包**

- `knife4j-dependencies` BOM 补登 `knife4j-openapi3-boot4-spring-boot-starter`（PR #362），下游通过 BOM 引入 Boot4 starter 时不再需要显式声明版本。
- 修复 release workflow 的 Maven Central 发布模块清单，避免新增可发布模块时漏发；`knife4j-openapi3-boot4-spring-boot-starter:5.0.2` 已补发完成，可从 [Maven Central](https://repo1.maven.org/maven2/com/baizhukui/knife4j-openapi3-boot4-spring-boot-starter/5.0.2/) 直接拉取（PR #370）。

**前端（React UI）**

- 修复 `enableSwaggerModels=false` 时直接刷新 `/:group/schema` 会导航到非法 `//home` 的问题，路由守卫优先使用 `useParams` 的 `:group` 再回退到 `activeGroup`（PR #366 / #367）。
- Schema 页在 `enableSwaggerModels=false` 时显示 403 提示而非空白，并防止通过 URL 参数注入被禁用的标签；hooks 调用顺序修正，补齐 zh-CN / en-US / ja-JP 三语翻译（PR #364，#358 review）。
- 调试器 raw body 体验完善（PR #357）：raw 模式下拉项展示完整 MIME（如 `JSON(application/json)`、`Text(text/plain)`），Beautify 由仅支持 JSON 扩展为 JSON / XML / HTML / JavaScript 多格式，无法解析时提示 `apiDebug.body.beautifyFailed`，body Tab 标题展示 effective content-type；并改用基于正则的标签边界切分 + DOMParser 校验，避免文本中的 `<` / `>` 被误判为标签起止（PR #364，#357 review）。
- 调试器请求 baseUrl 智能解析（PR #363）：优先级调整为 `setting.enableHost` 覆盖 > OpenAPI `servers[0].url` > 当前 UI origin，便于反向代理 / 前后端分离部署直接复用文档侧给出的 server URL。
- React 设置面板默认值与后端 starter 默认行为对齐，并能从 OpenAPI 文档中读取 `enableHost` / `enableHostText` 等服务端注入项（PR #358）。

**前端解析层（knife4j-core）**

- `requestBuilder.appendCookieParams` 与 `authToHeaders` 中的 cookie apiKey 拼接按 RFC 7230 大小写不敏感地查找已有 Cookie 头，避免同时输出 `cookie` 与 `Cookie` 两个键，新增 2 条回归测试（PR #365，#352 review）。

**协作 & 流程**

- 持久化中文协作规范（PR #360）。

### 5.0.1

`5.0.1` 是基于 `5.0.0` 的补丁版本，重点补齐 `doc.html` 访问、Boot4 WebMVC 适配、反向代理路径、前端显示和文档站同步。

**后端 & 打包**

- 新增 Spring Boot 4 WebMVC 专用 starter（`knife4j-openapi3-boot4-spring-boot-starter`），适配 springdoc-openapi 3.0.3。
- 修复 OpenAPI3 自定义 `api-docs.path` / `swagger-config` 发现逻辑，覆盖反向代理 prefix 和 forwarded header 场景。
- 新增 `/knife4j/config` 作为 Knife4j UI 内部运行时发现入口，支持自定义 `springdoc.api-docs.path`，并从 OpenAPI 文档中隐藏。
- 回退 `addCustomApiDocsPathRule` 误修，避免在 basic auth 场景下额外保护自定义 api-docs 路径。
- OAS2 webjar 改为使用 `Knife4jSpringUi` 构建产物，恢复 Vue3 UI 的 Spring starter 入口一致性。
- 增加 OpenAPI2 demo，并补齐 `/v3/api-docs/swagger-config` 兼容端点与启动日志依赖。

**前端**

- 修复 tag / operationId 含特殊字符时的路由编码问题。
- 切换分组时清空搜索词，避免跨分组搜索状态残留。
- 修复 schema 泛型标题、`string + byte` 类型识别、缺失 `type` 字段时的参数类型推断。
- 优化 JSON 字段描述展示，避免复制响应结构时带入字段注释。
- 整理 React 与 Vue3 API 文档 UI 的细节表现。

**文档 & 流程**

- 更新反向代理 prefix、Nginx 斜杠规则、Boot 2 / Boot 3 差异说明。
- 同步 demo 镜像命名、文档站当前实现状态和 upstream issue 复现优先的 PR 规则。

### 5.0.0

knife4j-next 首个正式稳定版本。整合了 Preview 阶段（4.6.0.3）和 1.0.0 的全部工作，并在此基础上继续修复和增强。

**前端（knife4j-ui-react）**

- 国际化：支持 zh-CN / en-US / 日语三语切换
- ApiDebug：类型感知输入（enum→Select、boolean→Switch、number→InputNumber、array→TextArea）
- ApiDebug：多 content-type 请求体（JSON / form-data / x-www-form-urlencoded）
- ApiDebug：发送前 cURL 预览、响应体复制 / 下载 / 大小显示
- ApiDebug：认证 & 全局参数合并注入（来源标签 interface / global / auth）
- Authorize：按 securitySchemes 动态渲染，支持 OAuth2 四种 flow 的基础 token 获取 / 注入（授权码和隐式模式通过 `oauth2-redirect.html` 回跳）
- 侧边栏：接口搜索高亮 + HTTP Method 过滤 + 尊重后端 `tags-sorter` / `operations-sorter` 配置
- Tab 标签页：右键菜单（关闭当前 / 关闭其他 / 关闭全部）+ 刷新后状态持久化
- Home 页：OpenAPI 概览（接口统计、分组信息、扩展属性）
- 离线文档导出：HTML / Word / Markdown / OpenAPI JSON 四种格式
- 设置面板：整合 Authorize / GlobalParam / OfflineDoc 三个 Tab
- 修复页面加载时 Petstore 示例数据一闪而过
- 修复侧边栏 group 切换时 `groupOptions[0]` 越界
- 修复 GlobalParamProvider 需提升到 app root 才能跨页面生效

**OAS2 前端切换到 Vue 3**

`knife4j-openapi2-ui` webjar 和 `knife4j-aggregation-spring-boot-starter` 的前端产物从 upstream Vue 2 切换到本仓库 `knife4j-vue3`（Vue 3 + Vite）构建产出。访问入口、URL 格式、`localStorage` key 保持兼容，默认场景下无感知。

**后端 & 基础设施**

- Boot 3.4.0 / 3.5.0 兼容（springdoc-openapi-jakarta 升至 2.8.9）
- 修复 `/v2/api-docs;xxx` 分号绕过 Basic 认证漏洞（[#886](https://github.com/xiaoymin/knife4j/issues/886)）
- 修复 gateway `context-path` 下聚合 host 少斜杠（[#954](https://github.com/xiaoymin/knife4j/issues/954)）
- 修复 `productionSecurityFilter` 中不可达的 null-guard（OAS2）
- knife4j-core：提取 debug 解析层到独立包（82 项单元测试）
- Prettier + Spotless 格式化规范，CI 增加格式检查
- `-parameters` 编译参数：修复 Springdoc 路径参数识别

---

## 历史版本

`4.6.0.3`（Preview）和 `1.0.0` 为开发过渡版本，已停止维护。Maven Central 上的坐标仍然可用，但不推荐新项目使用。

---

## 上游 knife4j 版本（com.github.xiaoymin）

> 以下版本来自上游 `xiaoymin/knife4j`，knife4j-next 基于最后的 4.5.0 版本 fork。仅作历史参考。

### 4.5.0（2024-01-08）— 上游最终版本

- 新增日语 i18n 支持（Gitee#PR98）
- 修复 `EnvironmentPostProcessor` 与用户 `defaultProperties` 冲突（Gitee#PR100）
- **修复 Spring Boot 3 下 `@ApiOperationSupport` 的 `order` 不生效**（核心修复）
- 修复 `springdoc.group-configs.packages-to-scan` 未设置时的 NPE（Gitee#I8O7E8）
- 修复 `@Schema.description` 在实体参数上不渲染（Gitee#I8EVO3, GitHub#690）
- 修复 OpenAPI 3 请求参数 `format` 属性展示异常（Gitee#I8KRWV）

---

## 版本号说明

knife4j-next 从 `5.0.0` 起采用独立 [SemVer](https://semver.org/lang/zh-CN/) 版本号，与上游 knife4j 版本号无关。

Maven 坐标：

```xml
<dependency>
    <groupId>com.baizhukui</groupId>
    <artifactId>knife4j-openapi3-jakarta-spring-boot-starter</artifactId>
    <version>5.10.0</version>
</dependency>
```

详见 [版本参考](/reference/version-ref) 和 [迁移指引](/guide/migration)。
