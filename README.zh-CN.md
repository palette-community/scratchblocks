**[English](README.md)** | 中文

# scratchblocks

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/github/v/release/palette-community/scratchblocks?label=release)](https://github.com/palette-community/scratchblocks/releases)
[![npm](https://img.shields.io/npm/v/scratchblocks?color=cb3837&logo=npm)](https://www.npmjs.com/package/scratchblocks)

> 用文本生成 Scratch 积木图片。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-assets/images/dark.png">
  <img alt="截图" src="readme-assets/images/light.png">
</picture>

**[在线试用！](https://scratchblocks.github.io/)** · **[扩展演示（e2e.html）](e2e.html)**

---

**scratchblocks** 用于在以下场景书写 Scratch 脚本：

- [Scratch 论坛](https://scratch.mit.edu/discuss/topic/14772/)帖子
- [Scratch Wiki](https://en.scratch-wiki.info/wiki/Block_Plugin)条目
- [Code Club](https://www.codeclub.org.uk) 项目指南

它采用 MIT 许可证，你可以在自己的项目里使用。
（不过记得[在 Twitter 上](https://twitter.com/blob8108)给我发个链接！）

完整的语法指南见 [Wiki](https://en.scratch-wiki.info/wiki/Block_Plugin/Syntax)。

## 特性

- 解析 Scratch 积木文本并渲染为 SVG，支持 `scratch3`、`scratch3-high-contrast`、`scratch3-outline`、`scratch2` 样式，也支持行内积木。
- 通过 `loadLanguages()` 支持国际化：包含全部 Scratch 语言包，并使用 `['en', lang]` 回退链处理未完全翻译的条目。
- 由 [scratch-sandbox](https://github.com/palette-community/scratch-sandbox) 快照驱动的扩展积木：`registerExtension()`、本地化下拉菜单、图标、单积木配色以及 `unregisterExtension()`。
- 从 scratchblocks-plus 吸收的特性：矩阵显示、积木高亮、猫脸帽子（`catHats`）、可配置 `fontFamily`、隐藏积木、服务端渲染（SSR）和 TypeScript 类型定义。渲染器相关选项随本分支的移植进度提供，使用前请查看下方选项说明。
- 经典 IIFE 脚本构建、ESM 构建，以及零依赖的 Node.js SSR 入口。
- 交互式 [演示页](index.html)：hash 分享、语言选择、样式预览、SVG/PNG 导出，以及[扩展 e2e 演示](e2e.html)。

## 安装

有几种方式可以获取 scratchblocks 的 JS 文件：

- 从 <https://github.com/palette-community/scratchblocks/releases> 页面下载
- 如果你使用 JS 构建系统，可以从 NPM 安装 `scratchblocks` 包
- 也可以克隆本仓库，用 Node 16.14.0+ 自行构建（`npm run build`）

```sh
npm install scratchblocks
```

服务端渲染入口内置了最小 DOM shim，无需安装 DOM 依赖即可工作。安装 `jsdom`（推荐），或者 `@xmldom/xmldom` 搭配 `canvas` / `@napi-rs/canvas`，可以获得更完整的 DOM 与文本测量行为。这些都是可选 peer 依赖。

## 用法

### MediaWiki

使用 [MediaWiki 插件](https://github.com/InternationalScratchWiki/mw-ScratchBlocks4)。
（[Scratch Wiki](https://en.scratch-wiki.info/wiki/Block_Plugin) 用的就是这个。）

### WordPress

我找到了[一个 WordPress 插件](https://github.com/tkc49/scratchblocks-for-wp)。
也许适合你；我自己没有试过。

### Pandoc

Code Club 使用他们自己的 [lesson_format](https://github.com/CodeClub/lesson_format) 工具生成项目指南的 PDF 版本。
其中使用了他们编写的 [pandoc_scratchblocks](https://github.com/CodeClub/pandoc_scratchblocks) 插件来生成积木图片。

这大概是写 Scratch 图书的好方式。

### HTML

你需要在网页中引入 scratchblocks 的 JS 文件（见[安装](#安装)）。本仓库中的经典构建产物是 `build/scratchblocks.min.js`；旧版本里它叫 `scratchblocks-min.js`。

```html
<script src="build/scratchblocks.min.js"></script>
```

惯例是把 scratchblocks 代码写在带有 `blocks` 类的 `pre` 标签里：
```html
<pre class="blocks">
when flag clicked
move (10) steps
</pre>
```

然后需要在页面加载后调用 `scratchblocks.renderMatching`。
请确保这段代码出现在页面末尾（紧挨 `</body>` 标签之前）：
```js
<script>
scratchblocks.renderMatching('pre.blocks', {
  style:     'scratch3',   // 可选，默认为 'scratch2'。
  languages: ['en', 'de'], // 可选，默认为 ['en']。
  scale: 1,                // 可选，默认为 1
});
</script>
```
`renderMatching()` 接受一个 CSS 风格的选择器，用于定位包含 scratchblocks 代码的元素：这里用 `pre.blocks` 匹配带 `blocks` 类的 `pre` 标签。

`style` 选项控制积木外观。本分支支持 Scratch 2、Scratch 3、Scratch 3 高对比度和 Scratch 3 轮廓四种样式。

#### 行内积木

你也可能想在段落中“行内”使用积木：
```html
I'm rather fond of the <code class="b">stamp</code> block in Scratch.
```

为此，可以再调用一次 `renderMatching`，并传入 `inline` 参数。
```js
<script>
scratchblocks.renderMatching("pre.blocks", ...)

scratchblocks.renderMatching("code.b", {
  inline: true,
  // 在这里重复 `style` 和 `languages` 选项。
});
</script>
```
这次我们用 `code.b` 匹配带 `b` 类的 `code` 标签。

#### 翻译

如果你想使用英语以外的语言，需要额外引入一个包含翻译的 JS 文件。
发布页面提供两个版本，任选其一：

* `translations.js` 只包含 Scratch 论坛使用的有限语言集
* `translations-all.js` 包含 Scratch 支持的全部语言。

翻译文件有几百 KB，为了减小页面体积，你也可以只包含自己需要的语言，自行构建文件。

例如，只包含德语（ISO 代码 `de`）的翻译文件大致如下：
```js
window.scratchblocks.loadLanguages({
    de: <contents of locales/de.json>
})
```

如果你使用 JS 打包器，应该可以通过 `require()` 引入 locale JSON 文件来构建自己的翻译文件。
这需要你的打包器允许把 JSON 文件当作 JavaScript 导入。
```js
window.scratchblocks.loadLanguages({
    de: require('scratchblocks/locales/de.json'),
})
```

### NPM

`scratchblocks` 包已发布到 NPM，可以配合 browserify 和其他打包器使用。

一旦配置好 browserify 从应用代码构建客户端 bundle，只需把 `scratchblocks` 加入依赖，一切应该就能正常运行™。

```js
var scratchblocks = require('scratchblocks');
scratchblocks.renderMatching('pre.blocks');
```

### ESM 支持

从 3.6.0 版本起，scratchblocks 可以作为 ESM 模块正确加载。ESM 版本不会定义 `window.scratchblocks`，而是默认导出 `scratchblocks` 对象；类似地，JS 翻译文件默认导出一个加载翻译的函数。

```js
import scratchblocks from "./build/scratchblocks.min.es.js";
import loadTranslations from "./build/translations-all-es.js";
loadTranslations(scratchblocks);

// window.scratchblocks 不可用！
```

从 NPM 安装时，请改为从 `scratchblocks` 和 `scratchblocks/locales/all` 导入。

### 扩展积木与 i18n

扩展积木来自 [scratch-sandbox](https://github.com/palette-community/scratch-sandbox) 的积木信息快照，而不是 scratchblocks-plus 那种手写的 manifest：

```js
// 在浏览器中，先加载 build/scratchblocks.min.js：
const result = await scratchSandbox.loadExtension(source, { url })
if (result.ok) {
  scratchblocks.registerExtension(result.descriptor) // { extensionId, blocks, menus, ... }
  // 重新渲染，让已有 SVG 使用新积木
}
```

`registerExtension(snapshot)` 接受字母数字组成的 `extensionId`、`blocks` 数组以及可选的 `menus`。它把每个 opcode 注册为原生命令，加入扩展分类，注册图标与配色，并把菜单翻译安装到所有已加载语言中。`block.textI18n` 与菜单的 `textI18n` 文本会成为别名，因此 `languages: ['en', 'zh_cn']` 能渲染本地化的下拉菜单和积木。`registerExtensions(snapshots)` 批量注册，`unregisterExtension(extensionId)` 会移除积木、图标和菜单。

`browser-sandbox.js` 中的浏览器辅助函数封装了 `parseExtension()`，并会自动调用 `scratchblocks.registerExtension()`；完整的多种语言示例见 [e2e.html](e2e.html)。TurboWarp 扩展 manifest 等外部格式必须先转换为该快照格式，才能注册。

### 来自 scratchblocks-plus 的渲染选项

`renderMatching()` / `newView()` / `render()` 接受经典选项（`style`、`languages`、`scale`、`inline`），以及从 scratchblocks-plus 吸收的选项：

- `catHats: true` 将 Scratch 3 的帽子积木和自定义积木定义帽子渲染为猫脸帽子（对 `scratch2` 样式无效）。
- `fontFamily: '"Noto Sans SC", sans-serif'` 覆盖积木标签、输入值和注释使用的字体；请在渲染前加载字体。
- 矩阵显示使用 `({01010,10101} v)` 输入语法。
- 积木查找与高亮使用从 1 开始计数的路径，如 `"1.2.1"`（脚本.积木.子积木）：`scratchblocks.getBlockByPath(doc, path)`、`getElementByPath(view, path)`、`getElementById(view, id)`、`highlightBlock(view, path, { blink: true })` 和 `clearHighlight(view, path)`。
- 隐藏积木通过 `block.hidden = true`（或上述查找 API）设置。它保留原有布局空间但不可见，只是应用层属性，不属于 scratchblocks 文本。

这些渲染器选项随本分支的渲染器移植一起提供；使用前请检查所用构建实际暴露的 API。

### 服务端渲染（SSR）

```js
import { renderToSVGString } from "scratchblocks/node-ssr"

const svg = renderToSVGString("move (10) steps", {
  style: "scratch3",
  languages: ["en"],
  scale: 1,
})
```

`scratchblocks/node-ssr` 入口还导出 `parse`、`render`、`renderMatching`、`read`、`replace`、`newView`、`stringify`、`loadLanguages`、`allLanguages`、模型类以及扩展注册函数。返回的 SVG 带有 `scratchblocks-style-<style>` 类。基础用法无需 DOM 依赖；如需完整 DOM 行为，请安装 `jsdom`（或 `@xmldom/xmldom` 加 canvas 实现）。

解析和文档分析完全不需要 DOM：

```js
import { parse } from "scratchblocks/syntax"

const doc = parse("move (10) steps")
console.log(doc.scripts[0].blocks[0].info.id) // "MOTION_MOVESTEPS"
```

### TypeScript

类型定义随包一起提供。浏览器入口默认导出初始化后的 API，模型类型以仅类型导出的形式提供：

```ts
import scratchblocks, { type Block, type Document } from "scratchblocks"

const doc: Document = scratchblocks.parse("move (10) steps")
const block: Block = doc.scripts[0].blocks[0]
console.log(block.info.id)
```

`scratchblocks/node-ssr`、`scratchblocks/syntax` 和 `scratchblocks/locales/all` 子路径同样提供类型。

### 语言

更新翻译：
```sh
npm upgrade scratch-l10n
npm run locales
```

#### 添加语言

每种语言都**需要**一些 [额外词汇](https://github.com/palette-community/scratchblocks/blob/master/locales-src/extra_aliases.js)，这些词在 Scratch 本身中不存在（主要是旗子和箭头图片使用的词）。
欢迎为此提交 pull request！编辑完成后需要用 `npm run locales` 重新构建翻译文件。

## 开发

下面的步骤会完成环境配置并启动一个 HTTP 服务器：

```
npm install
npm start
```

然后打开 <http://localhost:8000/> :-)

更多细节见 [`CONTRIBUTING.md`](https://github.com/palette-community/scratchblocks/blob/master/.github/CONTRIBUTING.md)。

## 致谢

非常感谢所有[贡献者](https://github.com/palette-community/scratchblocks/graphs/contributors)！

* 作者：[tjvr](https://github.com/tjvr)
* 由 tjvr 和 [apple502j](https://github.com/apple502j) 维护
* 图标源自 [Scratch Blocks](https://github.com/scratchfoundation/scratch-blocks)（Apache License 2.0）
* Scratch 2 SVG 概念验证、形状与滤镜由 [as-com](https://github.com/as-com) 提供
* Anna 帮忙推导了一个公式，并指出我读不懂图表
* JSO 设计了语法并编写了最初的 [Block Plugin](https://en.scratch-wiki.info/wiki/Block_Plugin_\(1.4\))
* 翻译代码方面得到了 [joooni](https://scratch.mit.edu/users/joooni/) 的帮助
* 积木翻译来自 [scratch-l10n 仓库](https://github.com/scratchfoundation/scratch-l10n/)
* 由 [arve0](https://github.com/arve0) 移植到 Node

## 贡献

请参阅[组织 README 规范](https://github.com/palette-community/spec/blob/main/docs/readme-standard.md)，并遵循约定式提交（Conventional Commits）与 Git Flow 工作流。项目相关指南见 [`CONTRIBUTING.md`](.github/CONTRIBUTING.md)。

## 许可证

[MIT](LICENSE) © palette-community 及 scratchblocks 贡献者。
