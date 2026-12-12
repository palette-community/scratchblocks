/**
 * Browser entry for scratch-sandbox (pure-frontend extension parsing).
 *
 * Bundled separately from the core scratchblocks bundle so sandbox
 * dependencies never leak into it. Registration is delegated to the core
 * bundle's own registries (scratchblocks.registerExtension on window), so
 * blocks parsed here render in the same module instance the page uses.
 *
 *   const result = await scratchSandbox.loadExtension(source, { url })
 *   if (result.ok) scratchblocks.render(doc) // see the new blocks
 */

import { parseExtension } from "scratch-sandbox"

export async function loadExtension(source, options = {}, register) {
  const result = await parseExtension(source, options)
  if (result.ok) {
    const registerFn =
      register || (globalThis.scratchblocks || {}).registerExtension
    if (typeof registerFn !== "function") {
      throw new Error(
        "loadExtension: no register callback given — pass one or expose " +
          "scratchblocks.registerExtension on window first",
      )
    }
    registerFn(result.descriptor)
  }
  return result
}

export { parseExtension }
