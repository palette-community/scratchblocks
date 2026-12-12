import type {
  Block as BlockInstance,
  BlockConstructor,
  Comment as CommentInstance,
  CommentConstructor,
  Document as DocumentInstance,
  DocumentConstructor,
  DocumentView as DocumentViewInstance,
  ExtensionSnapshot,
  Icon as IconInstance,
  IconConstructor,
  Input as InputInstance,
  InputConstructor,
  Label as LabelInstance,
  LabelConstructor,
  LanguageData,
  RenderOptions,
  Script as ScriptInstance,
  ScriptConstructor,
} from "./index.js"

export type {
  BlockChild,
  BlockInfo,
  ExtensionSnapshot,
  LanguageData,
  RenderOptions,
  ScriptBlock,
  ScriptView,
  SyntaxNode,
  SyntaxNodeFlags,
} from "./index.js"

export type Label = LabelInstance
export type Icon = IconInstance
export type Input = InputInstance
export type Block = BlockInstance
export type Comment = CommentInstance
export type Script = ScriptInstance
export type Document = DocumentInstance
export type DocumentView = DocumentViewInstance

export const allLanguages: Record<string, LanguageData>
export function loadLanguages(languages: Record<string, LanguageData>): void

export function registerExtension<T extends ExtensionSnapshot>(snapshot: T): T
export function registerExtensions(snapshots: ExtensionSnapshot[]): void
export function unregisterExtension(extensionId: string): void

export const Label: LabelConstructor
export const Icon: IconConstructor
export const Input: InputConstructor
export const Block: BlockConstructor
export const Comment: CommentConstructor
export const Script: ScriptConstructor
export const Document: DocumentConstructor

export function parse(code: string, options?: RenderOptions): Document
export function stringify(doc: Document): string
export function newView(doc: Document, options?: RenderOptions): DocumentView
export function render(doc: Document, options?: RenderOptions): SVGElement
export function renderMatching(selector?: string, options?: RenderOptions): void
export function read(el: HTMLElement, options?: { inline?: boolean }): string
export function replace(
  el: HTMLElement,
  svg: SVGElement,
  doc: Document,
  options?: RenderOptions,
): void
export function appendStyles(): void

/**
 * Parse Scratch block code and render it directly to an SVG XML string.
 * The default style is "scratch3".
 */
export function renderToSVGString(code: string, options?: RenderOptions): string
