/**
 * Runtime node markers used by the parser and renderer.
 * Non-matching markers are absent at runtime and therefore typed as optional
 * false values.
 */
export interface SyntaxNodeFlags<
  Kind extends "label" | "icon" | "input" | "block" | "comment" | "glow" | "script",
> {
  readonly [marker: `is${string}`]: boolean | undefined
  readonly isLabel?: Kind extends "label" ? true : false
  readonly isIcon?: Kind extends "icon" ? true : false
  readonly isInput?: Kind extends "input" ? true : false
  readonly isBlock?: Kind extends "block" ? true : false
  readonly isComment?: Kind extends "comment" ? true : false
  readonly isGlow?: Kind extends "glow" ? true : false
  readonly isScript?: Kind extends "script" ? true : false
}

/** A label/text element in a block. */
export interface Label extends SyntaxNodeFlags<"label"> {
  value: string
  cls: string
  el: SVGElement | null
  height: number
  metrics: { width: number } | null
  x: number
  readonly isLabel: true
  stringify(): string
}

/** An icon in a block (e.g. greenFlag, stopSign). */
export interface Icon extends SyntaxNodeFlags<"icon"> {
  name: string
  isArrow: boolean
  readonly isIcon: true
  stringify(): string
}

/** Block information object (native and extension blocks). */
export interface BlockInfo {
  id?: string
  spec?: string
  parts?: string[]
  selector?: string
  inputs?: string[]
  shape: string
  category: string
  categoryIsDefault?: boolean
  hasLoopArrow?: boolean
  argument?: "boolean" | "number" | "string"
  call?: string
  names?: string[]
  color?: string
  color1?: string | null
  color2?: string | null
  color3?: string | null
  loopIcon?: string
  diff?: "+" | "-"
  hash?: string
  isReset?: boolean
  shapeIsDefault?: boolean
  language?: LanguageData
  isRTL?: boolean
}

/** An input element in a block (text input, dropdown, etc.). */
export interface Input extends SyntaxNodeFlags<"input"> {
  shape: string
  value: string | number | boolean | null | undefined
  menu?: string | null
  label: Label | null
  x: number
  readonly isInput: true
  isRound: boolean
  isBoolean: boolean
  isStack: boolean
  isInset: boolean
  isColor: boolean
  hasArrow: boolean
  isDarker: boolean
  isSquare: boolean
  hasLabel: boolean
  stringify(): string
  translate(lang: LanguageData): void
}

/** A block definition. */
export interface Block extends SyntaxNodeFlags<"block"> {
  info: BlockInfo
  children: BlockChild[]
  comment: Comment | null
  diff: "+" | "-" | null
  readonly isBlock: true
  isHat: boolean
  hasPuzzle: boolean
  isFinal: boolean
  isCommand: boolean
  isOutline: boolean
  isReporter: boolean
  isBoolean: boolean
  isRing: boolean
  hasScript: boolean
  isElse: boolean
  isEnd: boolean
  stringify(extras?: string): string
  translate(lang: LanguageData): void
}

/** A comment element. */
export interface Comment extends SyntaxNodeFlags<"comment"> {
  label: Label
  width: number | null
  hasBlock?: boolean
  readonly isComment: true
  stringify(): string
}

/** A glow effect (diff highlight) wrapper for blocks. */
export interface Glow extends SyntaxNodeFlags<"glow"> {
  child: Block | Script
  shape: string
  info?: BlockInfo
  readonly isGlow: true
  stringify(): string
  translate(lang: LanguageData): void
}

/** A script (sequence of blocks). */
export interface Script extends SyntaxNodeFlags<"script"> {
  blocks: ScriptBlock[]
  isEmpty: boolean
  isFinal: boolean
  readonly isScript: true
  stringify(): string
  translate(lang: LanguageData): void
}

export type BlockChild = Label | Icon | Input | Block | Script | Comment | Glow
export type ScriptBlock = Block | Glow
export type SyntaxNode = BlockChild

/** A parsed document containing scripts. */
export interface Document {
  scripts: Script[]
  stringify(): string
  translate(lang: LanguageData): void
}

export interface ScriptView extends SyntaxNodeFlags<"script"> {
  blocks: Array<Block | Glow>
  isEmpty: boolean
  isFinal: boolean
  readonly isScript: true
  width: number
  height: number
  y: number
  draw(iconStyle: string, inside?: boolean): SVGElement
  measure(): void
}

/** A view of a rendered document. */
export interface DocumentView {
  scripts: ScriptView[]
  width: number | null
  height: number | null
  el: SVGElement | null
  defs: SVGElement | null
  scale: number
  measure(): void
  render(): SVGElement
  exportSVGString(): string
  exportSVG(): string
  toCanvas(cb: (canvas: HTMLCanvasElement) => void, exportScale?: number): void
  exportPNG(cb: (url: string) => void, scale?: number): void
}

/** Options accepted by parse(), newView(), render() and renderMatching(). */
export interface RenderOptions {
  style?:
    | "scratch2"
    | "scratch3"
    | "scratch3-high-contrast"
    | "scratch3-outline"
    | string
  inline?: boolean
  languages?: string[]
  scale?: number
  read?: (el: HTMLElement, options: RenderOptions) => string
  parse?: (code: string, options: RenderOptions) => Document
  render?: (doc: Document, options: RenderOptions) => SVGElement
  replace?: (
    el: HTMLElement,
    svg: SVGElement,
    doc: Document,
    options: RenderOptions,
  ) => void
}

/** Language data object containing dropdowns and block information. */
export interface LanguageData {
  code?: string
  commands: Record<string, string>
  dropdowns: Record<string, { value: string; parents?: string[] }>
  aliases: Record<string, string>
  renamedBlocks?: Record<string, string>
  definePrefix: string[]
  defineSuffix: string[]
  ignorelt: string[]
  math: string[]
  name: string
  faceParts: string[]
  soundEffects: string[]
  microbitWhen: string[]
  osis: string[]
  palette: Record<string, string>
  percentTranslated: number
  categories?: Record<string, string>
  extensionMenus?: Record<string, Array<{ value?: string; label?: string }>>
  blocksByHash?: Record<string, BlockInfo[]>
  nativeAliases?: Record<string, string[]>
  nativeDropdowns?: Record<string, Array<{ id: string; parents?: string[] }>>
}

export interface LabelConstructor {
  new (value: string, cls?: string): Label
}

export interface IconConstructor {
  new (name: string): Icon
  readonly icons: Record<string, boolean>
  extraIcons: Record<string, boolean>
}

export interface InputConstructor {
  new (
    shape: string,
    value?: string | number | boolean | null,
    menu?: string,
  ): Input
}

export interface BlockConstructor {
  new (info: BlockInfo, children: BlockChild[], comment?: Comment | null): Block
}

export interface CommentConstructor {
  new (value: string, hasBlock?: boolean): Comment
}

export interface GlowConstructor {
  new (child: Block | Script): Glow
}

export interface ScriptConstructor {
  new (blocks: ScriptBlock[]): Script
}

export interface DocumentConstructor {
  new (scripts: Script[]): Document
}

/**
 * Loosely typed extension snapshot, as produced by scratch-sandbox or
 * scratchblocks' loadExtension. This is intentionally not the manifest format
 * used by scratchblocks-plus.
 */
export interface ExtensionSnapshot {
  extensionId: string
  blocks: Array<
    Record<string, unknown> & {
      opcode?: string
      text?: string
      args?: unknown[]
      blockType?: string
      blockShape?: string
      blockIconURI?: string
      hidden?: boolean
    }
  >
  menus?: Record<string, unknown>
  [key: string]: unknown
}

/** The window-like object passed to the scratchblocks initializer. */
export interface ScratchblocksWindow {
  document: any
  DOMParser?: any
  XMLSerializer?: any
}

/** Main scratchblocks API returned by the default-exported initializer. */
export interface ScratchblocksAPI {
  readonly allLanguages: Record<string, LanguageData>
  loadLanguages(languages: Record<string, LanguageData>): void

  parse(code: string, options?: RenderOptions): Document
  stringify(doc: Document): string
  newView(doc: Document, options?: RenderOptions): DocumentView
  render(doc: Document, options?: RenderOptions): SVGElement
  renderMatching(selector?: string, options?: RenderOptions): void

  read(el: HTMLElement, options?: { inline?: boolean }): string
  replace(
    el: HTMLElement,
    svg: SVGElement,
    doc: Document,
    options?: RenderOptions,
  ): void

  appendStyles(): void

  Label: LabelConstructor
  Icon: IconConstructor
  Input: InputConstructor
  Block: BlockConstructor
  Comment: CommentConstructor
  Script: ScriptConstructor
  Document: DocumentConstructor

  registerExtension<T extends ExtensionSnapshot>(snapshot: T): T
  registerExtensions(snapshots: ExtensionSnapshot[]): void
  unregisterExtension(extensionId: string): void
}

/**
 * Default export of the published entry (browser.es.js / the built bundle):
 * scratchblocks already initialized against `window`.
 *
 * The raw `index.js` module exports an initializer function instead; SSR uses
 * that internal entry directly via `node-ssr.js`.
 */
declare const scratchblocks: ScratchblocksAPI
export default scratchblocks
