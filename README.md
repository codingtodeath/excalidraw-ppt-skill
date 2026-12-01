# Excalidraw 手绘图与演示

**[在线体验手绘演示工作台](https://115.159.207.133/slidework/)**（需要访问密码）。输入需求、上传参考资料，即可生成、预览和下载 HTML 演示，也可以在网页里拖动部件、改字或调整字号。

Excalidraw Loop 让 Codex 等 AI 助手用自然语言制作和修改两种作品。单幅图保存为可编辑的 `.excalidraw`，适合画流程、机制和反馈路径。组会、课堂和工作汇报可做成单文件 HTML 演示，用方向键逐步展示对象移动、条件变化和结果对照。

## 看一个例子

图书馆预约示例有 12 页。第 3、4 页用两种人物姿态表现读者找到入口和遇到困难，第 9 页用移动的便签讲解优先级。下载 HTML 后用浏览器打开，按 → 前进，按 O 看总览。[下载公开示例](https://raw.githubusercontent.com/codingtodeath/excalidraw-ppt-skill/main/excalidraw-loop/assets/library-reservations.html)

## 在自己的 agent 中使用

1. 下载或克隆本仓库，将整个 `excalidraw-loop/` 子目录复制到 agent 的 skills 目录。Codex 可放在 `~/.agents/skills/excalidraw-loop/`。
2. 按技能说明的“初次准备”安装 Python 依赖和 Chromium。制作原生 Excalidraw 图时，还需准备 Node.js 渲染器。[安装与使用说明](excalidraw-loop/SKILL.md#初次准备)
3. 打开新会话，给出场景、听众和要讲清的问题。后续直接描述想改的部分即可，例如“把两种方法的采样方式写到流程图上，右边的结果图沿用上一版”。

随包包含 20 个社区库、796 项素材。人物、文档和设备按对象选取，文字、数据和箭头可根据本次内容单独绘制。[素材目录与来源](excalidraw-loop/references/libraries.md)
