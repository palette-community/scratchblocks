import {
  registerExtension,
  unregisterExtension,
} from "../syntax/extension-loader.js"
import { allLanguages, overrideCategories } from "../syntax/blocks.js"
import { parse, loadLanguages, extensions } from "../syntax/index.js"
import * as scratch3 from "../scratch3/index.js"
import { makeFakeWindow, collectClassNames, collectAttr } from "./fake-dom.js"

const DANG = "data:image/svg+xml;base64,QUJD"
const IMG = "data:image/png;base64,AA"

const SNAPSHOT = {
  extensionId: "twfeat",
  info: {},
  blocks: [
    {
      opcode: "doSomething",
      blockType: "command",
      text: "do something with %1",
      args: [{ name: "X", type: "string" }],
      isTerminal: false,
      color1: "#123456",
      color2: "#234567",
      color3: "#345678",
    },
    {
      opcode: "getValue",
      blockType: "reporter",
      text: "get value %1",
      args: [{ name: "NAME", type: "string" }],
      isTerminal: false,
    },
    {
      opcode: "checkThing",
      blockType: "boolean",
      text: "is %1 valid?",
      args: [{ name: "THING", type: "boolean" }],
      isTerminal: false,
      color1: "#123456",
      color2: "#234567",
      color3: "#345678",
    },
    {
      opcode: "whenTrigger",
      blockType: "hat",
      text: "when trigger fires",
      args: [],
      isTerminal: true,
    },
    {
      opcode: "inlineImage",
      blockType: "command",
      text: "some text %1 more text",
      args: [{ name: "IMAGE", type: "image", dataURI: IMG, alt: "a dango" }],
      isTerminal: false,
    },
    {
      opcode: "loopIt",
      blockType: "loop",
      text: "loop with custom icon",
      args: [],
      isTerminal: false,
      branchIconURI: DANG,
    },
    {
      opcode: "pick",
      blockType: "command",
      text: "pick %1",
      args: [{ name: "SHAPE", type: "string", menu: "shapes" }],
      isTerminal: false,
      color1: "#123456",
      color2: "#234567",
      color3: "#345678",
    },
    {
      opcode: "count",
      blockType: "command",
      text: "count %1 times",
      args: [{ name: "N", type: "number" }],
      isTerminal: false,
    },
  ],
}

function parseDoc(text) {
  return parse(text, { languages: ["en"] })
}

function firstBlock(text) {
  return parseDoc(text).scripts[0].blocks[0]
}

function iconNames(text) {
  const names = []
  const walk = nodes => {
    for (const node of nodes) {
      if (node.isIcon) {
        names.push(node.name)
      }
      if (node.children) {
        walk(node.children)
      }
    }
  }
  walk(firstBlock(text)?.children || [])
  return names
}

beforeAll(() => {
  registerExtension(SNAPSHOT)
})

afterAll(() => {
  unregisterExtension("twfeat")
})

describe("native extension registration", () => {
  test("registers the category in the extensions registry and override list", () => {
    expect(extensions.twfeat).toBe("twfeat")
  })

  test("commands land in blocksById and the loaded language", () => {
    const info = allLanguages.en.blocksByHash
    expect(allLanguages.en.commands["twfeat.doSomething"]).toBe(
      "do something with %1",
    )
    const bucket = info["do something with _"]
    expect(bucket.some(b => b.id === "twfeat.doSomething")).toBe(true)
  })

  test("every block shape matches natively", () => {
    expect(firstBlock("do something with [x] :: stack").info.id).toBe(
      "twfeat.doSomething",
    )
    expect(firstBlock("get value [n] :: reporter").info.id).toBe(
      "twfeat.getValue",
    )
    expect(firstBlock("is [x] valid? :: boolean").info.id).toBe(
      "twfeat.checkThing",
    )
    expect(firstBlock("when trigger fires :: hat").info.id).toBe(
      "twfeat.whenTrigger",
    )
    expect(firstBlock("count (5) times :: stack").info.id).toBe("twfeat.count")
    expect(firstBlock("loop with custom icon").info.id).toBe("twfeat.loopIt")
  })

  test("a forced extension override also works", () => {
    const block = firstBlock("get value [n] :: twfeat")
    expect(block.info.category).toBe("twfeat")
    expect(block.info.id).toBe("twfeat.getValue")
  })

  test("IMAGE blocks match without the @extImg token", () => {
    const block = firstBlock("some text more text :: stack")
    expect(block.info.id).toBe("twfeat.inlineImage")
    expect(iconNames("some text more text :: stack")).toContain(
      "extImg_twfeat_inlineImage_0",
    )
  })

  test("the token form still matches", () => {
    expect(
      firstBlock("some text @extImg_twfeat_inlineImage_0 more text :: stack")
        .info.id,
    ).toBe("twfeat.inlineImage")
  })

  test("newly loaded languages pick up extension commands", () => {
    const ja = {
      name: "Japanese",
      commands: {},
      aliases: {},
      dropdowns: {},
      nativeAliases: {},
      nativeDropdowns: {},
      renamedBlocks: {},
      definePrefix: ["定義"],
      defineSuffix: [],
    }
    loadLanguages({ ja })
    expect(allLanguages.ja.blocksByHash["pick _"]).toBeDefined()
    delete allLanguages.ja
  })
})

describe("extension rendering is native", () => {
  beforeEach(() => {
    scratch3.init(makeFakeWindow())
  })

  test("extension blocks without an icon get neither an icon nor a category line", () => {
    const doc = parseDoc("when trigger fires :: hat")
    const view = scratch3.newView(doc, { scale: 1, style: "scratch3" })
    const svg = view.render()
    const classes = collectClassNames(svg)
    expect(classes).not.toContain("sb3-extension-line")
    expect(classes).toContain("sb3-extension")
    const hrefs = collectAttr(svg, "href")
    expect(hrefs).not.toContain("#sb3-twfeatBlock")
    expect(collectAttr(svg, "id")).not.toContain("sb3-twfeatBlock")
  })

  test("only extensions with a real block icon render an icon", () => {
    registerExtension({
      extensionId: "iconfeat",
      info: {},
      blocks: [
        {
          opcode: "iconBlock",
          blockType: "command",
          text: "icon block",
          args: [],
          blockIconURI: DANG,
        },
      ],
    })
    const doc = parseDoc("icon block :: stack")
    const svg = scratch3.newView(doc, { scale: 1, style: "scratch3" }).render()
    expect(collectAttr(svg, "href")).toContain("#sb3-iconfeatBlock")
    expect(collectClassNames(svg)).toContain("sb3-extension-line")
    unregisterExtension("iconfeat")
  })

  test("high contrast uses theme colors for extensions", () => {
    const normal = scratch3
      .newView(parseDoc("do something with [x] :: stack"), {
        scale: 1,
        style: "scratch3",
      })
      .render()
    expect(collectAttr(normal, "style").join(" ")).toContain("#123456")

    const highContrast = scratch3
      .newView(parseDoc("do something with [x] :: stack"), {
        scale: 1,
        style: "scratch3-high-contrast",
      })
      .render()
    expect(collectClassNames(highContrast)).toContain("sb3-extension")
    expect(collectAttr(highContrast, "style").join(" ")).not.toMatch(
      /#(?:123456|234567|345678)/,
    )

    const dropdown = scratch3
      .newView(parseDoc("pick [triangle v] :: stack"), {
        scale: 1,
        style: "scratch3-high-contrast",
      })
      .render()
    expect(collectAttr(dropdown, "style").join(" ")).not.toMatch(
      /#(?:123456|234567|345678)/,
    )

    const boolean = scratch3
      .newView(parseDoc("is <> valid? :: boolean"), {
        scale: 1,
        style: "scratch3-high-contrast",
      })
      .render()
    expect(collectClassNames(boolean)).toContain("sb3-extension-dark")
    expect(collectAttr(boolean, "style").join(" ")).not.toMatch(
      /#(?:123456|234567|345678)/,
    )
  })

  test("custom images and branch icons get defs and render", () => {
    const doc = parseDoc("some text more text :: stack")
    const view = scratch3.newView(doc, { scale: 1, style: "scratch3" })
    const svg = view.render()
    const ids = collectAttr(svg, "id")
    expect(ids).toContain("sb3-extImg_twfeat_inlineImage_0")
    expect(collectAttr(svg, "href")).toContain(
      "#sb3-extImg_twfeat_inlineImage_0",
    )

    const loopDoc = parseDoc("loop with custom icon :: c-block")
    const loopView = scratch3.newView(loopDoc, { scale: 1, style: "scratch3" })
    const loopSvg = loopView.render()
    expect(collectAttr(loopSvg, "id")).toContain("sb3-extBranch_twfeat_loopIt")
  })

  test("dropdown and number inputs render with native classes", () => {
    const doc = parseDoc("pick [triangle v] :: stack")
    const view = scratch3.newView(doc, { scale: 1, style: "scratch3" })
    const svg = view.render()
    expect(collectClassNames(svg)).toContain("sb3-input-dropdown")

    const countDoc = parseDoc("count (10) times :: stack")
    const countView = scratch3.newView(countDoc, {
      scale: 1,
      style: "scratch3",
    })
    const countSvg = countView.render()
    expect(collectClassNames(countSvg)).toContain("sb3-input-number")
  })

  test("unregistering removes blocks but keeps the renderer sane", () => {
    const id = "twfeat.doSomething"
    registerExtension(SNAPSHOT) // re-register first so unregister has effect
    unregisterExtension("twfeat")
    expect(allLanguages.en.commands[id]).toBeUndefined()
    const bucket = allLanguages.en.blocksByHash["do something with _"]
    expect(bucket).toBeUndefined()
    expect(extensions.twfeat).toBeUndefined()
    expect(overrideCategories).not.toContain("twfeat")
    const doc = parseDoc("do something with [x] :: stack")
    expect(doc.scripts[0].blocks[0].info.id).not.toBe(id)
  })
})

describe("loadExtension", () => {
  test("registers a real scratch-sandbox parse", async () => {
    const source = `(function (Scratch) {
      class MyExt {
        getInfo() {
          return {
            id: 'sandboxed',
            name: 'Sandboxed',
            blocks: [
              { opcode: 'ping', blockType: Scratch.BlockType.REPORTER, text: 'ping -> %1', arguments: { X: { type: Scratch.ArgumentType.NUMBER } } },
              { opcode: 'banner', blockType: Scratch.BlockType.COMMAND, text: 'banner [T]', arguments: { T: { type: Scratch.ArgumentType.STRING } } },
              { opcode: 'icon', blockType: Scratch.BlockType.COMMAND, text: 'icon [I]', arguments: { I: { type: Scratch.ArgumentType.IMAGE, dataURI: 'data:image/png;base64,iVBORw0KGgo=' } } },
            ]
          }
        }
      }
      Scratch.extensions.register(new MyExt());
    })(Scratch)`
    const { loadExtension } = await import("../browser-sandbox.js")
    const result = await loadExtension(
      source,
      { url: "https://example.com/ext.js" },
      d => registerExtension(d),
    )
    expect(result.ok).toBe(true)
    const ping = firstBlock("ping -> (5) :: reporter")
    expect(ping.info.id).toBe("sandboxed.ping")
    const banner = firstBlock("banner [hello] :: stack")
    expect(banner.info.id).toBe("sandboxed.banner")
    const icon = iconNames("icon :: stack")
    expect(icon.some(n => n.startsWith("extImg_sandboxed_icon"))).toBe(true)
    unregisterExtension("sandboxed")
  })
})
