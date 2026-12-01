# POSF 绘图台 · dsh-posf-studio

给 [DeepSeek Harness](https://github.com/deepseek-ai)（DSH）的本地插件：在 Harness 里打开 ProcessOn 导出的 `.posf` / `.pos` 拓扑图，在画布上查看与编辑，再存回 ProcessOn 自己的格式。

![icon](icon.svg)

## 功能

- **导入**：`.posf`（zip：`meta.json` + `*.pos`，兼容 5.0 新布局的 `chartObj.json`）与 `.pos`（纯 JSON）。字段原样保留，不改名、不重排。
- **查看**：侧栏「拓扑」页，文件列表 + 元素树 + 画布 + 属性栏。画布带双层网格（按页面 `gridSize`）、点阵底衬、滚轮缩放、缩放栏与快捷键。
- **编辑**：矩形 / 文本 / 连线 / 折线四种元素。
  - 拖动、四角缩放、多选（Shift+点击、框选、`Ctrl+A`）、六种对齐、置顶、删除；
  - 复制粘贴（`Ctrl+C/X/V/D`，连线端点自动重连到副本）；
  - 字号：单个 / 多选 / 全局三档，改字号时会剥掉文本里内联的 `font-size`；
  - 折线工具逐点落点，`Enter` 或双击结束，落在框上会自动吸附到边框。
- **导出**：`.posf` / `.pos`（扩展名决定格式，保存时沿用源文件的容器布局）、PNG（按框裁剪、放不下先缩到 75%）、SVG（`foreignObject` 保留 HTML 排版）。
- **给 agent 的工具**：`posf_open`、`posf_devices`、`posf_convert`、`posf_new`。

## 安装

DSH 的插件以 bundle 形式安装。任选其一：

1. **插件管理界面**：打开 **Plugins** → **Add plugin** → 选择本目录（本地目录安装会以链接方式挂载，改动立即生效）。
2. **让 agent 装**：把本目录路径交给 DSH agent，让它调用 `plugin_manager` 的 `install_bundle`。

安装后**刷新页面**，侧栏出现「拓扑」入口。修改 `client.js` 只需刷新；修改 `index.js` / `lib/**` 需要重启 DSH（已安装包不会热替换 JS 模块）。

## 使用

1. 侧栏点「拓扑」→ 顶部填 `.posf` 绝对路径（支持全角符号自动纠正）→ 打开，或点「浏览目录」。
2. 工具栏切换选择 / 矩形 / 文本 / 连线 / 折线；右侧改文字、坐标、字号。
3. 「保存」写回原文件，「另存为」换路径；`Ctrl+S` 保存，`Ctrl+Z` 撤销。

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

没有构建步骤、没有 npm 依赖，改文件即可。生效范围不同：

| 改动位置 | 生效方式 |
|---|---|
| `client.js`（画布 UI、导出、交互） | 刷新页面 |
| `index.js`（工具、HTTP 路由）、`lib/**`（格式层） | 重启 DSH（已安装包不热替换 JS 模块） |
| `package.json`、`cordis.patch.yml`、`locale/*`、`icon.svg` | 重新安装，或重启 DSH |

改完先自检语法（DSH 自带 node 也能用）：

```powershell
node --check client.js
node --check index.js
node --check lib/posf.mjs
```

建议一台机器改、另一台 `git pull` 验证；两边同时改时先 pull 再 push。

## 已知限制

- 只支持矩形、文本、连线三类元素；图片、泳道、分组、便签不渲染但原样保留。
- 文字编辑转纯文本，字号/下标等富文本格式在编辑后不再保留（未编辑的元素不动）。
- `.posf` 里的 `attachment/` 附件不会带出。
- 导出未在 ProcessOn 侧实际导入验证。
- 画布固定白纸，深色主题下没有暗色纸面。

## 结构

```
package.json        # 包与 dsh.client 声明
cordis.patch.yml    # bundle patch：一条 Host row
index.js            # Host 半：工具 + HTTP 路由
lib/posf.mjs        # .posf/.pos 读写、ZIP 编解码、摘要
client.js           # 浏览器半：画布编辑器（单文件，无构建）
locale/*.json       # 插件列表里的标题/描述
icon.svg            # 图标
docs/DETAIL.md      # 详细说明
```

## 数据接口

Host 半在 `webServer` 上挂五条只允许本机回环访问的路由：`GET /posf-studio/health|load|browse`、`POST /posf-studio/save|new`。
