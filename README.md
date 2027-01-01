# TableGrab · 表抓

> 把网页上的表格一键抓下来：**CSV / TSV / Markdown / JSON**，自动展开合并单元格、保留表头，直接粘进 Excel、飞书表格或 Notion。

[![Release](https://img.shields.io/github/v/release/6537xqy/tablegrab?color=6d4ad8&label=release)](https://github.com/6537xqy/tablegrab/releases)
[![Stars](https://img.shields.io/github/stars/6537xqy/tablegrab?style=social)](https://github.com/6537xqy/tablegrab/stargazers)
[![License](https://img.shields.io/github/license/6537xqy/tablegrab?color=6d4ad8)](LICENSE)
[![Manifest](https://img.shields.io/badge/Manifest-V3-6d4ad8)](manifest.json)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)

---

## 为什么做这个

网页表格是数据最常见的载体：财报、报价单、课程表、排行、统计年鉴、论文里的三线表…… 但只要你想把它搬进 Excel，就一定会遇到：

- 选中复制 → 粘贴到 Excel，**合并单元格全乱**、换行拆行、数字变文本；
- 右键「检查元素」慢慢抠 HTML —— 会写代码的人才会；
- 现有抓取类插件：要么**要登录**，要么**有免费额度**，要么导出的 CSV 不带 BOM（中文乱码）。

TableGrab 的做法很朴素：**把表格读成规整的二维数组，再原样导出**。

- 合并单元格（`rowspan` / `colspan`）自动展开成矩形，空格补齐
- 自动跳过单行/单列的排版表格
- CSV 带 BOM，Excel 双击打开中文不乱码
- 数据全部在本地处理，**不联网**

## 功能

- 🔎 自动发现页面里所有 `<table>`，按内容量排序，点一下切换
- 🧱 **合并单元格展开**（`rowspan` × `colspan` 都支持）
- 📊 表格预览（前 6 行 × 前 8 列），一眼确认抓对了没
- 📋 四种复制格式：**CSV**、**TSV**（直接粘 Excel）、**Markdown**（写文档用）、**JSON**（写代码用）
- 💾 下载 `.csv` 文件（UTF-8 BOM，Excel 可直接打开）
- 🪶 零依赖、无构建、无网络请求

## 安装

1. 下载 [Releases](https://github.com/6537xqy/tablegrab/releases) 里的 `Source code (zip)` 并解压；
2. 打开 `chrome://extensions` → 右上角「开发者模式」；
3. 点「加载已解压的扩展程序」，选中解压后的文件夹；
4. 把 TableGrab 固定到工具栏。

## 使用

1. 打开带表格的网页（维基百科、统计局、行情页、文档站、论文页……）；
2. 点 TableGrab 图标，弹窗会列出这一页的表格；
3. 选一张表 → 预览 → 点「复制 CSV」/「复制 TSV」/「下载 .csv」；
4. 去 Excel / 飞书 / Notion 里 `Ctrl+V`。

> 小技巧：粘 Excel 用 **TSV** 最稳；写文档用 **Markdown**；给程序用 **JSON**（第一行当键）。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `activeTab` | 只在你点击图标时读取当前这一个标签页 |
| `scripting` | 按需注入扫描脚本（不常驻、不后台扫描） |
| `clipboardWrite` | 把导出的内容写进剪贴板 |

**没有** `host_permissions`、**没有** `storage`、**没有**后台 service worker。

## 隐私

- 不联网、不上传、不登录、不统计
- 表格内容只在你的浏览器里转换
- 只读你点开图标那一刻的当前页面

## 开发

```bash
npm test        # node --test，10 组单元测试（需要 jsdom）
```

目录：

```
tablegrab/
├─ manifest.json
├─ icons/
├─ src/
│  ├─ core/tables.js      # 表格展开 + 四种导出格式（纯函数）
│  ├─ content.js          # 扫描页面，返回表格数据
│  └─ popup.html / .css / .js
└─ tests/
```

## 已知限制

- 只抓真正的 `<table>`；用 `div` + CSS Grid 画的「假表格」暂时抓不到
- 懒加载 / 无限滚动的表格，需要先把页面滑到底再点图标
- 单张表最多取前 2000 行（避免弹窗消息过大）
- 表头按「第一行」处理（Markdown / JSON）

## License

[MIT](LICENSE)
