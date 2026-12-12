import { readFileSync } from "fs"
import { parseExtension } from "scratch-sandbox"
import { parse, registerExtension } from "../syntax/index.js"

// Mirrors the corrected generator in e2e.html. Regression guard: escaping %N
// before substitution used to leave a backslash before every input and made
// 30/56 Game Jolt blocks render as red obsolete blocks.
function escapeBrackets(text) {
  return String(text)
    .replace(/[()[\]{}<>]/g, m => "\\" + m)
    .replace(/::/g, "\\:\\:")
    .replace(/^([+-])/, "\\$1")
    .replace(/ v$/, " \\v")
    .replace(/(^|\s)%/g, "$1\\%")
}

function argToCode(arg, menus) {
  if (arg.type === "image") {
    return "@extImg_" + (arg.alt || "img")
  }
  if (arg.menu) {
    const items = menus && menus[arg.menu] && menus[arg.menu].items
    const first = items && items[0]
    const value = first
      ? typeof first === "string"
        ? first
        : first.text || String(first.value)
      : arg.defaultValue || ""
    return "[" + escapeBrackets(value) + " v]"
  }
  if (arg.type === "number" || arg.type === "angle" || arg.type === "note") {
    return "(" + (arg.defaultValue != null ? arg.defaultValue : "50") + ")"
  }
  if (arg.type === "boolean") {
    return "<>"
  }
  if (arg.type === "color") {
    return "[" + (arg.defaultValue || "#ff0000") + "]"
  }
  return (
    "[" +
    (arg.defaultValue != null ? escapeBrackets(arg.defaultValue) : "") +
    "]"
  )
}

function shapeSuffix(block) {
  if (block.blockType === "loop") {
    return " :: c-block"
  }
  if (block.isTerminal) {
    return " cap"
  }
  if (block.blockType === "hat") {
    return " :: hat"
  }
  if (block.blockType === "boolean") {
    return " :: boolean"
  }
  if (block.blockType === "reporter") {
    return " :: reporter"
  }
  return " :: stack"
}

function blockToCode(block, menus) {
  const text = (block.text || "").replace(/\r?\n/g, " ")
  let code = ""
  for (const part of text.split(/(%\d+)/)) {
    const match = /^%(\d+)$/.exec(part)
    if (match) {
      const arg = block.args && block.args[Number(match[1]) - 1]
      code += arg ? argToCode(arg, menus) : part
    } else {
      code += escapeBrackets(part)
    }
  }
  return code + shapeSuffix(block)
}

test("e2e snapshot code keeps placeholders and recognizes every block", async () => {
  const source = readFileSync(
    new URL("../gamejolt.js", import.meta.url),
    "utf8",
  )
  const result = await parseExtension(source)
  expect(result.ok).toBe(true)

  registerExtension(result.descriptor)
  const blocks = result.descriptor.blocks.filter(
    b => b && !b.hidden && b.opcode,
  )
  expect(blocks.length).toBeGreaterThan(40)

  for (const block of blocks) {
    const code = blockToCode(block, result.descriptor.menus || {})
    const doc = parse(code, { languages: ["en"] })
    const id = doc.scripts[0].blocks[0]?.info?.id
    expect(String(id)).toMatch(/^GameJoltAPI\./)
  }
})
