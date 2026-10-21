import { extensions } from "./extensions.js"
import {
  overrideCategories,
  registerBlock,
  registerBlockAlias,
  unregisterBlock,
} from "./blocks.js"
import { Icon } from "./model.js"
import {
  registerExtensionIcon,
  unregisterExtensionIcon,
  registerExtensionMenus,
  unregisterExtensionMenus,
} from "../scratch3/blocks.js"

// Generic puzzle-piece icon used when an extension ships no icon of its own.
const DEFAULT_EXTENSION_ICON_URI =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path fill="#fff" d="M13 4c-5 0-9 4-9 9s4 9 9 9h2v-6h-2c-1.7 0-3-1.3-3-3s1.3-3 3-3h14c1.7 0 3 1.3 3 3s-1.3 3-3 3h-2v6h2c5 0 9-4 9-9s-4-9-9-9h-6V0h-4v4h-4z"/></svg>`,
  )

const registeredExtensions = {}

/**
 * Whitelist a color before it reaches an SVG style attribute. Extension
 * snapshots are third-party data; only plain hex colors and rgb()/rgba()
 * with numeric components pass. Anything else returns null so the renderer
 * falls back to its default.
 */
const SAFE_COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\))$/i

export function safeColor(value) {
  if (typeof value !== "string") {
    return null
  }
  const trimmed = value.trim()
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : null
}

function argTypeToInput(arg) {
  if (arg.menu) {
    return "%m." + arg.menu
  }
  switch (arg.type) {
    case "number":
    case "angle":
    case "note":
      return "%n"
    case "boolean":
      return "%b"
    case "color":
      return "%s" // color inputs are just string slots; user writes [#ff0000]
    case "string":
    case "matrix":
    default:
      return "%s"
  }
}

function blockTypeToShape(block) {
  if (
    block.blockType !== "hat" &&
    block.blockType !== "event" &&
    block.blockShape
  ) {
    switch (block.blockShape) {
      case "hexagonal":
        return "boolean"
      case "round":
        return "reporter"
      case "square":
        return "stack"
      default:
        break
    }
  }
  switch (block.blockType) {
    case "hat":
    case "event":
      return "hat"
    case "reporter":
      return "reporter"
    case "boolean":
      return "boolean"
    case "conditional":
    case "loop":
      return "c-block"
    case "command":
    default:
      return block.isTerminal ? "cap" : "stack"
  }
}

/**
 * Convert a sandbox block entry into a native scratchblocks command
 * definition: the descriptor text uses [ARG] placeholders, while native
 * commands use %N input holes. IMAGE arguments become @extImg_... icons in
 * the spec (rendered by the parser's icon machinery) rather than inputs.
 */
function convertBlock(block, extId) {
  const opcode = block.opcode
  const blockId = `${extId}.${opcode}`

  if (!block.args || typeof block.args !== 'object') {
    throw new Error(
      `extension ${extId} block ${opcode} is missing "args"; a snapshot without it cannot be converted`,
    )
  }

  // scratch-sandbox may join multi-line block text with "\n". The
  // scratchblocks spec format is line-based — the parser truncates a spec at
  // the first newline — so a raw \n would make the block's hash never match
  // and it would silently render as a grey "obsolete" block.
  const text = String(block.text ?? '').replace(/\r?\n/g, ' ')

  const parts = text.split(/(%\d+)/)
  let inputCounter = 0
  const inputs = []
  const icons = []
  let spec = ""

  for (const part of parts) {
    const m = /^%(\d+)$/.exec(part)
    if (m) {
      const argIndex = parseInt(m[1], 10) - 1
      const arg = block.args[argIndex]
      if (!arg) {
        spec += part
        continue
      }
      if (arg.type === "image") {
        const iconName = `extImg_${extId}_${opcode}_${argIndex}`
        icons.push({
          name: iconName,
          width: 40,
          height: 40,
          dataURI: arg.dataURI || arg.defaultValue,
          alt: arg.alt,
          flipRTL: arg.flipRTL,
        })
        spec += `@${iconName}`
      } else {
        inputCounter++
        spec += `%${inputCounter}`
        inputs.push(argTypeToInput(arg))
      }
    } else {
      spec += part
    }
  }

  const shape = blockTypeToShape(block)

  // Custom branch icon for loops (TW assorted-apis); the default
  // media://repeat.svg maps to the built-in loopArrow.
  let loopIcon = null
  if (block.branchIconURI && block.branchIconURI !== "media://repeat.svg") {
    const iconName = `extBranch_${extId}_${opcode}`
    icons.push({
      name: iconName,
      width: 24,
      height: 24,
      dataURI: block.branchIconURI,
    })
    loopIcon = iconName
  }

  // Natural text without the @extImg_... tokens, so IMAGE args render
  // without the user needing to write the icon token explicitly. Opcodes may
  // contain dots (e.g. "foo.bar"), so the token class includes them.
  const naturalSpec = spec
    .replace(/@extImg_[a-zA-Z0-9_.-]+/g, " ")
    .replace(/ +/g, " ")
    .trim()

  return {
    id: blockId,
    spec: spec,
    naturalSpec: naturalSpec === spec ? null : naturalSpec,
    inputs: inputs,
    shape: shape,
    category: extId,
    hasLoopArrow: block.blockType === "loop",
    loopIcon: loopIcon || "loopArrow",
    icons: icons,
  }
}

/**
 * Register a parsed extension descriptor (as produced by scratch-sandbox or
 * loadExtension) through the native scratchblocks machinery: the extensions
 * registry drives the extension-block rendering hook, and each block becomes
 * a command in blocksById plus every loaded language.
 */
export function registerExtension(snapshot) {
  const extId = snapshot.extensionId
  if (!extId || typeof extId !== "string") {
    throw new Error(`Extension requires an id, got ${JSON.stringify(extId)}`)
  }
  // Same format rule as scratch-sandbox's normalize: the id ends up in SVG
  // element ids, class names and <use> hrefs, so keep it strictly
  // alphanumeric to avoid breaking references.
  if (!/^[a-z0-9]+$/i.test(extId)) {
    throw new Error(`Extension id must match /^[a-z0-9]+$/i, got ${JSON.stringify(extId)}`)
  }
  if (registeredExtensions[extId]) {
    unregisterExtension(extId)
  }
  registeredExtensions[extId] = { blockIds: [], iconNames: [] }

  // 1. Native registries: `:: extId` override + the category="extension"
  //    rendering hook (left icon + line) in scratch3/blocks.js.
  if (!Object.prototype.hasOwnProperty.call(extensions, extId)) {
    extensions[extId] = extId
  }
  if (!overrideCategories.includes(extId)) {
    overrideCategories.push(extId)
  }

  // 2. Extension menus from snapshot.
  if (snapshot.menus) {
    registerExtensionMenus(extId, snapshot.menus)
  }

  // 3. The extension's own icon (left of every block it renders).
  const blockIcon = snapshot.blocks
    .map(b => b.blockIconURI)
    .find(uri => uri && uri.startsWith("data:"))
  if (blockIcon) {
    registerExtensionIcon(`${extId}Block`, {
      width: 40,
      height: 40,
      dataURI: blockIcon,
    })
  } else {
    registerExtensionIcon(`${extId}Block`, {
      width: 40,
      height: 40,
      dataURI: DEFAULT_EXTENSION_ICON_URI,
    })
  }
  registeredExtensions[extId].iconNames.push(`${extId}Block`)

  // 4. Blocks become native commands.
  for (const block of snapshot.blocks) {
    if (!block || !block.opcode || block.hidden) {
      continue
    }
    const def = convertBlock(block, extId)
    const info = {
      id: def.id,
      spec: def.spec,
      inputs: def.inputs,
      shape: def.shape,
      category: def.category,
      hasLoopArrow: def.hasLoopArrow,
      loopIcon: def.loopIcon,
      // Colors reach SVG style attributes, so only pass through values that
      // are plainly safe colors; anything else is dropped.
      color1: safeColor(block.color1),
      color2: safeColor(block.color2),
      color3: safeColor(block.color3),
    }
    for (const icon of def.icons) {
      Icon.extraIcons[icon.name] = true
      registerExtensionIcon(icon.name, {
        width: icon.width,
        height: icon.height,
        dataURI: icon.dataURI,
        alt: icon.alt,
        flipRTL: icon.flipRTL,
      })
      registeredExtensions[extId].iconNames.push(icon.name)
    }
    registerBlock(def.id, info, def.spec)
    registeredExtensions[extId].blockIds.push(def.id)
    if (def.naturalSpec) {
      registerBlockAlias(def.id, def.naturalSpec)
    }

    if (block.textI18n) {
      for (const locale of Object.keys(block.textI18n)) {
        const rawText = block.textI18n[locale]
        if (!rawText || rawText === block.text) {
          continue
        }
        const tdef = convertBlock({ ...block, text: rawText }, extId)
        if (tdef.spec !== def.spec) {
          registerBlockAlias(def.id, tdef.spec)
        }
        if (
          tdef.naturalSpec &&
          tdef.naturalSpec !== tdef.spec &&
          tdef.naturalSpec !== def.naturalSpec
        ) {
          registerBlockAlias(def.id, tdef.naturalSpec)
        }
      }
    }
  }

  return snapshot
}

export function registerExtensions(snapshots) {
  snapshots.forEach(registerExtension)
}

export function unregisterExtension(extId) {
  const reg = registeredExtensions[extId]
  if (!reg) {
    return
  }
  for (const blockId of reg.blockIds) {
    unregisterBlock(blockId)
  }
  for (const iconName of reg.iconNames) {
    delete Icon.extraIcons[iconName]
    unregisterExtensionIcon(iconName)
  }
  unregisterExtensionMenus(extId)
  delete registeredExtensions[extId]
}
