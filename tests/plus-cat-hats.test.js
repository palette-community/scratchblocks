// Adapted from scratchblocks-plus/tests/cat-hats.test.js
// Uses this repo's fake DOM helper instead of @napi-rs/canvas + @xmldom/xmldom.
import init from "../index.js"
import { collectAttr, makeFakeWindow, walkTree } from "./fake-dom.js"

const styles = ["scratch3", "scratch3-high-contrast", "scratch3-outline"]

const source = `when flag clicked
move (10) steps

define test
move (10) steps`

const explicitCatSource = `when flag clicked :: cat
move (10) steps

define test :: cat
move (10) steps`

// The fake DOM's XMLSerializer returns an empty string, so compare the tree's
// tag/attribute signature instead of serialized markup.
function signature(root) {
  const parts = []
  walkTree(root, el => {
    if (el.tagName) {
      parts.push(`${el.tagName}:${JSON.stringify(el.attributes || {})}`)
    }
  })
  return parts
}

function renderSource(scratchblocks, sourceCode, options) {
  const document = scratchblocks.parse(sourceCode)
  return scratchblocks.render(document, options)
}

test.each(styles)("renders hat and define blocks as cat hats in %s", style => {
  const scratchblocks = init(makeFakeWindow())

  const withOption = renderSource(scratchblocks, source, {
    style,
    catHats: true,
  })
  const withOverrides = renderSource(scratchblocks, explicitCatSource, {
    style,
  })

  expect(signature(withOption)).toEqual(signature(withOverrides))
})

test("catHats overrides an explicit hat shape", () => {
  const scratchblocks = init(makeFakeWindow())

  const withOption = renderSource(scratchblocks, "say [hello] :: hat", {
    style: "scratch3",
    catHats: true,
  })
  const cat = renderSource(scratchblocks, "say [hello] :: cat", {
    style: "scratch3",
  })

  expect(signature(withOption)).toEqual(signature(cat))
})

test("leaves existing cat hats unchanged", () => {
  const scratchblocks = init(makeFakeWindow())

  const withoutOption = renderSource(scratchblocks, explicitCatSource, {
    style: "scratch3",
  })
  const withOption = renderSource(scratchblocks, explicitCatSource, {
    style: "scratch3",
    catHats: true,
  })

  expect(signature(withOption)).toEqual(signature(withoutOption))
})

test("defaults to regular hats and leaves Scratch 2 unchanged", () => {
  const scratchblocks = init(makeFakeWindow())

  const defaultScratch3 = renderSource(scratchblocks, source, {
    style: "scratch3",
  })
  const disabledScratch3 = renderSource(scratchblocks, source, {
    style: "scratch3",
    catHats: false,
  })
  const defaultScratch2 = renderSource(scratchblocks, source, {
    style: "scratch2",
  })
  const catScratch2 = renderSource(scratchblocks, source, {
    style: "scratch2",
    catHats: true,
  })

  expect(signature(disabledScratch3)).toEqual(signature(defaultScratch3))
  expect(signature(catScratch2)).toEqual(signature(defaultScratch2))
})

test("does not mutate a document while rendering cat hats", () => {
  const scratchblocks = init(makeFakeWindow())
  const document = scratchblocks.parse(source)
  const originalText = document.stringify()
  const originalShapes = document.scripts.map(script =>
    script.blocks.map(block => block.info.shape),
  )
  const regularBefore = scratchblocks.render(document, { style: "scratch3" })

  scratchblocks.render(document, { style: "scratch3", catHats: true })
  const regularAfter = scratchblocks.render(document, { style: "scratch3" })

  expect(document.stringify()).toBe(originalText)
  expect(
    document.scripts.map(script =>
      script.blocks.map(block => block.info.shape),
    ),
  ).toEqual(originalShapes)
  expect(signature(regularAfter)).toEqual(signature(regularBefore))
})

test("passes catHats through renderMatching", () => {
  const window = makeFakeWindow()
  const scratchblocks = init(window)
  let renderedSVG
  window.document.querySelectorAll = () => [{}]

  scratchblocks.renderMatching("pre.blocks", {
    style: "scratch3",
    catHats: true,
    read: () => source,
    replace: (_el, svg) => {
      renderedSVG = svg
    },
  })

  expect(collectAttr(renderedSVG, "fill")).toContain("#FFD5E6")
})

// Kept as a documented placeholder: ssr-types confirmed the SSR entry point
// will not implement catHats, so this case is intentionally not executed.
test.skip("renders cat hats through the server-side entry point", async () => {
  const { renderToSVGString } = await import("../node-ssr.js")
  const svg = renderToSVGString(source, { style: "scratch3", catHats: true })
  expect(svg).toContain('fill="#FFD5E6"')
})
