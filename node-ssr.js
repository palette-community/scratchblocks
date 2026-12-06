/**
 * Server-side entry point for scratchblocks.
 *
 * Renders blocks to an SVG XML string without a browser. A DOM implementation
 * is picked at runtime, in order of preference:
 *
 *   1. jsdom (full DOM; needs the `canvas` package for text measurement)
 *   2. @xmldom/xmldom + @napi-rs/canvas (or `canvas`) for <canvas> support
 *   3. a small zero-dependency DOM shim built into this file
 *
 * All of these peers are optional; the built-in shim makes the entry point
 * importable even when none of them are installed.
 */
import init from "./index.js"

/**
 * Minimal DOM implementing exactly the surface scratchblocks' renderer uses
 * (elements, attributes, classList, CDATA, XML serialization and a 2d canvas
 * context for text measurement). Used only when no optional peer is present.
 */
function makeShimWindow() {
  function escapeAttr(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
  }

  function escapeText(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
  }

  function serialize(node) {
    if (node == null) {
      return ""
    }
    if (node.nodeType === 4) {
      return `<![CDATA[${node.data}]]>`
    }
    if (node.nodeType === 3) {
      return escapeText(node.textContent)
    }
    if (!node.tagName) {
      return escapeText(node.textContent || "")
    }

    const attributes = { ...node.attributes }
    if (node.classList && node.classList._c.length) {
      const classes = [attributes.class, ...node.classList._c]
        .filter(Boolean)
        .join(" ")
      if (classes) {
        attributes.class = classes
      }
    }
    const attrs = Object.keys(attributes)
      .filter(key => key !== "textContent" && attributes[key] != null)
      .map(key => ` ${key}="${escapeAttr(attributes[key])}"`)
      .join("")
    const children = (node.childNodes || [])
      .map(child => serialize(child))
      .join("")
    const text = node._text != null ? escapeText(node._text) : ""
    return `<${node.tagName}${attrs}>${text}${children}</${node.tagName}>`
  }

  function createElementNS(namespaceURI, name) {
    const el = {
      tagName: name,
      nodeName: name,
      nodeType: 1,
      namespaceURI: namespaceURI || null,
      attributes: {},
      childNodes: [],
      parentNode: null,
      style: {},
      classList: {
        _c: [],
        add(...names) {
          for (const name of names) {
            if (!this._c.includes(String(name))) {
              this._c.push(String(name))
            }
          }
        },
        remove(name) {
          this._c = this._c.filter(item => item !== String(name))
        },
        contains(name) {
          return this._c.includes(String(name))
        },
      },
      setAttribute(key, value) {
        this.attributes[key] = String(value)
      },
      setAttributeNS(_ns, key, value) {
        this.setAttribute(key, value)
      },
      getAttribute(key) {
        return this.attributes[key] == null ? null : this.attributes[key]
      },
      removeAttribute(key) {
        delete this.attributes[key]
      },
      appendChild(child) {
        child.parentNode = this
        this.childNodes.push(child)
        return child
      },
      removeChild(child) {
        const index = this.childNodes.indexOf(child)
        if (index !== -1) {
          this.childNodes.splice(index, 1)
        }
        child.parentNode = null
        return child
      },
      get textContent() {
        return this._text || ""
      },
      set textContent(value) {
        this._text = String(value)
        this.childNodes = []
      },
    }
    return el
  }

  function makeContext() {
    return {
      font: "",
      measureText(text) {
        return { width: String(text).length * 7 }
      },
      fillText() {},
      save() {},
      restore() {},
      scale() {},
      drawImage() {},
      clearRect() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
      fill() {},
    }
  }

  function createElement(name) {
    if (String(name).toLowerCase() === "canvas") {
      return {
        width: 0,
        height: 0,
        style: {},
        getContext: () => makeContext(),
        toDataURL: () => "data:image/png;base64,",
        toBlob() {},
      }
    }
    return createElementNS("http://www.w3.org/2000/svg", String(name))
  }

  const document = {
    createElement,
    createElementNS,
    createCDATASection(data) {
      return { nodeType: 4, data: String(data) }
    },
    createTextNode(data) {
      return { nodeType: 3, textContent: String(data) }
    },
    getElementById: () => null,
    querySelectorAll: () => [],
    documentElement: null,
  }
  document.head = createElement("head")
  document.body = createElement("body")

  return {
    document,
    DOMParser: class {
      parseFromString() {
        return document
      }
    },
    XMLSerializer: class {
      serializeToString(node) {
        return serialize(node)
      }
    },
  }
}

let nodeWindow

try {
  const { JSDOM, VirtualConsole } = await import("jsdom")
  // A silent virtual console keeps jsdom's "canvas not installed" notice from
  // polluting SSR output; we check the canvas context below instead.
  const dom = new JSDOM("", {
    virtualConsole: VirtualConsole ? new VirtualConsole() : undefined,
  })
  const context = dom.window.document.createElement("canvas").getContext("2d")
  if (context) {
    nodeWindow = dom.window
  }
} catch {
  // jsdom is optional
}

if (!nodeWindow) {
  try {
    let createCanvas
    const { DOMParser, XMLSerializer, DOMImplementation } = await import(
      "@xmldom/xmldom"
    )
    const nodeDocument = new DOMImplementation().createDocument(
      "http://www.w3.org/2000/svg",
      null,
      null,
    )
    try {
      createCanvas = (await import("@napi-rs/canvas")).createCanvas
    } catch {
      try {
        createCanvas = (await import("canvas")).createCanvas
      } catch {
        // canvas support is optional
      }
    }
    if (createCanvas) {
      const origCreateElement = nodeDocument.createElement.bind(nodeDocument)
      nodeDocument.createElement = tagName =>
        tagName === "canvas"
          ? createCanvas(300, 150)
          : origCreateElement(tagName)
    }
    nodeWindow = {
      document: nodeDocument,
      DOMParser,
      XMLSerializer,
    }
  } catch {
    // xmldom is optional
  }
}

if (!nodeWindow) {
  nodeWindow = makeShimWindow()
}

let sb
try {
  sb = init(nodeWindow)
} catch {
  // Some DOM implementations exist but cannot initialize the renderer
  // (for example a canvas without a usable 2d context).
  sb = init(makeShimWindow())
}

export const {
  allLanguages,
  loadLanguages,
  registerExtension,
  registerExtensions,
  unregisterExtension,
  stringify,
  Label,
  Icon,
  Input,
  Block,
  Comment,
  Script,
  Document,
  newView,
  read,
  parse,
  replace,
  render,
  renderMatching,
  appendStyles,
} = sb

/**
 * Parse Scratch block code and render it directly to an SVG XML string.
 *
 * @param {string} code      - Scratch block source, e.g. "move (10) steps"
 * @param {object} [options] - Options accepted by scratchblocks.newView()
 *   - style:     "scratch3" | "scratch3-high-contrast" | "scratch3-outline" | "scratch2"  (default: "scratch3")
 *   - languages: string[]  (default: ["en"])
 *   - scale:     number    (default: 1)
 * @returns {string} Complete SVG XML string
 */
export function renderToSVGString(code, options = {}) {
  options = { style: "scratch3", ...options }
  const doc = sb.parse(code, options)
  const view = sb.newView(doc, options)
  const svg = view.render()
  svg.setAttribute("class", `scratchblocks-style-${options.style}`)
  return view.exportSVGString()
}
