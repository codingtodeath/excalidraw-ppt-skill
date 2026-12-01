# 社区素材选材

随包的 20 个库有 796 项素材。下面的 **#编号从 0 开始，只在对应库内有效**。有些原库没有给图形起名，这里的中文描述按图形外观填写。按库的英文全名和编号即可找到同一项。

## 从要讲的问题选图

先抓住场景里的对象和动作。读者、记录员或讲课的人，可从 **Stick Figures** 挑姿态；附件、实验记录和交付物可查 **Icons**；手机、浏览器和数据库可查 **Software Architecture**。选到合适的编号后，把原图放在动作发生的位置，另加本次材料中的标签。库图自带的示例数值和文字要先核对，需要逐字修改或逐步揭示的内容单独画。

- **组会里解释“平均分接近，结果稳定吗”**：从 Data Viz 取 #26 箱线图作构图参考，用真实实验数据画出两组分布，标出中位数和离散程度。如果手上只有均值，就用 #3 分组条形图表达已有结果。
- **课上演示“一次左旋改了哪条边”**：在 Algorithms and Data Structures 里选 #15 树和 #8 左旋。保留节点标签、根的位置和左右子树的颜色，分两步画出换边前后，学生就能跟住同一节点。
- **工作汇报里讲“谁交了什么、谁在等”**：从 Stick Figures 取 #0 人物，用 Icons 的 #1 文档表示交付物，交接线旁写负责人或时间。需要表现疑问时，把接手人的姿态换成 #6 摊手即可。
- **产品评审里讲“为什么现在无法提交”**：页面整体用 Basic UX/wireframing elements 的 #35 弹窗示意。要放大解释一个选项时，再换 Forms 的 #13 未选、#14 已选或 #16 禁用，用同一个位置呈现状态变化。

一张图先选能承担叙事的主角，再补必要的关系。讲人和决策时，把手写批注贴近人物、分支或动作。讲基础设施时，业务名放在对应图形旁，同一个组件在前后页沿用同一造型。

## 各库里有什么

### 人物、文档与界面

| 库 | 看得见的图形（原库编号） | 可以怎样用 |
| --- | --- | --- |
| **Stick Figures** | #0 基础线描小人，#1 戴礼帽、留胡子的人，#4 老人，#5 孩子，#6 摊手，#7 开心，#8 难过。 | 讲用户访谈或服务旅程，选一个能认出的角色重复出场。需要强调体验变化时，再换表情或姿态。 |
| **Icons** | #1 一叠文档、#4 夹板、#7 回形针、#17 上传、#18 下载，另有 #33 XLS、#34 DOC、#35 PDF 文件图标。 | 讲交付或资料流转。用回形针表示附件，用带扩展名的纸张区分输入和产物，听众能看出到底交付了什么。 |
| **Awesome Icons** | #2 放大镜、#5 锁、#6 时钟、#10 日历、#14 用户组、#17 定位、#21 通知铃。 | 讲产品操作或汇报日程。比如“谁能看见这条提醒”可用用户组、锁和铃铛；只配和本页动作有关的符号。 |
| **Basic UX/wireframing elements** | #2 图片占位、#3 头像、#4/#5 开关的开与关、#22 菜单、#31 滑杆、#35 完整弹窗。 | 拼产品原型和操作前后对照。保留页面骨架，在第二幅图只改变开关或浮出弹窗，更容易看清用户刚才做了什么。 |
| **Forms** | #1 三段选择器、#2 下拉框、#3 日期输入、#13–#18 复选框的未选、已选、半选及禁用态，#19 起是单选控件。 | 讲表单规则、权限和批量选择。比如“仅部分子项被选中”，直接放大 #15 半选框，把原因标在横杠旁。 |

### 数据、算法与判断

| 库 | 看得见的图形（原库编号） | 可以怎样用 |
| --- | --- | --- |
| **Data Viz** | #3 分组条形、#14 散点、#17 日历热图、#19 瀑布、#26 箱线、#27 小提琴。 | 比较不同方法用分组条形，看两个量的关联用散点，拆解总量增减用瀑布。库图是构图样例，发布实验结果时按真实数据重画刻度、图形和单位。 |
| **Algorithms and Data Structures (Arrays, Matrices, Trees ...)** | #1 带下标的十格数组、#7 横向五节点链表、#8/#9 左旋和右旋、#15 树、#19 五乘五矩阵。 | 教数组寻址可圈出一个下标，教链表可只改变一条指针，教矩阵遍历可逐格点亮访问路径。保留上一步的位置与编号。 |
| **Decision flow control** | 同一个判断菱形有八种进出线布局。#2/#3 从水平方向分出两个结果，#4/#5 把结果分到上、下，#6/#7 将两条斜线放在菱形同一侧。图形自带红、绿标记。 | 讲实验样本筛选、验收或重试。先按回路所需空间选朝向，把判断写成能回答的问题，两条路分别注明“通过 / 退回”等实际结果。 |
| **Shapes for UML & ER Diagrams** | #0 带分隔栏的框，#5 空心菱形连线、#6 实心菱形连线、#7 空心三角连线，#13–#15 数量关系标签，#16 用例椭圆、#17 参与者。 | 数据建模课可在订单和明细间标一对多。面向对象设计用菱形区分聚合与组合，用空心三角表示泛化；标清关系所在的一端。 |

### 系统草图与网络

| 库 | 看得见的图形（原库编号） | 可以怎样用 |
| --- | --- | --- |
| **Software Architecture** | 七幅简笔图里有 #1 蓝色圆柱数据库、#2 红色叠层、#4 文档叠页、#5 浏览器窗口和 #6 手机。 | 面向非技术听众讲“读者用手机打开文档”，手机、文档两幅图就够。需要解释存储时，再加蓝色圆柱。 |
| **System Design Components** | Rohan Pithadiya 的 24 项有 #1 应用服务器、#6 关系数据库、#7 对象存储、#13 键值缓存、#16 负载均衡和 #17 消息队列。 | 讲一次请求为什么变快，画出命中缓存和访问数据库的两条路径；讲异步处理时，换用信封形的队列，把消费者画在后面。 |
| **Systems Design Components** | Arach Tchoupani 的六项中，#0 是一幅完整的云基础设施草图，#1 云朵、#2 横向管道、#3 叠放的服务器、#4/#5 两种数据库圆柱都可单取。 | 白板讨论先用云、管道和库勾勒数据去向，组件名称留到方案确定后再补。和上一个近名库相比，这组线条简单，适合小尺寸全景。 |
| **Architecture diagram components** | #0 Slack、#1 Docker、#2 GitHub，另有 #3 VPC、#4 私有子网、#5 公有子网、#6 单人、#7 人群、#9 服务器。 | 讲服务开放范围，把入口和内部服务放进不同子网，再画用户从何处进入。讲代码交付时才取 GitHub、Docker 等具体标志。 |
| **System Design Template** | #0 设计步骤提纲、#1 流程叙事样张、#2 反馈气泡、#3 空白对照表、#4 分隔线、#6 含用户/API/数据库的高层设计底稿。 | 适合方案评审现场。用 #3 记下候选方案与取舍，或取 #6 推演成功和出错两条路径。呈现前换掉示例文字，保留本次讨论用得上的部分。 |
| **Network topology icons** | #0–#2 不同角度的立体电脑，#3 VPN、#4 防火墙、#5 服务器、#6 交换机、#7 集线器、#8 路由器、#9 客户端。 | 讲远程访问或网络故障。在客户端与服务器之间按实际顺序接入 VPN、防火墙等节点，将故障标在那一跳连接上。 |

### 云服务、工具与品牌

| 库 | 看得见的图形（原库编号） | 可以怎样用 |
| --- | --- | --- |
| **Cloud** | #4 AWS、#5 Azure、#6 Google Cloud 标志，还有 #8 芯片、#9 数据库、#10 地球、#11 云朵、#16 监控屏、#17 API 齿轮。 | 讲跨云部署或从设备到云端的路径。只讨论概念时用芯片、云朵和监控屏；需要区分部署在哪个平台时才加品牌。 |
| **AWS Architecture Icons** | #4 Kinesis、#10 Glue、#15 Redshift、#16 QuickSight、#23 Athena、#31 SageMaker、#192 IAM，覆盖采集、加工、分析和权限等环节。 | 在确实使用 AWS 的项目里讲数据如何到达报表，挑实际采用的服务串成链路。讲通用“收集与分析”时，用手写动词更清楚。 |
| **Google Icons** | 多数是 Google Cloud 服务徽标，包括 #6 API Gateway、#13 Artifact Registry、#18 BigQuery、#30 Cloud Build、#31 Cloud CDN、#96 GKE。 | 汇报实际的 Google Cloud 交付流程，可把 Cloud Build、Artifact Registry、GKE 分别标成“构建、存放镜像、运行”，让听众读懂品牌名背后的动作。 |
| **Software Logos** | #2 Docker 鲸鱼、#3 JSON 文档、#4 Kubernetes 舵轮、#5 Redis 叠层、#6 NGINX、#12 PostgreSQL 象头、#13 GitHub、#17 DNS 地球。 | 讲技术选型、组件替换或两套实验环境的差异。把标志放在起区别作用的组件旁；正文写清楚它在这套系统里做什么。 |
| **Dev Ops Icons** | 浅色手绘工具标志，包括 #1 Kubernetes、#2 Docker、#4 带勾的流水线、#6 VS Code、#10 GitLab、#16 Git、#17 Webhook、#27 Terraform。 | 适合解释“提交一次代码，怎样触发部署”。Git、Webhook、流水线可各占一站。浅色细线缩小后容易看不清，尽量放大主体，旁边配短标签。 |

## 榜单与来源

以下为 2026-12-01 的社区累计下载榜快照。原生文件共 796 项，按几何、文字、样式和绑定比对后仍为 796 项，保留原库编号。下载量用于记录来源。各库的文件名、哈希、下载地址及重复项映射见随包目录。[官方榜单](https://libraries.excalidraw.com/?sort=downloadsTotal) · [机器可读目录](../assets/community/catalog.json) · [随附许可](../assets/community/LICENSE)

| 名次 | 素材库 | 作者 | 累计下载 | 原库条目 |
| --- | --- | --- | ---: | ---: |
| 1 | [Software Architecture](https://libraries.excalidraw.com/?sort=downloadsTotal#youritjang-software-architecture) | Youri Tjang | 201,634 | 7 |
| 2 | [System Design Components](https://libraries.excalidraw.com/?sort=downloadsTotal#rohanp-system-design) | Rohan Pithadiya | 86,756 | 24 |
| 3 | [Architecture diagram components](https://libraries.excalidraw.com/?sort=downloadsTotal#anna-pastushko-architecture-diagram-components) | Anna Pastushko | 86,745 | 11 |
| 4 | [Software Logos](https://libraries.excalidraw.com/?sort=downloadsTotal#drwnio-drwnio) | drwnio.polyrand.net | 61,905 | 18 |
| 5 | [Stick Figures](https://libraries.excalidraw.com/?sort=downloadsTotal#youritjang-stick-figures) | Youri Tjang | 58,169 | 9 |
| 6 | [AWS Architecture Icons](https://libraries.excalidraw.com/?sort=downloadsTotal#childishgirl-aws-architecture-icons) | Anna Pastushko | 53,586 | 249 |
| 7 | [Shapes for UML & ER Diagrams](https://libraries.excalidraw.com/?sort=downloadsTotal#bjoernkw-uml-er-library) | BjoernKW | 53,283 | 21 |
| 8 | [Forms](https://libraries.excalidraw.com/?sort=downloadsTotal#g-script-forms) | NicolasGoudry@G.Script | 53,162 | 26 |
| 9 | [Data Viz](https://libraries.excalidraw.com/?sort=downloadsTotal#dbssticky-data-viz) | dbs-sticky | 40,627 | 32 |
| 10 | [Awesome Icons](https://libraries.excalidraw.com/?sort=downloadsTotal#ferminrp-awesome-icons) | ferminrp | 36,069 | 24 |
| 11 | [Cloud](https://libraries.excalidraw.com/?sort=downloadsTotal#cloud-cloud) | rfranzke | 33,729 | 19 |
| 12 | [Basic UX/wireframing elements](https://libraries.excalidraw.com/?sort=downloadsTotal#gabrielamacakova-basic-ux-wireframing-elements) | gabi.macakova | 33,206 | 69 |
| 13 | [Decision flow control](https://libraries.excalidraw.com/?sort=downloadsTotal#aretecode-decision-flow-control) | James Wiens | 31,682 | 8 |
| 14 | [System Design Template](https://libraries.excalidraw.com/?sort=downloadsTotal#aretecode-system-design-template) | James Wiens | 30,067 | 8 |
| 15 | [Google Icons](https://libraries.excalidraw.com/?sort=downloadsTotal#mguidoti-google-icons) | Marcus Guidoti | 29,581 | 139 |
| 16 | [Icons](https://libraries.excalidraw.com/?sort=downloadsTotal#xxxdeveloper-icons) | xxxDeveloper | 26,890 | 65 |
| 17 | [Systems Design Components](https://libraries.excalidraw.com/?sort=downloadsTotal#arach-systems-design-components) | Arach Tchoupani | 23,425 | 6 |
| 18 | [Dev Ops Icons](https://libraries.excalidraw.com/?sort=downloadsTotal#markopolo123-dev_ops) | Mark Sharpley | 23,280 | 29 |
| 19 | [Network topology icons](https://libraries.excalidraw.com/?sort=downloadsTotal#dwelle-network-topology-icons) | dwelle | 22,258 | 10 |
| 20 | [Algorithms and Data Structures (Arrays, Matrices, Trees ...)](https://libraries.excalidraw.com/?sort=downloadsTotal#intradeus-algorithms-and-data-structures-arrays-matrices-trees) | intradeus | 21,828 | 22 |

参考图中的人物和文档造型取材自社区的 David Hurt、drwnio 及 Software Architecture 素材。

## 查看编号与插入素材

在 skill 目录运行。下面先列出库，再打开一张九种人物姿态的编号预览图。大库可以递增 `--offset` 分页，每张最多 18 项。

```sh
python scripts/excalidraw.py libraries
python scripts/excalidraw.py items "Stick Figures"
python scripts/deck.py lib-preview "Stick Figures" --offset 0 --limit 9 --out figures.png
```

- **单幅 Excalidraw 图**：在 `operations` 中加 `{"op":"library","source":"Stick Figures","index":6,"key":"reviewer","x":210,"y":245,"width":84}` 即可插入摊手的人。原生笔画、内部组和绑定保留，后续能移动整组，也能编辑成员。[完整请求示例](requests.md)
- **HTML 演示**：对已有的演示运行 `python scripts/deck.py lib-add talk.html reviewer "Stick Figures" 6`，在页面用 `<i class="ic" data-lib="reviewer" style="--s:160px"></i>` 放置它。同一个名字可以在后续页面复用，图形和来源随 HTML 保存。
- **已有下载文件**：也可用本地 `.excalidrawlib` 路径代替库名。预览一下实际笔触和尺寸。HTML 导入支持矢量元素，遇到仅含嵌入位图的条目，先检查随附资源。

## 随包库缺少某个动作时

如果内容需要两个人围着白板讨论，或需要一个出故障的机器人，可以到官方社区按动作找图。下表是可另外下载的库。[官方社区素材库](https://libraries.excalidraw.com/?theme=light&sort=default)

| 搜索词 | 作者 | 图形与使用场景 |
| --- | --- | --- |
| Robots | Kaligule | 有站立、举手、观察、故障等机器人的姿态。讲智能体协助、等待人工介入时，可用同一角色的不同动作。 |
| Stick Figures Collaboration | gianpaima | 多人讨论、协作、解决问题和汇报的场景。适合组会讨论、方案评审或交接，人物之间的关系一眼可见。 |
| Stick people | David Hurt | 单个人物的不同姿态。讲个人操作或角色经历时，在连续画面里沿用相近造型。 |
| Artem's icons | artem-anufrij-live-de | 勾叉、警告、信息、终点旗、文件、设备等线描图标。适合标出实验检查点、风险或收尾步骤。 |
| some-handdrawn-signs | kwirke | 手写的勾和叉。批改示例、两版对照或验收结果里，用一笔标出需要关注的差异。 |
| Webpage frames | dhaval_godwani | 网页加载、浏览、交互的窗口。讲产品体验时保持窗口位置一致，可以连续表现三个状态。 |

例如运行 `python scripts/excalidraw.py community --query "stick figures collaboration"`，将结果里的 HTTPS 下载地址 `url` 交给 `lib-preview`。看过编号图后，用同一来源和选定编号插入；下载后可按库标题复用。保留实际作者、许可和来源。
