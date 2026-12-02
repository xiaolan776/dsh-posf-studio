# POSF 绘图台 · dsh-posf-studio

给 [DeepSeek Harness](https://github.com/deepseek-ai)（DSH）的本地插件：在 Harness 里打开 ProcessOn 导出的 `.posf` / `.pos` 拓扑图，在画布上查看与编辑，再存回 ProcessOn 自己的格式。

![icon](icon.svg)

## 功能

- **导入**：`.posf`（zip：`meta.json` + `*.pos`，兼容 5.0 新布局的 `chartObj.json`）与 `.pos`（纯 JSON）。字段原样保留，不改名、不重排。
- **浏览文件夹**：点「打开」弹出目录浏览器（快捷位置、面包屑、上一级、当前目录搜索、显示全部文件），双击文件夹进入、双击文件打开；「新建」在对话框里选目录 + 文件名 + 尺寸，一步落盘。也支持把路径直接粘进文件名框。
- **查看**：侧栏「拓扑」页，ProcessOn 风格的编辑器布局——顶部菜单行（文件/编辑/选择/视图/插入/画布/排列）+ 工具行，左侧「图形 / 图层」双 tab，中间画布，右侧「页面样式 / 图形样式」双 tab，底部页签、图形计数与缩放条。画布带双层网格（按页面 `gridSize`）、点阵底衬、滚轮缩放、缩放栏与快捷键。
- **图形库**：15 种基础图形——矩形、圆角矩形、胶囊、椭圆、圆形、菱形、三角形、直角三角形、五边形、六边形、八边形、星形、便签、箭头、直线，外加文本与连线/折线。**支持从图形库直接拖到画布**（点选后拖出大小也可以）；形状按 `name` 区分，几何由同一套 primitives 生成，画布 / PNG / SVG 三处一致。
- **图形样式**：右侧「图形样式」tab 可改填充色（含无填充）、边框色 / 粗细 / 实线虚线、圆角半径；**文本**支持字体、字号、加粗/斜体/下划线/删除线、行高、字距、水平/垂直对齐、文字颜色与文字背景；连线也支持颜色 / 粗细 / 虚线。渲染、PNG、SVG 导出三处同源，改完立刻可见。
- **页面样式**：背景颜色（色板 + 自定义取色）、页面尺寸（自定义 / A3 1500×2100 / A4 1050×1500 / A5 750×1050，W/H 中间可 `⇄` 交换）、显示网格、网格档位（小 10 / 正常 15 / 大 20 / 很大 30px）与自定义网格尺寸、A4 打印分隔线（视图开关，不写入文件）。改这些只动画布，不动图形坐标。
- **编辑**：矩形 / 文本 / 连线 / 折线四种元素。
  - 拖动、四角缩放、多选（Shift+点击、框选、`Ctrl+A`）、六种对齐、置顶、删除；
  - 复制粘贴（`Ctrl+C/X/V/D`，连线端点自动重连到副本）；
  - 字号：单个 / 多选 / 全局三档，改字号时会剥掉文本里内联的 `font-size`；
  - 折线工具逐点落点，`Enter` 或双击结束，落在框上会自动吸附到边框。
- **组合与微调**：`Ctrl+G` / `Ctrl+Shift+G` 组合 / 取消组合（写 ProcessOn 的 `group` 字段；点组内任一元素选中整组、拖动整组一起走）；方向键微移 1px、`Shift`+方向键 10px；双击图形**原地编辑文字**（`Esc` 取消，失焦提交）。
- **右键菜单与排布**：画布上右键弹出菜单（复制/粘贴/删除、置顶置底、组合、锁定）；「排列」菜单里还有水平/垂直等距分布（3 个以上元素）。
- **锁定**：`Ctrl+L` 锁定选中元素（写 `locked` 字段），锁定后画布上不可选中/拖动/编辑，图层列表里带 🔒，从图层列表选中后可解锁。
- **导出**：`.posf` / `.pos`（扩展名决定格式，保存时沿用源文件的容器布局）、PNG（按框裁剪、放不下先缩到 75%）、SVG（`foreignObject` 保留 HTML 排版）。
- **给 agent 的工具**：`posf_open`、`posf_devices`、`posf_convert`、`posf_new`。

## 安装

DSH 的插件以 bundle 形式安装。任选其一：

1. **插件管理界面**：打开 **Plugins** → **Add plugin** → 选择本目录（本地目录安装会以链接方式挂载，改动立即生效）。
2. **让 agent 装**：把本目录路径交给 DSH agent，让它调用 `plugin_manager` 的 `install_bundle`。

安装后**刷新页面**，侧栏出现「拓扑」入口。修改 `client.js` 只需刷新；修改 `index.js` / `lib/**` 需要重启 DSH（已安装包不会热替换 JS 模块）。

## 使用

1. 侧栏点「拓扑」→ 点顶部「打开」→ 在目录浏览器里选文件（默认停在上次用过的目录）；或把绝对路径直接粘进浏览器的文件名框。
2. 工具栏切换选择 / 矩形 / 文本 / 连线 / 折线；右侧「图形样式」改文字、坐标、字号。
3. 右侧「页面样式」调背景色、页面尺寸、网格与打印分隔线；底部缩放条控制视图。
4. 「保存」写回原文件，「另存为」换路径；`Ctrl+S` 保存，`Ctrl+Z` 撤销。
5. 「新建」：选目录 + 文件名 + 画布尺寸 → 创建并保存，画布立刻打开。

完整说明与限制见 [docs/DETAIL.md](docs/DETAIL.md)。

## 在另一台电脑安装

前置：那台机器已装好 DSH，装有 git，并且能访问 GitHub（本仓库是私有的，需要先登录一次：`git credential-manager github login`，或用带 `repo` 权限的 PAT）。

```powershell
git clone https://github.com/xiaolan776/dsh-posf-studio.git D:\dev\dsh-posf-studio
```

然后把它装进 DSH，二选一：

- **界面**：打开 **Plugins** → **Add plugin** → 选择 `D:\dev\dsh-posf-studio` 目录；
- **让 agent 装**：把这个绝对路径交给该机器的 DSH agent，让它调用 `plugin_manager` 的 `install_bundle`。

装完**刷新页面**，侧栏出现「拓扑」入口。本地目录安装是链接方式，所以之后 `git pull` 就是更新，不需要重新安装。

## 继续开发（改代码的循环）

没有第三方依赖，但有一步构建：浏览器半拆在 `src/*.js`，`client.js` 是拼接产物。

```powershell
node scripts/build-client.mjs          # src/*.js → client.js
node scripts/build-client.mjs --check  # 检查 client.js 是否落后于 src
```

| 改动位置 | 生效方式 |
|---|---|
| `src/**`（画布 UI、导出、交互） | 先 `node scripts/build-client.mjs`，再刷新页面 |
| `client.js` | 构建产物，别直接改（下次构建会覆盖） |
| `index.js`（工具、HTTP 路由）、`lib/**`（格式层） | 重启 DSH（已安装包不热替换 JS 模块） |
| `package.json`、`cordis.patch.yml`、`locale/*`、`icon.svg` | 重新安装，或重启 DSH |

拼接规则：`src/` 里的文件按 `scripts/build-client.mjs` 的 `FILES` 顺序拼进同一个模块工厂函数体，共享一个作用域——所以没有 import/export，声明顺序就是执行顺序（`FILES` 已按依赖排好）。之所以不拆成真正模块：DSH 的客户端工件是一个 lazy factory，`factory(require)` 只能从浏览器模块表取包（React 等），**没有相对路径模块解析**。

改完先自检语法：

```powershell
node --check client.js
node --check index.js
node --check lib/posf.mjs
node --check lib/fs-browse.mjs
```

建议一台机器改、另一台 `git pull` 验证；两边同时改时先 pull 再 push。

## 已知限制

- 渲染支持矩形、圆角矩形、椭圆、菱形、文本、连线；图片、泳道、便签等不渲染但原样保留。
- 旧文件里若用 ProcessOn 自己的图形 `name` 画圆/菱形，会退回矩形渲染（需样本才能补映射）。
- 文字编辑转纯文本，字号/下标等富文本格式在编辑后不再保留（未编辑的元素不动）。
- `.posf` 里的 `attachment/` 附件不会带出。
- 新写入的颜色/线条字段是插件自有约定，ProcessOn 侧是否识别未验证。
- 画布固定纸面（可改背景色），深色主题下仍是亮面纸。

## 结构

```
package.json            # 包与 dsh.client 声明
cordis.patch.yml        # bundle patch：一条 Host row
index.js                # Host 半：工具 + HTTP 路由
lib/posf.mjs            # .posf/.pos 读写、ZIP 编解码、摘要
lib/fs-browse.mjs       # 目录浏览器（只读）
scripts/build-client.mjs# src/*.js → client.js（无依赖拼接）
src/00-envelope.js      # 模块工厂外壳 + 常量
src/10-strings.js       # 界面文案（zh/en）+ 翻译器
src/20-model.js         # 模型/格式/样式辅助（纯函数）
src/30-export.js        # PNG / SVG 导出
src/40-app.js           # 画布编辑器（React，最大的一块）
src/50-css.js           # 样式表
src/60-register.js      # 侧栏图标 + slot 注册
client.js               # 构建产物（勿手改）
locale/*.json           # 插件列表里的标题/描述
icon.svg                # 图标
docs/DETAIL.md          # 详细说明
docs/PLAN-lightweight.md# 轻量版改造方案与进度
```

## 数据接口

Host 半在 `webServer` 上挂六条只允许本机回环访问的路由：`GET /posf-studio/health|load|fs|browse`、`POST /posf-studio/save|new`。
