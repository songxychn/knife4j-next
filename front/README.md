# front

活跃前端源码根目录。

Bun 的开发、CI / 发布版本范围统一为仓库根目录 `.bun-version` 声明的 `1.5.x`，实际运行最低要求为 `1.5.0`。当前源码不需要 Node.js；本地可先使用满足范围的现有补丁运行对应标准验证，无需仅因版本字符串不同而自动下载安装其他版本。

| 子目录 | 说明 | 产物 |
|---|---|---|
| `core/` | TypeScript 解析 / 调试核心（package name: `knife4j-core`） | 供 `ui-react` 依赖 |
| `schema-engine/` | JSON Schema 2020-12 / OAS 3.1 Schema 适配层（package name: `knife4j-schema-engine`） | 供 `ui-react` 依赖，见 [`schema-engine/README.md`](schema-engine/README.md) |
| `ui-react/` | OpenAPI 3 主线 UI（package name: `knife4j-ui-react`） | `knife4j-openapi3-ui` webjar；Knife4x Go 内嵌 UI（经 `tools/sync-knife4x-ui.sh` 生成） |
| `vue3/` | OpenAPI 2 / Swagger 2 兼容 UI（独立 bun 工程） | `knife4j-openapi2-ui` webjar |

`front/package.json` 的 `workspaces` 是 OAS3 workspace 成员的唯一来源；本目录只使用 Bun。

## OAS3 workspace（core + schema-engine + ui-react）

```bash
cd front
bun install --frozen-lockfile
bun run --filter knife4j-ui-react dev
```

仓库根验证：

```bash
./tools/test-front-core.sh
```

OAS3 的 `core`、`schema-engine` 和 `ui-react` 使用 Bun 原生工具链执行测试（`bun test`）、
格式化（`bun fmt`）和代码检查（`bun lint --no-script`，配置位于各包 `bunfig.toml` 的 `[lint]`）。
`ui-react` 的类型检查使用原生 `bun check`；`core` 和 `schema-engine` 的库产物编译继续调用
`scripts/tsc.cjs`（`@typescript/native` TS7.0.2）生成 `lib/*.js` 与 `.d.ts`。

```bash
cd front
bun scripts/tsc.cjs --version # TS7 库产物编译器
```

## OAS2（vue3）

```bash
cd front/vue3
bun install --frozen-lockfile
bun run dev
```

```bash
./tools/test-vue3.sh
```

历史 Vue 2 源码见 `legacy/vue2/`，不再参与构建。
