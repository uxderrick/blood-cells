// Leave the original line breaks in the text so copying never includes the gutter.
function colourCode(code) {
  if (code.classList.contains("highlighted")) return

  const result = document.createDocumentFragment()
  const token = /\/\/.*|\/\*|"""|"|[a-zA-Z_]\w*|0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?[\d_]+)?|\s+|./suy
  const quoted = /\\.|"""|"|\$\{|\$[a-zA-Z_]\w*|[^"\\$]+|./suy
  const comment = /.*?\*\/|.+/suy
  const keyword = /^(let|mut|move|fn|pub|priv|struct|enum|impl|namespace|use|if|else|match|is|for|in|while|loop|break|continue|return|fails|provide|test|assert)$/
  const type = /^(?:[A-Z]\w*|str|bool|[uif]\d+)$/

  let quote = ""
  let inComment = false
  const interpolation = []

  for (const line of code.textContent.split(/(\r\n?|\n)/)) {
    if (/^[\r\n]/.test(line)) {
      result.append(line)
      continue
    }
    const number = document.createElement("span")
    number.className = "code-number"
    number.setAttribute("aria-hidden", "true")
    result.append(number)

    let index = 0
    while (index < line.length) {
      const pattern = inComment ? comment : quote ? quoted : token
      pattern.lastIndex = index
      const value = pattern.exec(line)[0]
      index = pattern.lastIndex

      let kind
      if (inComment) {
        kind = "comment"
        inComment = !value.endsWith("*/")
      } else if (quote) {
        kind = "string"
        if (value === quote) quote = ""
        else if (value.startsWith("\\") || value.startsWith("$")) {
          kind = "escape"
          if (value === "${") {
            interpolation.push(quote)
            quote = ""
          }
        }
      } else if (value.startsWith("//") || value === "/*") {
        kind = "comment"
        inComment = value === "/*"
      } else if (value.startsWith('"')) {
        quote = value
        kind = "string"
      } else if (interpolation.length && value === "{") {
        interpolation.push("")
      } else if (interpolation.length && value === "}") {
        quote = interpolation.pop()
        if (quote) kind = "escape"
      } else if (keyword.test(value)) kind = "keyword"
      else if (type.test(value)) kind = "type"
      else if (/^\d|^(true|false)$/.test(value)) kind = "value"
      else if (/^[=+*/%<>!&|?-]$/.test(value)) kind = "operator"
      else if (/^\w/.test(value) && line[index] === "(") kind = "function"

      if (kind) {
        const span = document.createElement("span")
        span.dataset.code = kind
        span.textContent = value
        result.append(span)
      } else result.append(value)
    }
  }

  code.replaceChildren(result)
  code.classList.add("highlighted")
  const pre = code.closest("pre")
  if (pre && !pre.hasAttribute("tabindex")) pre.tabIndex = 0
}
