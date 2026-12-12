// Adapted from scratchblocks-plus/tests/fonts.test.js
// Uses this repo's fake DOM helper instead of @napi-rs/canvas + @xmldom/xmldom.
import init from "../index.js"
import { LabelView as Scratch3LabelView } from "../scratch3/blocks.js"
import { makeFakeWindow, walkTree } from "./fake-dom.js"

const source = "say [hello] // note"
const fontFamily = '"Custom Font", monospace'

function textElements(root) {
  const out = []
  walkTree(root, el => {
    if (el.tagName === "text") {
      out.push(el)
    }
  })
  return out
}

function renderSource(sourceCode, options) {
  const scratchblocks = init(makeFakeWindow())
  const document = scratchblocks.parse(sourceCode)
  return scratchblocks.render(document, options)
}

test.each([
  "scratch2",
  "scratch3",
  "scratch3-high-contrast",
  "scratch3-outline",
])("applies a custom font family to all text in %s", style => {
  const svg = renderSource(source, { style, fontFamily })
  const texts = textElements(svg)

  expect(texts.length).toBeGreaterThanOrEqual(3)
  expect(
    texts.some(text => /literal/.test(text.getAttribute("class") || "")),
  ).toBe(true)
  expect(
    texts.some(text => /comment-label/.test(text.getAttribute("class") || "")),
  ).toBe(true)
  expect(
    texts.every(
      text => text.getAttribute("style") === `font-family: ${fontFamily}`,
    ),
  ).toBe(true)
})

test.each([undefined, "", "   "])(
  "keeps the default font when fontFamily is %p",
  customFont => {
    const svg = renderSource(source, {
      style: "scratch3",
      fontFamily: customFont,
    })

    expect(textElements(svg).every(text => !text.getAttribute("style"))).toBe(
      true,
    )
  },
)

test("separates text measurement caches by font", () => {
  const scratchblocks = init(makeFakeWindow())
  const document = scratchblocks.parse("say [hello]")
  Scratch3LabelView.metricsCache = {}

  scratchblocks
    .newView(document, { style: "scratch3", fontFamily: "serif" })
    .render()
  scratchblocks
    .newView(document, { style: "scratch3", fontFamily: "monospace" })
    .render()

  const cache = Scratch3LabelView.metricsCache["sb3-"]
  expect(cache).toHaveProperty("500 12pt serif")
  expect(cache).toHaveProperty("500 12pt monospace")
})

test("passes fontFamily through renderMatching", () => {
  const window = makeFakeWindow()
  const scratchblocks = init(window)
  let renderedSVG
  window.document.querySelectorAll = () => [{}]

  scratchblocks.renderMatching("pre.blocks", {
    style: "scratch3",
    fontFamily,
    read: () => source,
    replace: (_el, svg) => {
      renderedSVG = svg
    },
  })

  expect(
    textElements(renderedSVG).every(
      text => text.getAttribute("style") === `font-family: ${fontFamily}`,
    ),
  ).toBe(true)
})

// Kept as a documented placeholder: ssr-types confirmed the SSR entry point
// will not implement fontFamily, so this case is intentionally not executed.
test.skip("includes the custom font in server-rendered SVG", async () => {
  const { renderToSVGString } = await import("../node-ssr.js")
  const svg = renderToSVGString(source, { style: "scratch3", fontFamily })
  expect(svg).toContain("font-family: &quot;Custom Font&quot;, monospace")
})
