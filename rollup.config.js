import babel from "@rollup/plugin-babel"
import json from "@rollup/plugin-json"
import resolve from "@rollup/plugin-node-resolve"
import pkg from "./package.json" with { type: "json" }
import serve from "rollup-plugin-serve"
import license from "rollup-plugin-license"
import terser from "@rollup/plugin-terser"
import csso from "./locales-src/rollup-optimized-css-text.js"

let { buildTarget } = process.env

if (typeof buildTarget === "undefined") {
  console.log('buildTarget undefined - setting to "DEV"')
  buildTarget = "DEV"
}

console.log(`buildTarget: ${buildTarget}`)

const env = {
  dev: buildTarget === "DEV",
  prod: buildTarget === "PROD",
}

const bannerText = `
<%= pkg.name %> v<%= pkg.version %>
<%= pkg.homepage %>
<%= pkg.description %>

Copyright 2013–<%= moment().format('YYYY') %>, <%= pkg.author %>
@license <%= pkg.license %>
`.trim()

const commonPreBabelOperations = isLocale => [
  isLocale ? undefined : csso({ minify: env.prod }),
  isLocale ? json() : undefined,
]

const commonPostBabelOperations = isModule => [
  env.prod &&
    terser({
      format: {
        comments: false,
      },
      compress: {
        unsafe: true, // Safe to turn on in most cases. This just means String(a) becomes "" + a
        unsafe_arrows: isModule, // Safe to turn on, unless there is an empty ES5 class declaration
        unsafe_math: true, // Safe to turn on, floating point math error is minor
      },
    }),
  license({
    sourcemap: true,
    banner: bannerText,
  }),
]

// Browser bundles must never pull in Node built-ins. scratch-sandbox only
// imports node:* modules on the Node vm path (guarded by runtime checks),
// which never executes in the browser — so we stub them with no-op exports
// so the sandbox bundle still compiles.
const nodeBuiltinStub = {
  name: "stub-node-builtins",
  resolveId(id) {
    if (id.startsWith("node:")) {
      return `\0node-builtin:${id.slice(5)}`
    }
  },
  load(id) {
    if (id.startsWith("\0node-builtin:")) {
      return `export default {};
export const existsSync = () => false;
export const readFileSync = () => { throw new Error('readFileSync unavailable in browser'); };
export const createHash = async () => ({ update: () => {}, digest: async () => '' });`
    }
  },
}

// scratch-sandbox's iframe bootstrap assigns to globalThis.document, but in a
// real browser Window.document is getter-only and throws. Replace it with a
// guarded defineProperty so unsandboxed extensions can load in the demo.
const patchSandboxRealm = {
  name: "patch-sandbox-realm",
  transform(code, id) {
    if (!id.includes("scratch-sandbox")) {
      return null
    }
    if (id.includes("iframe.js")) {
      return code.replace(
        "globalThis.document = globalThis.__sbDocument;",
        'try{Object.defineProperty(globalThis,"document",{value:globalThis.__sbDocument,configurable:true,writable:true})}catch(e){}',
      )
    }
    if (id.includes("base.js")) {
      const audioStub = `
// Pizzicato rewrites Object.getPrototypeOf(Object.getPrototypeOf(gainNode)).connect,
// so give nodes a dedicated second-level prototype instead of Object.prototype.
const __sbAudioNodeBase = {
  connect() { return this },
  disconnect() { return this },
}
const __sbAudioNodeProto = Object.create(__sbAudioNodeBase)
class __sbAudioNodeStub {
  constructor() { Object.setPrototypeOf(this, __sbAudioNodeProto) }
  connect() { return this }
  disconnect() { return this }
}
class __sbAudioParamStub {
  constructor(value) { this.value = value }
  setValueAtTime() { return this }
  linearRampToValueAtTime() { return this }
  exponentialRampToValueAtTime() { return this }
  cancelScheduledValues() { return this }
}
class __sbAudioContextStub {
  constructor() {
    this.destination = new __sbAudioNodeStub()
    this.currentTime = 0
    this.sampleRate = 44100
    this.state = "running"
  }
  createGain() {
    const node = new __sbAudioNodeStub()
    node.gain = new __sbAudioParamStub(1)
    return node
  }
  createOscillator() {
    const node = new __sbAudioNodeStub()
    node.frequency = new __sbAudioParamStub(440)
    node.detune = new __sbAudioParamStub(0)
    node.start = () => {}
    node.stop = () => {}
    return node
  }
  createBiquadFilter() {
    const node = new __sbAudioNodeStub()
    node.frequency = new __sbAudioParamStub(350)
    node.Q = new __sbAudioParamStub(1)
    return node
  }
  createWaveShaper() { const node = new __sbAudioNodeStub(); node.curve = null; return node }
  createBufferSource() { const node = new __sbAudioNodeStub(); node.buffer = null; return node }
  createDynamicsCompressor() { return new __sbAudioNodeStub() }
  createConvolver() { return new __sbAudioNodeStub() }
  createBuffer(channels, length, rate) {
    return {
      numberOfChannels: channels,
      length: length,
      sampleRate: rate,
      getChannelData: () => new Float32Array(length),
    }
  }
  resume() { return Promise.resolve() }
  suspend() { return Promise.resolve() }
  close() { return Promise.resolve() }
}
`
      return code.replace(
        "const __sbRuntimeCore = {",
        audioStub +
          "const __sbRuntimeCore = {\n    audioEngine: { audioContext: new __sbAudioContextStub(), inputNode: new __sbAudioNodeStub() },",
      )
    }
    return null
  },
}

export default [
  {
    input: "browser.js",
    output: {
      file: pkg.main,
      format: "iife",
      name: "scratchblocks",
      sourcemap: env.prod,
    },
    plugins: [
      ...commonPreBabelOperations(),
      babel({ babelHelpers: "bundled" }),
      ...commonPostBabelOperations(),
      env.dev &&
        serve({
          contentBase: ".",
          port: 8000,
        }),
    ],
  },
  {
    input: "browser.es.js",
    output: {
      file: pkg.module,
      format: "esm",
      sourcemap: env.prod,
    },
    plugins: [
      ...commonPreBabelOperations(),
      // ESM bundle does not need Babel
      ...commonPostBabelOperations(true),
      env.dev &&
        serve({
          contentBase: ".",
          port: 8000,
        }),
    ],
  },
  {
    // scratch-sandbox browser bundle (pure-frontend extension parsing)
    input: "browser-sandbox.js",
    output: {
      exports: "named",
      file: "build/scratch-sandbox.js",
      format: "iife",
      name: "scratchSandbox",
      sourcemap: env.prod,
      // base.js dynamically imports node:crypto (never executed in browser);
      // inline it so the IIFE bundle stays a single file.
      inlineDynamicImports: true,
    },
    plugins: [resolve({ browser: true }), nodeBuiltinStub, patchSandboxRealm],
  },
  {
    input: "locales-src/translations.js",
    output: {
      exports: "named",
      file: "build/translations.js",
      format: "iife",
      name: "translations",
      sourcemap: false,
    },
    plugins: [
      ...commonPreBabelOperations(true),
      babel({ babelHelpers: "bundled" }),
      ...commonPostBabelOperations(),
    ],
  },
  {
    input: "locales-src/translations-es.js",
    output: {
      file: "build/translations-es.js",
      format: "esm",
      sourcemap: false,
    },
    plugins: [
      ...commonPreBabelOperations(true),
      ...commonPostBabelOperations(true),
    ],
  },
  {
    input: "locales-src/translations-all.js",
    output: {
      file: "build/translations-all.js",
      format: "iife",
      name: "translationsAll",
      sourcemap: false,
    },
    plugins: [
      ...commonPreBabelOperations(true),
      babel({ babelHelpers: "bundled" }),
      ...commonPostBabelOperations(),
    ],
  },
  {
    input: "locales-src/translations-all-es.js",
    output: {
      file: "build/translations-all-es.js",
      format: "esm",
      sourcemap: false,
    },
    plugins: [
      ...commonPreBabelOperations(true),
      ...commonPostBabelOperations(true),
    ],
  },
]
