# 贡献指南

感谢你关注并参与 `knife4j-next` 的贡献！本文档说明本地开发环境、代码规范、验证脚本与协作流程，帮助每位贡献者提交一致、可审阅的变更。关于项目支持范围与兼容性边界，请同时参阅 [维护政策](./MAINTENANCE.md)。

## 快速上手

```bash
# 1. Fork 并克隆仓库
git clone https://github.com/<your-username>/knife4j-next.git
cd knife4j-next

# 2. 安装前端依赖（前端工具链统一使用稳定版 Bun 1.5.x，最低 1.5.0；见 .bun-version）
bun front/scripts/check-bun.cjs
cd front && bun install --frozen-lockfile && cd ..

# 3. 启用受版本控制的提交前检查（可选）
git config core.hooksPath .githooks

# 4. 构建并测试 Java 模块（JDK 17，见 .java-version）
./tools/test-java.sh
```

`./tools/test-java.sh` 会依次执行 Spotless 格式检查、开启测试的 Maven `verify`、WebJar 校验以及 smoke 测试证据核验。由于根 POM 默认将 `knife4j-skipTests` 设为 `true`，单独执行 `mvn -B -ntp verify` 会跳过测试，**请勿用它替代提交前验证**。

可选的 `.githooks/pre-commit` 钩子会在暂存区包含 `front/core/` 或 `front/ui-react/` 下的文件时，对整个 `knife4j-core` / `knife4j-ui-react` 包执行 `format:check` 与 `lint`。该钩子检查的是当前工作区而非仅暂存内容，且不覆盖 `front/schema-engine/`；CI 仍是最终合入门禁。

OAS3 前端、Vue3 前端、文档站以及 Knife4x UI 资源同步统一使用稳定版 Bun `1.5.x`（最低 `1.5.0`），无需安装 Node.js。直接消费已发布的 Maven 构件、Go module 或 Rust crate 时，不需要任何 JavaScript 运行时。

## 前端目录与产品线

仓库维护两条独立的前端产品线，请根据 Issue 的 `area:*` 标签在对应目录中开发：

| 源码目录 | 包管理器 | 构建产物 | 下游模块 | OpenAPI 范围与定位 |
|---|---|---|---|---|
| `front/ui-react`（React + Vite） | Bun（版本基线见 `.bun-version`，锁文件为 `front/bun.lock`） | `knife4j/knife4j-openapi3-ui` WebJar；Knife4x Go / Rust 嵌入式 UI | 直接依赖：`knife4j-openapi3-spring-boot-starter`、`knife4j-openapi3-jakarta-spring-boot-starter`、`knife4j-openapi3-webflux-spring-boot-starter`、`knife4j-openapi3-webflux-jakarta-spring-boot-starter`、`knife4j-gateway-spring-boot-starter`、`knife4j-gateway-webmvc-spring-boot-starter`、`knife4j-gateway-boot4-spring-boot-starter`、`knife4j-aggregation-jakarta-spring-boot-starter`；传递依赖：`knife4j-openapi3-boot4-spring-boot-starter`、`knife4j-aggregation-boot4-spring-boot-starter`；跨语言：`knife4x/go`、`knife4x/rust` | **仅 OAS 3 —— 主线演进** |
| `front/vue3`（Vue 3 + Vite） | Bun（版本基线见 `.bun-version`，锁文件为 `front/vue3/bun.lock`） | `knife4j/knife4j-openapi2-ui` WebJar | `knife4j-openapi2-spring-boot-starter`、`knife4j-aggregation-spring-boot-starter` | **仅 Swagger 2 / OAS 2 —— 兼容维护** |

### OAS 3 主线（`front/ui-react`）

```bash
cd front
bun install --frozen-lockfile
bun run --filter knife4j-ui-react dev
```

`front/` 下的 OAS 3 workspace 包含 `core`（`knife4j-core`）、`schema-engine`（`knife4j-schema-engine`）和 `ui-react`（`knife4j-ui-react`）。

- **Maven 构建链路**：`knife4j/knife4j-openapi3-ui/pom.xml` 在 `generate-resources` 阶段依次执行 `bun install --frozen-lockfile`、`bun run --filter knife4j-core build`、`bun run --filter knife4j-schema-engine build` 与 `bun x vite build`，并将构建产物复制到 `META-INF/resources/`。
- **Knife4x 嵌入式 UI 同步**：改动 `front/schema-engine`、`front/core` 或 `front/ui-react` 的构建产物后，需运行 `./tools/sync-knife4x-ui.sh` 同步 Go 与 Rust 的嵌入式静态资源（`./tools/test-front-core.sh` 已内置 `--check` 校验）。

### OAS 2 兼容线（`front/vue3`）

```bash
cd front/vue3
bun install --frozen-lockfile
bun run dev
```

Maven 构建链路：`knife4j/knife4j-openapi2-ui/pom.xml` 在 `generate-resources` 阶段执行 `bun install --frozen-lockfile` 与 `bun run build:Knife4jSpringUi --outDir=...`（OAS 2 WebJar 所需的 Springfox `swagger-resources` 模式），并将产物复制到 `META-INF/resources/`。

范围提醒：OAS 2 产品线仅接收回归修复、安全补丁和显示层缺陷修复，不做功能扩张；新功能统一进入 OAS 3 主线。

## 代码格式与静态检查

仓库通过本地工具与 CI 门禁共同保证格式一致，**所有 PR 合入前必须通过这些检查**。

### 前端（TypeScript / React）

| 工具 | 配置文件 | 作用范围 |
|---|---|---|
| 格式化（`bun fmt`） | `front/core/`、`front/schema-engine/`、`front/ui-react/` 各自的 `.prettierrc` | 由各包的 `format` / `format:check` 脚本定义 |
| 代码检查（`bun lint`） | 各包下的 `bunfig.toml`（`[lint]`） | 由各包的 `lint` 脚本定义 |

```bash
# 检查代码格式（CI 执行此命令）
cd front
bun run --filter knife4j-schema-engine format:check
bun run --filter knife4j-core format:check
bun run --filter knife4j-ui-react format:check

# 自动格式化
bun run --filter knife4j-schema-engine format
bun run --filter knife4j-core format
bun run --filter knife4j-ui-react format
```

### Java（Maven + Spotless）

Java 模块使用 [Spotless](https://github.com/diffplug/spotless) 配合 Eclipse 格式化配置：

```bash
# 检查代码格式（CI 执行此命令，存在格式差异时失败）
cd knife4j && mvn -B -ntp spotless:check

# 自动格式化
cd knife4j && mvn -B -ntp spotless:apply
```

### IntelliJ IDEA 用户

IntelliJ IDEA 默认不会自动读取项目的 Spotless 格式化规则。为避免保存时自动重排引入无关噪音：

1. **关闭保存时自动格式化**：`Settings → Tools → Actions on Save` → 取消勾选 `"Reformat code"` 与 `"Optimize imports"`。
2. **导入 Eclipse 代码风格**（可选，用于手动格式化）：
   - 打开 `Settings → Editor → Code Style → Java → ⚙ → Import Scheme → Eclipse XML Profile`
   - 选择 `knife4j/src/main/resources/spotless_knife4j_formatter.xml`
3. **启用 EditorConfig 插件**（IDEA 2024+ 已内置）：确保缩进与换行符符合 `.editorconfig`。

### VS Code 用户

建议安装以下扩展：

- `EditorConfig.EditorConfig`
- `esbenp.prettier-vscode`
- `dbaeumer.vscode-eslint`

VS Code 会自动读取各子工程中的 `.prettierrc` 与根目录 `.editorconfig`。

## 换行符与空白字符

- 所有文本文件统一使用 **LF** 换行符（由 `.gitattributes` 约束）。
- `.bat` / `.cmd` / `.ps1` 脚本使用 **CRLF**。
- 保存时移除行尾多余空白（Markdown 除外，末尾两个空格表示换行）。
- 文件末尾保留一个空行。

上述规则由仓库根目录下的 `.editorconfig` 与 `.gitattributes` 统一约束。

## 本地验证脚本

请在本地运行与 CI 一致的验证脚本：

```bash
# 前端 schema-engine / core / React（含 Knife4x 嵌入资源同步校验）
./tools/test-front-core.sh

# 前端 Vue3（OAS2 doc.html）
./tools/test-vue3.sh

# Java（Spotless + Maven verify + WebJar + smoke 测试证据）
./tools/test-java.sh

# 文档站构建（VitePress）
./tools/test-docs.sh

# Knife4x Go 与 Gin 示例
./tools/test-knife4x-go.sh

# Knife4x Rust 与 Axum 示例
./tools/test-knife4x-rust.sh

# 全区域验收（Java、front-core、Vue3、文档站、Knife4x Go / Rust、嵌入 UI 同步校验）
./tools/test-all.sh
```

若改动跨越部分区域，运行受影响区域脚本的并集即可；`./tools/test-all.sh` 用于全区域变更或整体验收。可通过 `git diff --name-only <base>...<head> | ./tools/ci-changes.sh` 查看当前改动会触发哪些 CI 任务（三点比较与 PR CI 的 merge-base diff 一致）。

## 分支、提交与流程规范

- **分支命名**：关联 Issue 的自动化/协作分支使用 `agent/<task-id>-<short-slug>`，无关联 Issue 使用 `agent/adhoc-<short-slug>`，或使用语义清晰的描述性分支名；不直接向 `master` 推送。
- **提交信息与语言**：提交说明、Issue 与 PR 标题及正文统一使用中文（常用前缀如 `修复：`、`优化：`、`文档：`、`维护：`、`构建：`），代码标识符、路径、命令与 label 保留原文。
- **先复现再修复**：Bug 与回归问题须先在未打补丁基线建立可重复的复现证据，修复后保留回归验证；不为违反所声明 OpenAPI / Swagger 规范的文档增加猜测式 alias 或静默转换。
- **小步可回滚**：每个 PR 只聚焦一件可独立验证的事，避免将大面积格式化与功能变更混入同一 PR。

## PR 提交检查清单

提交 PR 前请确认：

- [ ] 前端改动已通过 `bun run --filter <pkg> format:check`（若触及 OAS3 前端，已执行 `./tools/sync-knife4x-ui.sh` 同步嵌入 UI）
- [ ] Java 改动已通过 `mvn -B -ntp spotless:check`
- [ ] `./tools/test-front-core.sh` 通过（若改动了 `schema-engine` / `core` / React UI）
- [ ] `./tools/test-vue3.sh` 通过（若改动了 Vue3 / OAS2 UI）
- [ ] `./tools/test-java.sh` 通过（若改动了 Java 代码）
- [ ] `./tools/test-docs.sh` 通过（若改动了文档站）
- [ ] `./tools/test-knife4x-go.sh` 通过（若改动了 Knife4x Go）
- [ ] `./tools/test-knife4x-rust.sh` 通过（若改动了 Knife4x Rust）
- [ ] 涉及页面可见 UI 变更（`front/ui-react`、`front/vue3`、`docs` 等）时，PR 正文已附实际页面截图或修复前后对比图；若触及前端代码但无可见变化，已在 PR 中注明“无页面可见变更”
- [ ] 无意外的换行符或纯空白字符差异

## 问题与反馈

如有疑问或建议，欢迎在 GitHub 提交 [Issue](https://github.com/songxychn/knife4j-next/issues) 或发起讨论。若发现安全漏洞，请按 [安全政策](./SECURITY.md) 私密上报，切勿在公开渠道提前披露可利用细节。
