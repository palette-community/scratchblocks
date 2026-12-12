/* eslint-disable no-var, prefer-arrow-callback, curly */
// Browser-only helpers for the demo page: CodeMirror fallback + extension
// loading through our scratch-sandbox bundle.
;(function () {
  "use strict"

  if (!window.CodeMirror) {
    window.CodeMirror = function (element, options) {
      var textarea = document.createElement("textarea")
      textarea.spellcheck = false
      textarea.value = (options && options.value) || ""
      textarea.style.width = "100%"
      textarea.style.height = "100%"
      textarea.style.boxSizing = "border-box"
      element.appendChild(textarea)

      var listeners = {}
      return {
        getValue: function () {
          return textarea.value
        },
        setValue: function (value) {
          textarea.value = value
          if (listeners.change) listeners.change()
        },
        setSize: function () {},
        on: function (name, fn) {
          if (name === "change") {
            listeners.change = fn
            textarea.addEventListener("input", fn)
          }
        },
      }
    }
  }

  function blockCount(snapshot) {
    return ((snapshot && snapshot.blocks) || []).filter(function (block) {
      return block && !block.hidden && block.opcode
    }).length
  }

  function toResult(result) {
    if (!result || result.ok === false) {
      var error = result && result.errors && result.errors[0]
      var message =
        (error && error.message) || (error && String(error)) || "unknown error"
      var warnings = (result && result.warnings) || []
      if (warnings.length) {
        message +=
          " | warnings: " +
          warnings
            .map(function (warning) {
              return typeof warning === "string"
                ? warning
                : warning.message || String(warning)
            })
            .join("; ")
      }
      throw new Error("Extension failed to parse: " + message)
    }
    var snapshot = result.descriptor || result
    return {
      id: result.extensionId,
      name: (snapshot.info && snapshot.info.name) || result.extensionId,
      localizedNames: snapshot.nameI18n || {},
      blockCount: blockCount(snapshot),
      warnings: (result.warnings || []).map(function (warning) {
        return typeof warning === "string"
          ? warning
          : warning.message || String(warning)
      }),
    }
  }

  window.scratchblocksExtensionLoader = {
    MAX_SOURCE_BYTES: 5 * 1024 * 1024,

    loadSource: function (source, _scratchblocks, options) {
      if (
        !window.scratchSandbox ||
        typeof window.scratchSandbox.loadExtension !== "function"
      ) {
        return Promise.reject(new Error("scratch-sandbox bundle is not loaded"))
      }
      var baseOptions = {
        url: options && options.url ? options.url : null,
        timeoutMs: 15000,
      }
      var parse = function (extra) {
        return window.scratchSandbox
          .loadExtension(source, { ...baseOptions, ...(extra || {}) })
          .then(toResult)
      }
      return parse().catch(function (error) {
        // Some valid TurboWarp extensions only register when a document or the
        // unsandboxed flag is available. Retry once with both enabled before
        // giving up, and keep the original error if that also fails.
        if (
          !/did not call Scratch\.extensions\.register/.test(
            String(error && error.message),
          )
        ) {
          throw error
        }
        return parse({ allowDocument: true, unsandboxed: true })
      })
    },

    loadURL: function (url, _scratchblocks, options) {
      return fetch(url)
        .then(function (response) {
          if (!response.ok)
            throw new Error("HTTP " + response.status + " while loading " + url)
          return response.text()
        })
        .then(function (source) {
          return window.scratchblocksExtensionLoader.loadSource(
            source,
            _scratchblocks,
            {
              url: url,
              allowDynamicCode: options && options.allowDynamicCode,
            },
          )
        })
    },
  }
})()
