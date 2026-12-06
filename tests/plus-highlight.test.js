// Adapted from the highlight/getElementById related cases in
// scratchblocks-plus/tests/syntax.test.js (block paths, getBlockByPath,
// input parsing and {} stack inputs) plus the queryable-element case in
// hidden-blocks.test.js. The extension-api.test.js highlight case depends on
// plus's manifest-based registerExtension and is intentionally not ported.
import { parse } from "../syntax/index.js"
import init from "../index.js"
import { makeFakeWindow } from "./fake-dom.js"

function getScript(doc) {
  expect(doc.scripts.length).toBe(1)
  return doc.scripts[0]
}

function parseScript(code, options) {
  return getScript(parse(code, options))
}

function parseBlock(code, options) {
  const script = parseScript(code, options)
  expect(script.blocks.length).toBe(1)
  return script.blocks[0]
}

describe("block paths", () => {
  test("simple block gets path", () => {
    const doc = parse("say [hello]")
    expect(doc.blockMap.size).toBeGreaterThan(0)
    const block = doc.blockMap.get("1.1")
    expect(block).toBeDefined()
    expect(block.blockPath).toBe("1.1")
  })

  test("nested reporter blocks get paths", () => {
    const doc = parse("say (answer)")
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1")).toBeDefined()
  })

  test("deeply nested blocks get correct paths", () => {
    const doc = parse("ask (join [hello] (answer))")
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1.1")).toBeDefined()
  })

  test("c-block children get correct paths", () => {
    const doc = parse(`repeat (10)
  move (10) steps
end`)
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1.1")).toBeDefined()
  })

  test("if-else children get correct paths", () => {
    const doc = parse(`if <> then
  say [hello]
else
  say [world]
end`)
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.2.1")).toBeDefined()
  })

  test("multiple scripts get separate path prefixes", () => {
    const doc = parse(`say [hello]

say [world]`)
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("2.1")).toBeDefined()
  })
})

describe("getBlockByPath", () => {
  test("returns block for valid path", () => {
    const doc = parse("say [hello]")
    const block = doc.getBlockByPath("1.1")
    expect(block).toBeDefined()
    expect(block.blockPath).toBe("1.1")
  })

  test("returns null for invalid path", () => {
    const doc = parse("say [hello]")
    expect(doc.getBlockByPath("99.99")).toBeNull()
  })

  test("returns nested block for nested path", () => {
    const doc = parse("say (answer)")
    expect(doc.getBlockByPath("1.1.1").info.category).toBe("sensing")
  })
})

describe("input parsing for highlight tests", () => {
  test("block with string and number inputs", () => {
    const b = parseBlock("say [hello] for (2) secs")
    const labels = b.children.filter(c => c.isLabel)
    const inputs = b.children.filter(c => c.isInput)
    expect(labels.length).toBeGreaterThan(0)
    expect(inputs.length).toBe(2)
  })

  test("block with dropdown input", () => {
    const b = parseBlock("set [x v] to (10)")
    const inputs = b.children.filter(c => c.isInput)
    expect(inputs.some(i => i.shape === "dropdown")).toBe(true)
    expect(inputs.some(i => i.shape === "number")).toBe(true)
  })

  test("block with nested reporter", () => {
    const doc = parse("say (join [a] [b])")
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1").info.selector).toBe("concatenate:with:")
  })
})

describe("stack input {} handling", () => {
  test("inline {} creates nested block", () => {
    const doc = parse("test {test}")
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1")).toBeDefined()
  })

  test("multiline {} creates nested blocks", () => {
    const doc = parse(`run {
  move (10) steps
} :: control`)
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1.1")).toBeDefined()
  })

  test("multiple {} inputs create separate paths", () => {
    const doc = parse(`test {
    test
} test {
    test
} test {
    test
}`)
    expect(doc.blockMap.get("1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.1.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.2.1")).toBeDefined()
    expect(doc.blockMap.get("1.1.3.1")).toBeDefined()
  })
})

describe("highlight and element lookup", () => {
  test("highlightBlock and element lookup use the same rendered element", () => {
    const scratchblocks = init(makeFakeWindow())
    const document = scratchblocks.parse("say [hello]")
    document.getBlockByPath("1.1").id = "target"

    const view = scratchblocks.newView(document, { style: "scratch3" })
    view.render()

    const element = view.getElementByPath("1.1")
    expect(element).toBe(view.getElementById("target"))
    expect(scratchblocks.getElementByPath(view, "1.1")).toBe(element)
    expect(scratchblocks.getElementById(view, "target")).toBe(element)
    expect(scratchblocks.highlightBlock(view, "1.1")).toBe(true)
    expect(scratchblocks.highlightBlock(view, "99.99")).toBe(false)
  })

  test("missing paths and ids are handled gracefully", () => {
    const scratchblocks = init(makeFakeWindow())
    const view = scratchblocks.newView(scratchblocks.parse("say [hello]"), {
      style: "scratch3",
    })
    view.render()

    expect(view.getElementById("missing")).toBeNull()
    expect(scratchblocks.getElementById(null, "missing")).toBeNull()
    expect(scratchblocks.getElementByPath(view, "99.99")).toBeNull()
  })
})
