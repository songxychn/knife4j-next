# knife4j-ui-react

`knife4j-ui-react` 是 `knife4j-next` 的 OpenAPI 3.x 主线前端，使用 React + Vite + Ant Design 构建，并打包进 `knife4j-openapi3-ui` webjar，最终通过 `doc.html` 暴露给 OpenAPI3 starter。

它不是通用 Vite 模板，也不是 OAS2 兼容 UI。OAS2 兼容维护线在 `front/vue3`。

## 浏览器要求（当前源码）

React UI 最低要求 Chrome / Edge 112、Firefox 116、Safari / iOS Safari 17，
适用于 OAS3 WebJar 和复用同一 UI 的 Knife4x。JSONPath 11 使用原生 `RegExp` 的 `v` 标志，
构建不会为旧浏览器补齐该能力。升级前请确认浏览器版本；已发布版本的历史要求不变。

源码开发、构建和测试与 Vue3、文档站及 Knife4x UI 同步统一使用稳定 Bun `1.5.x`（最低 `1.5.0`），
无需安装 Node.js；CI 使用根目录 `.bun-version` 选择的当前稳定补丁。
类型检查使用原生 `bun check`，格式化、代码检查与测试分别使用 `bun fmt`、`bun lint` 和 `bun test`。

## 本地开发

从 `front/` workspace 根目录运行：

```bash
bun install --frozen-lockfile
bun run --filter knife4j-ui-react dev
```

## 验证命令

```bash
bun run --filter knife4j-ui-react format:check
bun run --filter knife4j-ui-react test
bun run --filter knife4j-ui-react build
bun run --filter knife4j-ui-react lint
```

涉及 `front/**` 的改动，优先从仓库根目录运行统一脚本：

```bash
./tools/test-front-core.sh
```

## 测试注意事项

React 测试拆分 `test:unit`（120 个纯逻辑单测文件）和 `test:integration`（40 个 `jsdom` React 集成测试文件），均通过原生 `bun test` 并行执行（`--parallel=2` 限制多个 jsdom/React 文件的并行负载；集成测试使用 `--timeout=60000` 覆盖 Linux 上完整元规范校验和页面渲染）。`src/test/webPlatformSetup.ts` 仅注入单元测试轻量 UI mock 与 npm Undici 的 `Response`/`Request`/`Headers`/`FormData`（Bun 1.5 已原生修复 `Blob`/`File` MIME 类型，但 `Response.blob()` 对 `text/plain`、`application/json` 仍会附加 `charset=utf-8`）。全部适配仅进入测试进程，不进入页面或生产构建。
