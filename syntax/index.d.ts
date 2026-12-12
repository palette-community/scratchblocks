import type {
  Block as BlockInstance,
  BlockConstructor,
  Comment as CommentInstance,
  CommentConstructor,
  Document as DocumentInstance,
  DocumentConstructor,
  ExtensionSnapshot,
  Glow as GlowInstance,
  GlowConstructor,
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
} from "../index.js"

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
} from "../index.js"

export type Label = LabelInstance
export type Icon = IconInstance
export type Input = InputInstance
export type Block = BlockInstance
export type Comment = CommentInstance
export type Glow = GlowInstance
export type Script = ScriptInstance
export type Document = DocumentInstance

export const Label: LabelConstructor
export const Icon: IconConstructor
export const Input: InputConstructor
export const Block: BlockConstructor
export const Comment: CommentConstructor
export const Glow: GlowConstructor
export const Script: ScriptConstructor
export const Document: DocumentConstructor

export function parse(code: string, options?: RenderOptions): Document

export const allLanguages: Record<string, LanguageData>
export function loadLanguages(languages: Record<string, LanguageData>): void

export interface ExtensionMenus {
  [menuName: string]: {
    items?: Array<
      | string
      | {
          value?: string
          text?: string
          textI18n?: Record<string, string>
        }
    >
  }
}

export function registerExtensionMenus(
  extensionId: string,
  menus: ExtensionMenus,
): void
export function unregisterExtensionMenus(extensionId: string): void

export function registerExtension<T extends ExtensionSnapshot>(snapshot: T): T
export function registerExtensions(snapshots: ExtensionSnapshot[]): void
export function unregisterExtension(extensionId: string): void

export const extensions: Record<string, string>
export const movedExtensions: Record<string, string>
export const aliasExtensions: Record<string, string>
