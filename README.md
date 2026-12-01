<p align="center">
  <a href="https://115.159.207.133/slidework/">
    <img src="docs/cover.png" width="100%" alt="Excalidraw PPT Skill · 手绘图与 HTML 演示，点击进入在线工作台">
  </a>
</p>

<p align="center">
  <strong><a href="https://115.159.207.133/slidework/">打开在线工作台 ↗</a></strong>
  &nbsp;·&nbsp; <a href="https://115.159.207.133/slidework/examples/library-reservations.html">播放示例</a>
  &nbsp;·&nbsp; <a href="#本地安装">本地安装</a>
  &nbsp;·&nbsp; <a href="excalidraw-ppt-skill/references/libraries.md">素材索引</a>
</p>

把实验记录、课堂提纲或项目进展交给 AI 助手，就能得到一张**可编辑的 Excalidraw 图**，或一份**能在浏览器里逐步播放的 HTML 演示**。改稿时，可以直接说「把两组的采样方式写到流程图上，右边的结果图沿用上一版」。

## 演示预览

在《图书馆预约试读》里，先看读者怎样找到新入口，再看一张便签怎样移入优先处理区域。点击动图，可进入对应页面自己翻看。

[![图书馆预约示例节选：预约入口前后对照，以及便签移入优先区域的分步动画](docs/preview.gif)](https://115.159.207.133/slidework/examples/library-reservations.html#3)

**放映**　<kbd>→</kbd> 下一步　<kbd>←</kbd> 上一步　<kbd>O</kbd> 总览　·　[下载 12 页示例，离线播放](https://raw.githubusercontent.com/codingtodeath/excalidraw-ppt-skill/main/excalidraw-ppt-skill/assets/library-reservations.html)

## 本地安装

1. 下载或克隆仓库，把里面的 `excalidraw-ppt-skill/` **子目录**放进 agent 的 skills 目录。Codex 可放在 `~/.agents/skills/excalidraw-ppt-skill/`，打开后应直接看到 `SKILL.md`。
2. 按[初次准备](excalidraw-ppt-skill/SKILL.md#初次准备)安装 Python 依赖和 Chromium。制作原生 Excalidraw 图时，再安装 Node.js 渲染器。
3. 打开新会话，用一份自己的材料试试。

> 用 $excalidraw-ppt-skill 把这份实验记录做成组会演示。先画出两种方法共有的步骤，再逐步揭示采样差异。把两组结果放在同一页，方便大家对照。

随包的 **20 个社区库、796 项素材**里有摊手的人物、文档叠页、带下标的数组等对象。选定对象后，可以把自己的标签、箭头和数据叠上去。[按对象找素材](excalidraw-ppt-skill/references/libraries.md) · [手绘演示指南](excalidraw-ppt-skill/references/html-decks.md)
