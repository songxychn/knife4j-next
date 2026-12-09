# 在线示例导览

欢迎体验 **Knife4j Next OpenAPI 3** 示例服务。本示例按场景划分为三个独立分组，你可以在左侧顶部的分组下拉框中随时切换：

## 1. 核心业务示例

模拟真实企业后台高频出现的 RESTful 接口设计：

- **用户与组织管理**：覆盖 `GET` / `POST` / `PUT` / `PATCH` / `DELETE` 全套方法、分页对象 `@ParameterObject`、枚举筛选、多请求示例切换以及 `200` / `404` 多状态码文档。
- **订单与嵌套模型**：演示 `ApiResult<OrderDetailVO>` 三层嵌套 Schema（订单 → 商品明细数组 + 收货地址 + 币种枚举）以及自引用分类树模型 `CategoryTreeNodeVO`。在调试页收到响应后，开启 **字段说明** 即可在 JSON 旁直接查看字段中文释义。
- **系统健康探针**：极简无参接口，展示文档页自动隐藏空参数/空请求体表格后的清爽排版。

## 2. 鉴权、流式与文件

集中演示 Knife4j 调试器在特殊协议与上下文管理上的能力：

1. **鉴权与响应提取联动**：先打开 `POST /api/auth/token` 调试页，在 **响应提取** 标签中添加规则将 `$.data.accessToken` 提取至全局 Header，或前往侧边栏 **OpenAPI 鉴权** 填入 Bearer Token，随后请求 `GET /api/auth/inspect` 即可看到脱敏回显结果。
2. **SSE 实时事件流**：体验 `GET /api/stream/sse` 定时心跳流或 `GET /api/stream/ai-completion` 增量分段文本推送，支持流式接收过程中随时点击 **终止**。
3. **混合上传与图片内联预览**：`POST /api/files/upload-with-meta` 演示文件流与 `application/json` 元数据同表单提交；`GET /api/files/badge.png` 动态生成 PNG 徽章，发送后可直接在响应面板内联预览图片。

## 3. 参数校验与扩展特性

展示 Knife4j 服务端扩展如何将 Java 注解增强为前端可读的契约信息：

- **分组校验（Validation Groups）**：同一 DTO 在 `Create` 与 `Update` 分组下自动展示不同的必填字段集合。
- **字段约束推导（Validator SPI）**：自动提取 `@Size`、`@Pattern`、`@Email`、`@Min` / `@Max` 等 Bean Validation 约束至接口文档。
