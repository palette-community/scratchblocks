import { readFileSync } from "fs"

const config = readFileSync(
  new URL("../rollup.config.js", import.meta.url),
  "utf8",
)

test("browser sandbox build patches Window.document and audioEngine", () => {
  expect(config).toContain("globalThis.document = globalThis.__sbDocument;")
  expect(config).toContain('Object.defineProperty(globalThis,"document"')
  expect(config).toContain("audioEngine:")
  expect(config).toContain("__sbAudioNodeBase")
  expect(config).toContain("patchSandboxRealm")
})
