# Workspace Editor Architecture

## 1. 定位

Workspace Editor 是一个运行在浏览器中的通用虚拟工作区编辑器。它负责编辑文件集合，不理解任何具体业务领域。

认证、权限、接口参数、发布状态、领域文件规范和产品埋点均由宿主应用负责，通过扩展接口与编辑器组合。

## 2. 设计原则

1. **Core 无 UI 依赖**：`core` 不依赖 React、DOM 和宿主设计系统。
2. **受控数据流**：编辑器通过 `value/onChange` 工作，宿主决定数据保存位置。
3. **每实例隔离**：状态随组件实例创建，不使用全局单例 Store。
4. **领域能力外置**：校验、导入导出、版本和发布动作通过扩展接口注入。
5. **公共依赖优先**：开源包不得依赖宿主设计系统、业务 API 或内部工具包。
6. **渐进接入**：宿主可以只使用 Core，也可以使用完整 React 编辑器。
7. **样式自包含**：交互控件使用原生 HTML，默认样式编译为作用域 CSS，不要求宿主安装 UI 组件库或配置 Tailwind 扫描。

## 3. 分层

```text
Host application
  ├─ persistence adapter
  ├─ domain validator
  └─ custom commands
          │
          ▼
React integration
  ├─ WorkspaceEditor
  ├─ file explorer / tabs / code editor / preview
  ├─ lazy document formatting
  ├─ command and validation presentation
  └─ WorkspaceWorkbench revision orchestration
          │
          ▼
Headless core
  ├─ workspace snapshot and path model
  ├─ change tracking and diff
  ├─ validator / codec contracts
  └─ persistence and revision contracts
```

### 3.1 Core

目录：`src/core`

职责：

- 定义文本文件、二进制文件和工作区快照
- 路径归一化和变更计算
- 定义 Validator、Codec、Persistence Adapter 和 Command 契约
- 承载无 UI 的文件树、Diff 与状态转换逻辑

禁止：

- React 类型和 Hook
- 浏览器通知、Modal、路由
- 任何具体业务文件名或接口字段

### 3.2 React

目录：`src/react`

职责：

- 文件浏览器、标签页、代码编辑和预览区域
- 将 Core 状态映射为交互
- 展示校验结果和执行宿主命令
- 提供默认中文、内置英文和逐项文案覆盖能力
- 通过按需加载的 Formatter 提供格式化按钮、快捷键和保存前格式化
- 支持受控、只读和多实例模式

使用 CodeMirror 作为文本编辑内核，Lucide 提供图标。React 层不依赖任何 UI 组件库。运行时预览不是所有宿主都需要，因此应作为可选扩展。

### 3.3 Codecs

目录：`src/codecs`

Codec 负责外部格式与 `WorkspaceSnapshot` 之间的转换。ZIP 是首个内置 Codec，不包含领域目录约束。

```ts
interface WorkspaceCodec<TInput, TOutput> {
  decode(input: TInput): Promise<WorkspaceSnapshot>;
  encode(snapshot: WorkspaceSnapshot): Promise<TOutput>;
}
```

### 3.4 Host adapters

Persistence Adapter 只表达版本加载和保存：

```ts
interface WorkspacePersistenceAdapter {
  listRevisions(): Promise<WorkspaceRevision[]>;
  load(revisionId?: string): Promise<WorkspaceSnapshot>;
  save(snapshot: WorkspaceSnapshot): Promise<WorkspaceSnapshot | undefined>;
}
```

`WorkspaceWorkbench` 默认只使用 Adapter 完成加载与保存，不展示版本选择器。只有宿主显式设置
`showRevisionSelector={true}` 时才加载版本列表并展示版本 UI。这样普通编辑场景不会被版本概念侵入，
同时保留有审计、回溯需求的宿主扩展能力。

发布不是编辑器的固有语义。宿主可注册自己的发布、提交、回放或部署 Command。

## 4. 公共入口

```text
workspace-editor             React 组件和常用 Core API
workspace-editor/core        无 UI 的模型及算法
workspace-editor/react       React 组件
workspace-editor/codecs      Codec 定义和内置实现
workspace-editor/formatters  Formatter 定义和 Prettier 实现
workspace-editor/style.css   默认样式
```

## 5. 数据流

```text
Host snapshot
    │ value
    ▼
WorkspaceEditor
    │ onChange
    ▼
Host state
    │ adapter.save
    ▼
Host backend
```

编辑器不直接请求后端。`WorkspaceWorkbench` 只编排通用 Revision 契约；鉴权、接口实现、领域错误文案和发布流程仍由宿主处理。

## 6. Rstack 构建

- `rslib.config.ts`：npm 库构建，底层使用 Rspack
- `rsbuild.config.ts`：本地 Demo，底层使用 Rspack Dev Server
- `@rsbuild/plugin-react`：TypeScript/JSX 转译与 React 开发支持
- Rslib 内置 CSS 处理：输出 `dist/index.css`
- ESM：`dist/*.js`
- CommonJS：`dist/*.cjs`
- Rslib DTS：生成 `dist/*.d.ts`
- React 与 ReactDOM：peer dependencies，不打入产物

Workspace Editor 是 npm 组件库，不使用面向 Web 应用的 EdenX App。Rslib 是 EdenX Module 独立后的官方库构建方案，既满足 Rspack 技术栈要求，也避免手工维护底层打包配置。

## 7. 通用边界

| 能力 | Workspace Editor | 宿主应用 |
| --- | --- | --- |
| 文件树、Tabs、编辑状态 | 提供 | 组合 |
| 拖拽移动、行内重命名 | 提供 | 配置只读状态 |
| 文本编辑、只读模式 | 提供 | 配置 |
| ZIP 导入导出 | 通用 Codec | 可替换 Codec |
| 文件 Diff | 通用算法和 UI | 提供 baseline |
| 文档格式化 | 按需加载 Prettier；支持替换 Formatter | 决定是否开启保存前格式化 |
| 预览 | 默认文本/HTML/图片预览 | 可注入 Preview Renderer |
| 校验结果 | Problems 面板与路径跳转 | 注入 Validator |
| 版本加载 | 可选 Revision Workbench；选择器默认关闭 | 实现 Adapter 并决定是否开启 |
| 保存操作 | 回调、状态反馈与 Adapter 契约 | 实现 API |
| 领域校验、权限、埋点 | 不提供 | 实现 |

## 8. 后续扩展

1. 可选的语言服务协议（LSP）适配层。
2. 面向大文件集的虚拟化文件树。
3. 可插拔终端和运行任务面板。
4. 协同编辑适配器。
