---
name: excalidraw-ppt-skill
description: 创建和多轮修改原生 .excalidraw 手写图与单文件 HTML 演示。适用于需要可编辑插图、手绘流程图、科研组会或工作汇报的任务，能按自然语言局部调整并实际查看渲染结果。
---

# Excalidraw 手绘图与演示

按用户要交付的文件选择入口。下方命令从本 skill 目录运行，作品保存到用户的工作目录。自然语言理解和看图都由当前 agent 完成。

| 用户想得到 | 起手方式 | 每次修改后的验收 |
| --- | --- | --- |
| 可编辑的单幅图 | 用 `scripts/excalidraw.py` 创建标准 `.excalidraw`；已有图先 `inspect` | 同目录 PNG，由官方 Excalidraw 引擎在无头 Chromium 中渲染 |
| 手绘风网页 PPT | 读[演示指南](references/html-decks.md)，参考[十二页演示](assets/library-reservations.html)，用 `scripts/deck.py` 构建 | 重新 build、check，打开总览与修改页 |
 
## 手写笔记的视觉语言

先明确一句观众要带走的话，再选图形。流程、对比、机制放大、循环反馈都应有清楚的阅读顺序。[参考图](references/notebook-style.png)展示手写字号、弧线和留白，[绘图指南](references/aesthetic.md)给出具体参数。

- HTML 演示用暖白淡方格纸、常规字重的楷体和手写西文。用颜色帮助听众跟住同一个对象：例如橙色标正在发生的动作，紫色标另一组或返回路径。分步过程中保持对象的颜色、形状和位置线索。
- 单图和演示都按对象选材。先找出观众要认出或跟踪的人、物件和动作，再从[社区素材](references/libraries.md)选形象。例如讲研究生交实验记录，取人物和文档叠页，交给谁、改了哪一处用手写标签和箭头表达。合适的库图直接插入，跨步骤沿用。表格、公式和数据本身能讲清的页可直接排版。
- 原生单图使用 `fontFamily: 5`（Excalifont 与小赖体），用弧线、轻微抖动的边线和浅斜线填充。
- 图上保留结论、短标签、关键数字和必要出处。删去复述标题、解说读图方法和提前介绍下一页的文字；演讲展开写进讲稿。
- 演示中不允许出现非常相似的重复排版。比较相似页面的图形结构、视觉重心和信息关系；相同类别的结果也可以合成一页对比。

## 初次准备

Python 3.10+。在所选 Python 环境安装依赖与 Chromium：

```sh
python -m pip install -r requirements.txt
python -m playwright install chromium
```

原生绘图再运行一次 `python scripts/excalidraw.py setup`，需要 Node.js 20.19+ 和 npm。它在用户缓存中安装锁定版本的官方 Excalidraw 渲染器及字体。Linux 最小系统若缺少浏览器系统库，使用 Playwright 的 `install --with-deps chromium`。第一次准备需要网络，之后内置库和原生绘图均可离线使用。缓存位置可通过 `EXCALIDRAW_LOOP_STATE` 指定。

## 单幅图的迭代

1. 新图按[请求示例](references/requests.md)写一批操作，再运行 `python scripts/excalidraw.py create note.excalidraw create.json`。使用易辨认的元素 ID 或素材实例 key。
2. 收到下一条自然语言要求时，运行 `python scripts/excalidraw.py inspect note.excalidraw`。从磁盘上的最新图获取 revision、文本 ID 和实例位置，保留用户手动改动。
3. 在 patch JSON 中填入该 revision，只修改相关对象。运行 `python scripts/excalidraw.py patch note.excalidraw edits.json`。版本冲突时重新 inspect，按最新状态调整补丁。
4. 用图片查看工具打开命令返回的 PNG，逐项看字体、文字遮挡、连线端点和留白。发现问题继续局部改、重新看，交付可编辑源文件及最新预览。单独刷新预览用 `render note.excalidraw`。用户也可用标准 Excalidraw 编辑器打开源文件，保存后接着迭代。

## HTML 演示的迭代

1. 根据听众、材料、页数和时长为每页写一句结论，然后挑选不同构图。示意数字标明“示例数据”，事实和出处取自用户材料。
2. `python scripts/deck.py new talk.html --title "汇报标题"` 起稿，或复制公开示例。按[演示指南](references/html-decks.md)编写页面、分步动画和讲稿，按[选材指南](references/libraries.md)嵌入手绘素材。
3. `python scripts/deck.py build talk.html` 内嵌引擎、字形子集和图标。首次使用新资源时会下载并缓存。
4. `python scripts/deck.py check talk.html` 导出每页 PNG、总览和检查报告。实际检查改动页、相邻页和动画中间态。后续修订按页面 ID 编辑最新 HTML，再 build、check。交付单文件 HTML；← → 翻页或分步，O 总览，N 讲稿，F 全屏。
