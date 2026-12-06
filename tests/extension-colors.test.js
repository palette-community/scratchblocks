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
