/**
 * Minimal fake DOM so scratch3 can render in Node (no jsdom needed).
 */

export function makeFakeWindow() {
  const cdata = { nodeType: 4 }
  const fakeDoc = {
    createCDATASection() {
      return cdata
    },
    createElementNS(_, name) {
      const el = {
        tagName: name,
        attributes: {},
        childNodes: [],
        style: {},
        classList: {
          _c: [],
          add(...cls) {
            for (const c of cls) {
              if (!this._c.includes(c)) {
                this._c.push(c)
              }
            }
          },
          remove(cls) {
            this._c = this._c.filter(x => x !== cls)
          },
        },
        setAttribute(k, v) {
          el.attributes[k] = String(v)
        },
        setAttributeNS(_, k, v) {
          el.setAttribute(k, v)
        },
        getAttribute(k) {
          return el.attributes[k]
        },
        appendChild(c) {
          el.childNodes.push(c)
          c.parentNode = el
          return c
        },
        removeChild(c) {
          el.childNodes = el.childNodes.filter(x => x !== c)
          return c
        },
        get textContent() {
          return el.attributes.textContent || ""
        },
        set textContent(v) {
          el.attributes.textContent = String(v)
        },
      }
      return el
    },
    createElement(name) {
      if (name === "canvas") {
        return {
          getContext: () => ({
            measureText: () => ({ width: 10 }),
            fillText() {},
            save() {},
            restore() {},
            drawImage() {},
            scale() {},
          }),
          width: 0,
          height: 0,
          toBlob() {},
          toDataURL: () => "data:image/png;base64,",
        }
      }
      return fakeDoc.createElementNS("http://www.w3.org/2000/svg", name)
    },
  }
  return {
    document: fakeDoc,
    DOMParser: function () {
      this.parseFromString = () => fakeDoc
    },
    XMLSerializer: function () {
      this.serializeToString = () => ""
    },
  }
}

export function walkTree(root, fn) {
  fn(root)
  for (const child of root.childNodes || []) {
    walkTree(child, fn)
  }
}

export function collectClassNames(root) {
  const out = []
  walkTree(root, el => {
    if (el.classList && el.classList._c) {
      out.push(...el.classList._c)
    }
    const cls = el.attributes && el.attributes.class
    if (cls) {
      out.push(...String(cls).split(" "))
    }
  })
  return out
}

export function collectAttr(root, attr) {
  const out = []
  walkTree(root, el => {
    if (el.attributes && el.attributes[attr]) {
      out.push(el.attributes[attr])
    }
  })
  return out
}
