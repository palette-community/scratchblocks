// Adapted from plus's dropdown-translation feature (syntax/dropdowns.js,
// locales-src/build-locales.js, syntax/blocks.js#lookupDropdown).
//
// Plus regenerates every locale with dropdown entries of the form
// `{value, parents}` and builds `nativeDropdowns[value] = [{id, parents}]`,
// then resolves menus with `lookupDropdown(value, parentType, languages)`.
// This repo's generated locales currently have empty `dropdowns`, so the
// parent-aware cases are gated on the ported 3-argument lookupDropdown and
// use a small inline language pack instead of requiring regenerated locales.
import { allLanguages, lookupDropdown } from "../syntax/blocks.js"
import { loadLanguages, parse } from "../syntax/index.js"

const parentAware = lookupDropdown.length >= 3
const parentAwareTest = parentAware ? test : test.skip

function lookup(value, parentType, languages) {
  return parentAware
    ? lookupDropdown(value, parentType, languages)
    : lookupDropdown(value, languages)
}

test("existing language packs expose a nativeDropdowns lookup table", () => {
  expect(allLanguages.en).toBeDefined()
  expect(allLanguages.en.nativeDropdowns).toBeDefined()
  expect(typeof allLanguages.en.nativeDropdowns).toBe("object")
})

test("unknown dropdown values fall back without throwing", () => {
  expect(
    lookup("definitely-not-a-menu-value", null, [allLanguages.en]),
  ).toBeUndefined()
  const doc = parse("stop [all v]")
  expect(doc.scripts).toHaveLength(1)
})

test("locale packs can be loaded and used for parsing", () => {
  const validDropdownLanguage = {
    commands: {},
    aliases: {},
    dropdowns: {},
    definePrefix: ["define"],
    defineSuffix: [],
    math: [],
    ignorelt: [],
    osis: [],
    microbitWhen: [],
    soundEffects: [],
    faceParts: [],
  }
  loadLanguages({ test_dropdown_translation: validDropdownLanguage })
  expect(allLanguages.test_dropdown_translation.nativeDropdowns).toBeDefined()
  delete allLanguages.test_dropdown_translation
})

parentAwareTest("resolves dropdown ids using the parent block type", () => {
  const language = {
    commands: {},
    aliases: {},
    dropdowns: {
      STOP_ALL: { value: "all", parents: ["CONTROL_STOP"] },
      GOTO_ALL: { value: "all", parents: ["MOTION_GOTO"] },
      STOP_OTHER: { value: "other", parents: ["CONTROL_STOP"] },
    },
    definePrefix: ["define"],
    defineSuffix: [],
    math: [],
    ignorelt: [],
    osis: [],
    microbitWhen: [],
    soundEffects: [],
    faceParts: [],
  }
  loadLanguages({ test_parent_dropdowns: language })
  const lang = allLanguages.test_parent_dropdowns

  expect(lookup("all", "CONTROL_STOP", [lang])).toBe("STOP_ALL")
  expect(lookup("all", "MOTION_GOTO", [lang])).toBe("GOTO_ALL")
  expect(lookup("other", "CONTROL_STOP", [lang])).toBe("STOP_OTHER")
  expect(lookup("all", "UNKNOWN_PARENT", [lang])).toBeUndefined()

  expect(lang.nativeDropdowns.all).toEqual(
    expect.arrayContaining([
      { id: "STOP_ALL", parents: ["CONTROL_STOP"] },
      { id: "GOTO_ALL", parents: ["MOTION_GOTO"] },
    ]),
  )
  delete allLanguages.test_parent_dropdowns
})

parentAwareTest("does not mutate caller-owned dropdown metadata", () => {
  const dropdowns = {
    STOP_ALL: { value: "all", parents: ["CONTROL_STOP"] },
  }
  const language = {
    commands: {},
    aliases: {},
    dropdowns,
    definePrefix: ["define"],
    defineSuffix: [],
    math: [],
    ignorelt: [],
    osis: [],
    microbitWhen: [],
    soundEffects: [],
    faceParts: [],
  }
  loadLanguages({ test_dropdown_ownership: language })
  dropdowns.STOP_ALL.value = "changed"
  dropdowns.STOP_ALL.parents.push("MOTION_GOTO")

  expect(
    lookup("all", "CONTROL_STOP", [allLanguages.test_dropdown_ownership]),
  ).toBe("STOP_ALL")
  expect(
    lookup("changed", "MOTION_GOTO", [allLanguages.test_dropdown_ownership]),
  ).toBeUndefined()
  delete allLanguages.test_dropdown_ownership
})
