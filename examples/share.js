// Only encode the property controls. The preview may also contain unrelated form entries.
const sharePlayground = (() => {
  const destinations = new Map()

  function restore() {
    const [id, query] = location.hash.slice(1).split("?")
    if (!query) return
    const params = new URLSearchParams(query)
    if (!params.has("play")) return
    const open = destinations.get(id)
    if (!open || !open(params)) {
      clearTimeout(notice)
      byId("feedback").textContent = "This playground link is incomplete or out of date."
      notice = setTimeout(() => { byId("feedback").textContent = "" }, 4000)
    }
  }

  function decode(control, value) {
    if (value === null) return null
    if (control.type === "checkbox") return value === "1" ? true : value === "0" ? false : null
    if (control.tagName === "SELECT") {
      return Array.from(control.options).some(option => option.value === value && !option.disabled) ? value : null
    }
    if (control.type === "date" || control.type === "number") {
      const probe = control.cloneNode()
      probe.value = value
      return probe.value === value ? value : null
    }
    if (control.tagName === "TEXTAREA") return value.length <= control.maxLength ? value : null
    return (control.hasAttribute("data-allow-empty") || value.trim()) && value.length <= control.maxLength && !/[\r\n]/.test(value) ? value : null
  }

  window.addEventListener("hashchange", restore)
  document.addEventListener("DOMContentLoaded", restore)

  return function register(example, bindings, apply) {
    const share = example.querySelector(".share")
    share.onclick = () => {
      const theme = previewTheme(example)
      const params = new URLSearchParams({play:"1", theme})
      for (const {control, property, initial} of bindings) {
        const value = control[property]
        params.set(control.name, property === "checked" ? Number(value) : value.trim() || control.hasAttribute("data-allow-empty") ? value : initial)
      }
      const url = new URL(location.protocol === "file:" ? "guide.html" : "./", location.href)
      url.hash = example.id + "?" + params
      copy(url.href, share, "Playground link copied")
    }

    destinations.set(example.id, params => {
      const theme = params.get("theme")
      if (params.get("play") !== "1" || !["dark", "light"].includes(theme)) return false
      // Links created before the failure control always simulated success.
      if (["button-save", "switch-notifications", "form-example"].includes(example.id) && !params.has("fail")) params.set("fail", "0")
      if (example.id === "empty-state-filter" && !params.has("checked")) params.set("checked", "1")
      if (example.id === "empty-state-example" && params.size === 4 &&
          params.has("empty-state-example-edit-0") && params.has("empty-state-example-edit-1")) {
        // Older links only configured the title and description.
        for (const {control, property, initial} of bindings.slice(2)) {
          params.set(control.name, property === "checked" ? "0" : initial)
        }
        params.set("empty-icon", "None")
        params.set("show-description", "1")
      }
      for (const {control, property, initial, optional} of bindings) {
        if (optional && !params.has(control.name)) params.set(control.name, property === "checked" ? Number(initial) : initial)
      }
      if (params.size !== bindings.length + 2) return false
      const values = new Map()
      for (const {control} of bindings) {
        const value = decode(control, params.get(control.name))
        if (value === null) return false
        values.set(control.name, value)
      }
      example.querySelector(".stage").dataset.cell = theme
      setIcon(example)
      apply(values)
      example.scrollIntoView({block:"start"})
      return true
    })
  }
})()
