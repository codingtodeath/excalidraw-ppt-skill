# 原生绘图请求

每条命令在本地工作目录读写标准 Excalidraw JSON。下面的文件名可换成作品所在的路径，脚本路径相对于 skill 目录。先完成 SKILL.md 中的初次准备。

## 创建和查看

将下面的 JSON 保存为 `create.json`，运行 `python scripts/excalidraw.py create reading.excalidraw create.json`，然后打开返回的 PNG。

```json
{
  "operations": [
    {"op":"add","elements":[
      {"id":"title","type":"text","x":20,"y":20,"text":"一本书的旅行","fontSize":38},
      {"id":"desk","type":"ellipse","x":35,"y":150,"width":115,"height":70,"label":{"text":"借阅台"}},
      {"id":"shelf","type":"rectangle","x":375,"y":150,"width":130,"height":70,"roundness":{"type":3},"label":{"text":"书架"}},
      {"id":"route","type":"arrow","x":158,"y":185,"points":[[0,0],[100,-38],[205,0]],"roundness":{"type":2},"start":{"id":"desk"},"end":{"id":"shelf"}}
    ]},
    {"op":"library","source":"Stick Figures","index":0,"key":"reader","x":210,"y":245,"width":84}
  ]
}
```

`add.elements` 使用官方 Excalidraw element skeleton。用同一批 add 创建需要彼此绑定的节点和箭头；箭头的 points 相对于箭头的 x、y。导入 library 时可用库标题或文件路径。宽度等比缩放，实例 key 可以移动整组，组内每个元素仍有独立 ID。

## 局部修改

运行 `python scripts/excalidraw.py inspect reading.excalidraw`，复制 revision，再保存为 `edits.json`：

```json
{
  "base_revision":"替换为刚读到的 revision",
  "operations":[
    {"op":"update","target":"title","set":{"text":"一本书如何回到书架？","fontSize":42}},
    {"op":"move","target":"reader","dx":30,"dy":-12}
  ]
}
```

运行 `python scripts/excalidraw.py patch reading.excalidraw edits.json`。再次看图；后续补丁均取新的 revision。更新容器内文字时，从 inspect 中找到 `containerId` 对应该容器的文字 ID。update 支持文字、字号、字体、角度、线条和填充等样式，移动用 move。删除单个元素或整组素材可用 `{"op":"delete","target":"reader"}`。删除带标签的形状会一并移除绑定标签，原本连接它的箭头解除绑定。

写入按作品加锁并核对文件内容，返回的 previous 是上一次源文件快照。需要找回某版时先将该快照复制到一个新文件名，render 并核对。修改已有人工作品时优先保存原生文件中的 ID、分组、附件和手调折点。复杂肘形线、旋转绑定或未提供快捷操作的属性，可以在一份独立副本上精确编辑原生 JSON，然后 render 核对。
