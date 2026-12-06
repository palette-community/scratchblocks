English | **[中文](README.zh-CN.md)**

# scratchblocks

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/github/v/release/palette-community/scratchblocks?label=release)](https://github.com/palette-community/scratchblocks/releases)
[![npm](https://img.shields.io/npm/v/scratchblocks?color=cb3837&logo=npm)](https://www.npmjs.com/package/scratchblocks)

> Make pictures of Scratch blocks from text.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-assets/images/dark.png">
  <img alt="Screenshot" src="readme-assets/images/light.png">
</picture>

**[Try it out!](https://scratchblocks.github.io/)** · **[Extension demo (e2e.html)](e2e.html)**

---

**scratchblocks** is used to write Scratch scripts:

- in [Scratch Forum](https://scratch.mit.edu/discuss/topic/14772/) posts
- in [Scratch Wiki](https://en.scratch-wiki.info/wiki/Block_Plugin) articles
- in the [Code Club](https://www.codeclub.org.uk) project guides

It's MIT licensed, so you can use it in your projects.
(But do send me a link [on Twitter](https://twitter.com/blob8108)!)

For the full guide to the syntax, see [the wiki](https://en.scratch-wiki.info/wiki/Block_Plugin/Syntax).

## Features

- Parse Scratch block text and render it as SVG using `scratch3`, `scratch3-high-contrast`, `scratch3-outline` and `scratch2` styles, with optional inline blocks.
- Internationalization via `loadLanguages()`: all Scratch locales, with `['en', lang]` fallback for partially translated packs.
- Extension blocks driven by [scratch-sandbox](https://github.com/palette-community/scratch-sandbox) snapshots: `registerExtension()`, localized dropdown menus, icons, per-block colors and `unregisterExtension()`.
- Features absorbed from scratchblocks-plus: matrix display, block highlighting, cat hats (`catHats`), configurable `fontFamily`, hidden blocks, server-side rendering and TypeScript definitions. Renderer-only options follow the current branch; check the option notes below before relying on one.
- Classic IIFE script build, ESM build, and a zero-dependency Node.js SSR entry point.
- An interactive [demo](index.html) with hash-based sharing, language selection, style previews, SVG/PNG export, and an [extension e2e demo](e2e.html).

## Installation

There are a few ways of getting a copy of the scratchblocks JS file:

- Download it from the <https://github.com/palette-community/scratchblocks/releases> page
- If you have a fancy JS build system, you might like to include the `scratchblocks` package from NPM
- You could clone this repository and build it yourself using Node 16.14.0+ (`npm run build`)

```sh
npm install scratchblocks
```

For server-side rendering, the SSR entry point works with a built-in minimal DOM shim. Installing `jsdom` (recommended), or `@xmldom/xmldom` plus `canvas` / `@napi-rs/canvas`, gives more complete DOM and text-measurement behavior. All of these are optional peers.

## Usage

### MediaWiki

Use [the MediaWiki plugin](https://github.com/InternationalScratchWiki/mw-ScratchBlocks4).
(This is what the [Scratch Wiki](https://en.scratch-wiki.info/wiki/Block_Plugin) uses.)

### WordPress

I found [a WordPress plugin](https://github.com/tkc49/scratchblocks-for-wp).
It might work for you; I haven't tried it.

### Pandoc

Code Club use their own [lesson_format](https://github.com/CodeClub/lesson_format) tool to generate the PDF versions of their project guides.
It uses the [pandoc_scratchblocks](https://github.com/CodeClub/pandoc_scratchblocks) plugin they wrote to make pictures of Scratch scripts.

This would probably be a good way to write a Scratch book.

### HTML

You'll need to include a copy of the scratchblocks JS file on your webpage (see [Installation](#installation)). In this repository the classic build is `build/scratchblocks.min.js`; older releases called it `scratchblocks-min.js`.

```html
<script src="build/scratchblocks.min.js"></script>
```

The convention is to write scratchblocks inside `pre` tags with the class `blocks`:
```html
<pre class="blocks">
when flag clicked
move (10) steps
</pre>
```

You then need to call `scratchblocks.renderMatching` after the page has loaded.
Make sure this appears at the end of the page (just before the closing `</body>` tag):
```js
<script>
scratchblocks.renderMatching('pre.blocks', {
  style:     'scratch3',   // Optional, defaults to 'scratch2'.
  languages: ['en', 'de'], // Optional, defaults to ['en'].
  scale: 1,                // Optional, defaults to 1
});
</script>
```
The `renderMatching()` function takes a CSS-style selector for the elements that contain scratchblocks code: we use `pre.blocks` to target `pre` tags with the class `blocks`.

The `style` option controls how the blocks appear. This fork supports Scratch 2, Scratch 3, Scratch 3 high contrast, and Scratch 3 outline styles.

#### Inline blocks

You might also want to use blocks "inline", inside a paragraph:
```html
I'm rather fond of the <code class="b">stamp</code> block in Scratch.
```

To allow this, make a second call to `renderMatching` using the `inline` argument.
```js
<script>
scratchblocks.renderMatching("pre.blocks", ...)

scratchblocks.renderMatching("code.b", {
  inline: true,
  // Repeat `style` and `languages` options here.
});
</script>
```
This time we use `code.b` to target `code` blocks with the class `b`.

#### Translations

If you want to use languages other than English, you'll need to include a second JS file that contains translations.
The releases page includes two options; you can pick one:

* `translations.js` includes a limited set of languages, as seen on the Scratch Forums
* `translations-all.js` includes every language that Scratch supports.

The translations files are hundreds of kilobytes in size, so to keep your page bundle size down you might like to build your own file with just the languages you need.

For example, a translations file that just loads the German language (ISO code `de`) would look something like this:
```js
window.scratchblocks.loadLanguages({
    de: <contents of locales/de.json>
})
```

If you're using a JavaScript bundler you should be able to build your own translations file by calling `require()` with the path to the locale JSON file.
This requires your bundler to allow importing JSON files as JavaScript.
```js
window.scratchblocks.loadLanguages({
    de: require('scratchblocks/locales/de.json'),
})
```

### NPM

The `scratchblocks` package is published on NPM, and you can use it with browserify and other bundlers, if you're into that sort of thing.

Once you've got browserify set up to build a client-side bundle from your app
code, you can just add `scratchblocks` to your dependencies, and everything
should Just Work™.

```js
var scratchblocks = require('scratchblocks');
scratchblocks.renderMatching('pre.blocks');
```

### ESM support

Since version 3.6.0, scratchblocks can be properly loaded as an ESM module. The ESM version, instead of defining `window.scratchblocks`, default-exports the `scratchblocks` object. Similarly, the JavaScript translation files default-exports a function to load the translations.

```js
import scratchblocks from "./build/scratchblocks.min.es.js";
import loadTranslations from "./build/translations-all-es.js";
loadTranslations(scratchblocks);

// window.scratchblocks is NOT available!
```

When installing from NPM, import from `scratchblocks` and `scratchblocks/locales/all` instead.

### Extension blocks and i18n

Extension blocks come from a [scratch-sandbox](https://github.com/palette-community/scratch-sandbox) block-info snapshot, not from a hand-written scratchblocks-plus manifest:

```js
// In the browser, after loading build/scratchblocks.min.js:
const result = await scratchSandbox.loadExtension(source, { url })
if (result.ok) {
  scratchblocks.registerExtension(result.descriptor) // { extensionId, blocks, menus, ... }
  // render again so existing SVGs pick up the new blocks
}
```

`registerExtension(snapshot)` accepts an alphanumeric `extensionId` and an array of `blocks`, plus optional `menus`. It registers each opcode as a native command, adds the extension category, registers its icons/colors, and installs menu translations into every loaded language. `block.textI18n` and menu `textI18n` labels become aliases, so `languages: ['en', 'zh_cn']` renders localized dropdowns and blocks. `registerExtensions(snapshots)` registers a batch, and `unregisterExtension(extensionId)` removes the blocks, icons and menus again.

The browser helper in `browser-sandbox.js` wraps `parseExtension()` and calls `scratchblocks.registerExtension()` automatically; see [e2e.html](e2e.html) for a full multi-language example. External formats such as TurboWarp extension manifests must be converted to this snapshot shape before registration.

### Render options from scratchblocks-plus

`renderMatching()` / `newView()` / `render()` accept the classic options (`style`, `languages`, `scale`, `inline`) plus options absorbed from scratchblocks-plus:

- `catHats: true` renders Scratch 3 hat and custom-block definition hats as cat hats (no effect in `scratch2` style).
- `fontFamily: '"Noto Sans SC", sans-serif'` overrides the font used for block labels, inputs and comments; load the font before rendering.
- Matrix display uses the `({01010,10101} v)` input syntax.
- Block lookup and highlighting use 1-based paths such as `"1.2.1"` (script.block.child): `scratchblocks.getBlockByPath(doc, path)`, `getElementByPath(view, path)`, `getElementById(view, id)`, `highlightBlock(view, path, { blink: true })` and `clearHighlight(view, path)`.
- Hidden blocks are set with `block.hidden = true` (or the lookup API above). They keep their layout space while being invisible and are an application-only property, not part of scratchblocks text.

These renderer options land together with the renderer port on this branch; check the API available in the build you use.

### Server-side rendering (SSR)

```js
import { renderToSVGString } from "scratchblocks/node-ssr"

const svg = renderToSVGString("move (10) steps", {
  style: "scratch3",
  languages: ["en"],
  scale: 1,
})
```

The `scratchblocks/node-ssr` entry point also exports `parse`, `render`, `renderMatching`, `read`, `replace`, `newView`, `stringify`, `loadLanguages`, `allLanguages`, the model classes and the extension registration functions. The returned SVG carries a `scratchblocks-style-<style>` class. No DOM package is required for basic use; install `jsdom` (or `@xmldom/xmldom` plus a canvas implementation) for full DOM behavior.

Parsing and document analysis need no DOM at all:

```js
import { parse } from "scratchblocks/syntax"

const doc = parse("move (10) steps")
console.log(doc.scripts[0].blocks[0].info.id) // "MOTION_MOVESTEPS"
```

### TypeScript

Type definitions ship with the package. The browser entry default-exports the initialized API, and model types are available as type-only exports:

```ts
import scratchblocks, { type Block, type Document } from "scratchblocks"

const doc: Document = scratchblocks.parse("move (10) steps")
const block: Block = doc.scripts[0].blocks[0]
console.log(block.info.id)
```

Types are also provided for the `scratchblocks/node-ssr`, `scratchblocks/syntax` and `scratchblocks/locales/all` subpaths.

### Languages

To update the translations:
```sh
npm upgrade scratch-l10n
npm run locales
```

#### Adding a language

Each language **requires** some [additional words](https://github.com/palette-community/scratchblocks/blob/master/locales-src/extra_aliases.js) which aren't in Scratch itself (mainly the words used for the flag and arrow images).
I'd be happy to accept pull requests for those! You'll need to rebuild the translations with `npm run locales` after editing the aliases.

## Development

This should set you up and start a http-server for development:

```
npm install
npm start
```

Then open <http://localhost:8000/> :-)

For more details, see [`CONTRIBUTING.md`](https://github.com/palette-community/scratchblocks/blob/master/.github/CONTRIBUTING.md).

## Credits

Many, many thanks to the [contributors](https://github.com/palette-community/scratchblocks/graphs/contributors)!

* Authored by [tjvr](https://github.com/tjvr)
* Maintained by tjvr and [apple502j](https://github.com/apple502j)
* Icons derived from [Scratch Blocks](https://github.com/scratchfoundation/scratch-blocks) (Apache License 2.0)
* Scratch 2 SVG proof-of-concept, shapes & filters by [as-com](https://github.com/as-com)
* Anna helped with a formula, and pointed out that I can't read graphs
* JSO designed the syntax and wrote the original [Block Plugin](https://en.scratch-wiki.info/wiki/Block_Plugin_\(1.4\))
* Help with translation code from [joooni](https://scratch.mit.edu/users/joooni/)
* Block translations from the [scratch-l10n repository](https://github.com/scratchfoundation/scratch-l10n/)
* Ported to node by [arve0](https://github.com/arve0)

## Contributing

See the [organization README standard](https://github.com/palette-community/spec/blob/main/docs/readme-standard.md) and follow the Conventional Commits + Git Flow workflow. For project-specific guidance, see [`CONTRIBUTING.md`](.github/CONTRIBUTING.md).

## License

[MIT](LICENSE) © palette-community and the scratchblocks contributors.
