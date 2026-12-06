// Adapted from the matrix cases in scratchblocks-plus. Plus has no dedicated
// matrix test file; these cases are derived from its parser behaviour
// (syntax/syntax.js pReporter -> Matrix) and verified against the plus repo.
import { parse } from "../syntax/index.js"

function inputOf(source) {
  const block = parse(source).scripts[0].blocks[0]
  return block.children.find(child => child.isInput)
}

test("parses a 2x2 boolean matrix from ({...} v)", () => {
  const input = inputOf("({10,01} v)")

  expect(input.shape).toBe("number-dropdown")
  expect(input.value.isMatrix).toBe(true)
  expect(input.value.rows).toEqual([
    [true, false],
    [false, true],
  ])
  expect(input.value.stringify()).toBe("{10,01}")
})

test("parses a single-column matrix", () => {
  const input = inputOf("({1,0,1} v)")

  expect(input.value.isMatrix).toBe(true)
  expect(input.value.rows).toEqual([[true], [false], [true]])
})

test("pads short matrix rows with false", () => {
  const input = inputOf("({101,1} v)")

  expect(input.value.rows).toEqual([
    [true, false, true],
    [true, false, false],
  ])
})

test("treats non-binary digits as false", () => {
  const input = inputOf("({abc} v)")

  expect(input.value.rows).toEqual([[false, false, false]])
  expect(input.value.stringify()).toBe("{000}")
})

test("stringifies matrices back to scratchblocks text", () => {
  expect(parse("({10,01} v)").stringify()).toBe("({10,\n  01} v)")
  expect(parse("say ({101,010} v)").stringify()).toBe(
    "say ({101,\n      010} v)",
  )
})

test("leaves ordinary rings and reporters alone", () => {
  const ring = parse("({stamp} :: grey ring)").scripts[0].blocks[0]
  expect(ring.info.shape).toBe("ring")
  expect(ring.children.some(child => child.value?.isMatrix)).toBe(false)

  const reporter = parse("(answer)").scripts[0].blocks[0]
  expect(reporter.children.some(child => child.value?.isMatrix)).toBe(false)
})
