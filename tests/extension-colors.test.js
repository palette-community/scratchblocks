import { parseExtension } from "scratch-sandbox"
import { registerExtension, renderToSVGString } from "../node-ssr.js"

const source = `
class ColorExtension {
  getInfo () {
    return {
      id: 'colorExt',
      name: 'Color Extension',
      blocks: [{
        opcode: 'paint',
        blockType: 'command',
        text: 'paint %1',
        arguments: { N: { type: 'string', defaultValue: 'x' } },
        color1: '#ff8c1a',
        color2: '#db6e00',
        color3: '#a85200'
      }]
    }
  }
}
Scratch.extensions.register(new ColorExtension())
`

test("extension blocks use their own palette for body and category line", async () => {
  const result = await parseExtension(source, { url: "https://example.com/color-ext.js" })
  expect(result.ok).toBe(true)

  registerExtension(result.descriptor)
  const svg = renderToSVGString("paint [x] :: stack")

  expect(svg).toContain("fill:#ff8c1a")
  expect(svg).toContain("stroke:#a85200")
  expect(svg).toMatch(/class="sb3-extension-line"[^>]*style="stroke:#db6e00"/)
})

test("extension blocks without palette fall back to neutral gray", async () => {
  const plainSource = source
    .replace("colorExt", "plainExt")
    .replace(/paint/g, "wash")
    .replace(/,\s*color[123]: '#[^']+'/g, "")
  const result = await parseExtension(plainSource, { url: "https://example.com/plain-ext.js" })
  expect(result.ok).toBe(true)

  registerExtension(result.descriptor)
  const svg = renderToSVGString("wash [x] :: stack")

  expect(svg).toContain("fill:#666666")
  expect(svg).toMatch(/class="sb3-extension-line"[^>]*style="stroke:#666666"/)
})
