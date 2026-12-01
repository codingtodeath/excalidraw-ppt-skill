# Excalidraw PPT Skill · 手绘演示与笔记

**[打开在线工作台，直接体验 ↗](https://115.159.207.133/slidework/)**　·　[播放 12 页手绘示例](https://115.159.207.133/slidework/examples/library-reservations.html)　·　[本地安装](#本地安装)

把组会记录、课程提纲或项目进展交给 AI 助手，告诉它这次想讲清什么。它可以画一张能继续编辑的 Excalidraw 图，也可以做一份带分步动画的 HTML 演示。下一轮直接说“保留右边的结果图，把左边的采样流程展开”，就能接着改。

[![图书馆预约示例：先对照预约入口的新旧位置，再看便签移入优先处理区域。点击播放完整演示。](docs/preview.gif)](https://115.159.207.133/slidework/examples/library-reservations.html#3)

*上图节选自公开示例「图书馆预约试读」。打开完整演示后，按 → 看下一步，按 O 看总览。* [下载示例 HTML](https://raw.githubusercontent.com/codingtodeath/excalidraw-ppt-skill/main/excalidraw-ppt-skill/assets/library-reservations.html)

## 可以做什么

| 你要讲的内容 | 适合的交付物 |
| --- | --- |
| 组会里比较两种方法，指出采样步骤从哪里开始不同 | **手绘图** · 交付可编辑的 `.excalidraw` 和 PNG 预览，可继续移动节点、改字或补箭头 |
| 课上请学生先判断二分查找该保留哪一半，再揭示答案 | **HTML 演示** · 将提问、圈中点和标出保留区间分步播放，下载后可离线打开 |
| 汇报计划与实际进度，讨论需要协调的事项 | **HTML 演示** · 用一张对照表讲清差异；在线工作台也能拖动部件、调整文字和字号 |

## 本地安装

1. 下载或克隆仓库，把其中的 `excalidraw-ppt-skill/` **子目录**放入 agent 的 skills 目录。Codex 可使用 `~/.agents/skills/excalidraw-ppt-skill/`。打开该目录，应能直接看到 `SKILL.md`。
2. 按 [初次准备](excalidraw-ppt-skill/SKILL.md#初次准备) 安装 Python 依赖和 Chromium。生成原生 Excalidraw 图还需要 Node.js 渲染器。
3. 打开新会话，输入下面这样的需求。

> 用 $excalidraw-ppt-skill 把这份实验记录做成组会演示。先画出两种方法共有的步骤，再分步揭示采样方式的差异。一页放两组结果，方便大家对照。

随包附有 **20 个社区库、796 项素材**。可以拿摊手的小人表现读者的困惑，用一叠文档表现交接，再把这次特有的箭头、标签和数据单独画出来。[按对象挑选素材](excalidraw-ppt-skill/references/libraries.md) · [查看演示指南](excalidraw-ppt-skill/references/html-decks.md)
