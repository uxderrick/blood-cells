// Only explicitly shared playground properties travel in links.
const byId = id => document.getElementById(id)
const root = document.documentElement
const index = byId("index")
const browse = byId("browse")
const find = byId("query")
const searchButton = byId("open-search")
const pages = [...document.querySelectorAll("main > article")]
const links = [...index.querySelectorAll("a")]
const setup = byId("setup")
const contents = byId("contents")
let current, sections, highlights

function showIndex(open) {
  index.classList.toggle("open", open)
  browse.setAttribute("aria-expanded", String(open))
  if (open) {
    const active = index.querySelector("[aria-current]")
    active?.focus({preventScroll:true})
    active?.scrollIntoView({block:"nearest"})
  }
}
browse.onclick = () => showIndex(!index.classList.contains("open"))
document.addEventListener("pointerdown", event => {
  if (index.classList.contains("open") && !index.contains(event.target) && !browse.contains(event.target)) showIndex(false)
})
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && index.classList.contains("open")) {
    showIndex(false)
    browse.focus()
  }
})

const results = byId("matches")
const popup = results.parentElement
const mac = /Mac|iPhone|iPad/.test(navigator.platform)
document.querySelector(".find kbd").classList.toggle("mac", mac)
find.setAttribute("aria-keyshortcuts", mac ? "Meta+k" : "Control+k")
const normalise = text => text.toLowerCase().replace(/[\s_-]+/g, "")
const aliases = {
  button: "action cta", switch: "setting onoff", dialog: "modal popup",
  checkbox: "check", input: "textfield textentry", textarea: "multiline",
  "date-picker": "calendar", "combo-box": "autocomplete", select: "dropdown optionpicker",
  "searchable-select": "searchpicker", kbd: "keyboard shortcut", colour: "color palette",
  start: "install setup", menu: "commands", disclosure: "expand collapse", progress: "loading"
}
const entries = links.map(link => {
  const id = link.hash.slice(1)
  const source = byId(id)?.querySelector(".source")?.textContent || ""
  const api = source.match(/blood_cell\.([a-z_]+)/)?.[1]
  const names = (aliases[id] || "").split(" ").filter(Boolean)
  if (api) names.push(normalise(api))
  return {link, key:normalise(link.textContent), names, group:link.parentElement.querySelector("p").textContent}
})
const highlightRow = document.createElement("span")
highlightRow.className = "result-highlight"
highlightRow.setAttribute("aria-hidden","true")
const quietSearch = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)")
let glide
quietSearch.addEventListener("change", () => glide?.cancel())
let selected
let pointerPosition
results.addEventListener("pointerleave",()=>{pointerPosition=null})
function clearResults() {
  glide?.cancel()
  highlightRow.remove()
  popup.hidden = true
  find.setAttribute("aria-expanded", "false")
  find.removeAttribute("aria-activedescendant")
  selected = null
}
function closeSearch() {
  clearResults()
  searchButton.setAttribute("aria-expanded", "false")
  searchButton.querySelector("use").setAttribute("href", "#i-search")
  searchButton.setAttribute("aria-label", "Search")
}
function openSearch() {
  searchButton.setAttribute("aria-expanded", "true")
  searchButton.querySelector("use").setAttribute("href", "#i-close")
  searchButton.setAttribute("aria-label", "Close search")
  find.focus()
  find.select()
  if (popup.hidden) search()
}
searchButton.onmousedown = event => event.preventDefault()
searchButton.onclick = () => {
  if (popup.hidden) openSearch()
  else closeSearch()
}
function selectResult(option) {
  if (!option || selected === option) return
  // Measure the moving highlight before scrolling or redirecting a rapid selection.
  const from = selected && highlightRow.getBoundingClientRect().top
  glide?.cancel()
  selected?.setAttribute("aria-selected", "false")
  selected = option
  option.setAttribute("aria-selected", "true")
  find.setAttribute("aria-activedescendant", option.id)
  const top = option.getBoundingClientRect().top - popup.getBoundingClientRect().top
  if (top < 0) popup.scrollTop += top - 4
  else if (top + option.offsetHeight > popup.clientHeight) popup.scrollTop += top + option.offsetHeight - popup.clientHeight + 4
  option.prepend(highlightRow)
  if (from == null || quietSearch.matches) return
  const delta = from - highlightRow.getBoundingClientRect().top
  if (Math.abs(delta) < 1) return
  const limit = option.offsetHeight * 3
  const offset = Math.max(-limit, Math.min(limit, delta))
  glide = highlightRow.animate([
    {transform: "translateY(" + offset + "px)"},
    {transform: "translateY(0)"}
  ], {duration: 165, easing:"cubic-bezier(.22,.72,.22,1)"})
}
function search() {
  const term = normalise(find.value)
  function rank({key,names}) {
    if (!term || key === term) return 0
    if (key.startsWith(term)) return 1
    if (names.includes(term)) return 2
    if (key.includes(term)) return 3
    return names.some(name => name.startsWith(term)) ? 4 : 5
  }
  const matches = entries.filter(entry => rank(entry)<5).sort((a,b)=>rank(a)-rank(b))
  clearResults()
  results.replaceChildren(...matches.map(({link,group}) => {
    const option = document.createElement("div")
    option.id = "result-" + link.hash.slice(1)
    option.setAttribute("role", "option")
    const title = document.createElement("span")
    title.textContent = link.textContent
    const category = document.createElement("small")
    category.textContent = group
    option.append(title,category)
    option.onpointermove = event => {
      if (event.pointerType === "touch") return
      if (pointerPosition?.x === event.clientX && pointerPosition.y === event.clientY) return
      pointerPosition = {x:event.clientX,y:event.clientY}
      selectResult(option)
    }
    option.onclick = () => {
      find.value = ""
      closeSearch()
      link.click()
    }
    return option
  }))
  popup.hidden = false
  find.setAttribute("aria-expanded", "true")
  popup.lastElementChild.textContent = matches.length ? "" : "No matching pages."
  popup.scrollTop = 0
  if (term) selectResult(results.firstElementChild)
}
document.querySelector(".find").addEventListener("click", event => {
  if (!popup.contains(event.target) && event.target !== find) find.focus()
})
find.oninput = search
find.onfocus = () => {
  showIndex(false)
  search()
}
find.onclick = () => { if (popup.hidden) search() }
find.onblur = event => {
  if (event.relatedTarget !== searchButton) closeSearch()
}
results.onmousedown = event => event.preventDefault()
find.onkeydown = event => {
  if (event.isComposing) return
  if (["PageUp","PageDown"].includes(event.key) && !popup.hidden) {
    event.preventDefault()
    const options = [...results.children]
    const step = Math.max(1,Math.floor(popup.clientHeight/(options[0]?.offsetHeight || 1))-1)
    const next = options.indexOf(selected) + (event.key==="PageDown" ? step : -step)
    selectResult(options[Math.max(0,Math.min(next,options.length-1))])
  } else if (event.key === "Escape") {
    event.preventDefault()
    find.value = ""
    closeSearch()
    if (searchButton.offsetWidth) searchButton.focus()
    else if (searchOrigin?.isConnected && searchOrigin!==document.body) searchOrigin.focus({preventScroll:true})
    else find.blur()
    searchOrigin=null
  } else if (event.key === "Enter" && selected) {
    event.preventDefault()
    selected.click()
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault()
    if (popup.hidden) search()
    selectResult(event.key === "ArrowDown" ? selected?.nextElementSibling || results.firstElementChild
      : selected?.previousElementSibling || results.lastElementChild)
  }
}
let searchOrigin
document.addEventListener("keydown", event => {
  if (event.isComposing || document.querySelector(":modal")) return
  const slash = event.key === "/" && !event.altKey && !event.ctrlKey && !event.metaKey &&
    !event.target.closest("input,textarea,select,[contenteditable]")
  if (slash || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
    if (document.activeElement !== find) searchOrigin = document.activeElement
    event.preventDefault()
    openSearch()
  }
})

let activeSection
function highlight() {
  const offset = parseFloat(getComputedStyle(root).scrollPaddingBlockStart) + 2
  const near = sections.findLastIndex(section => section.getBoundingClientRect().top <= offset)
  const bottom = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2
  const active = bottom ? sections.length - 1 : Math.max(0, near)
  if (activeSection === highlights[active]) return
  activeSection?.removeAttribute("aria-current")
  activeSection = highlights[active]
  activeSection?.setAttribute("aria-current", "location")
}

function navigate(focus) {
  const key = location.hash.slice(1).split("?")[0]
  const aliases = {tables:"table", buttons:"button", fields:"form", choices:"checkbox-group", dropdowns:"searchable-select", cards:"card"}
  const target = byId(Object.hasOwn(aliases,key) ? aliases[key] : key)
  const owner = key === "main" ? current : target?.closest("article") || pages.find(page => key === page.id + "-installation")
  const page = owner || byId("overview")
  if (page !== current) {
    current = page
    for (const article of pages) article.hidden = article !== page
    for (const link of links) {
      if (link.hash === "#" + page.id) link.setAttribute("aria-current", "page")
      else link.removeAttribute("aria-current")
    }
    const start = page.id === "start"
    const after = page.querySelector(start ? "#workspace" : ".example")
    after.after(setup)
    setup.querySelector("h2").textContent = start ? "Add the package" : "Installation"
    setup.dataset.jump = setup.querySelector("h2").textContent
    document.title = start ? "Installation · Blood Cell" : page.id === "overview" ? "Blood Cell" : page.querySelector("h1").textContent + " · Blood Cell"
    sections = [...page.querySelectorAll("[data-jump]")]
    highlights = sections.map(section => {
      const link = document.createElement("a")
      link.href = "#" + (section === setup ? page.id + "-installation" : section.id)
      link.textContent = section.id === "typography-example" ? "Tabular figures" : section.dataset.jump
      link.className = section.classList.contains("variant") ? "sub" : ""
      return link
    })
    contents.replaceChildren(contents.firstElementChild, ...highlights)
    const active = index.querySelector("[aria-current]")
    if (page.id === "overview") index.scrollTop = 0
    if (active && index.clientHeight) {
      const top = active.getBoundingClientRect().top - index.getBoundingClientRect().top
      if (top < 0 || top + active.offsetHeight > index.clientHeight) index.scrollTop += top - index.clientHeight / 2
    }
  }
  showIndex(false)
  const destination = key === page.id + "-installation" ? setup : target
  if (destination && destination !== page && destination.id !== "main") destination.scrollIntoView({block: "start"})
  else window.scrollTo(0, 0)
  if (focus) {
    const heading = (destination?.id !== "main" && destination?.querySelector("h1,h2,h3")) || page.querySelector("h1")
    heading.tabIndex = -1
    heading.focus({preventScroll:true})
  }
  highlight()
}

index.addEventListener("click", event => {
  const link = event.target.closest("a")
  if (!link) return
  find.value = ""
  closeSearch()
  if (link.hash === location.hash) navigate(true)
})
window.addEventListener("hashchange", () => navigate(true))
window.addEventListener("scroll", highlight, {passive: true})
window.addEventListener("resize", highlight)
const dark = matchMedia("(prefers-color-scheme: dark)")
function selectedTheme() {
  const mode = byId("theme").querySelector(":checked").value
  // Resolve System here so device changes use the same transition as clicks.
  const device = dark.matches ? "dark" : "light"
  return mode === "auto" ? device : mode
}
function setMode() {
  root.dataset.cell = selectedTheme()
  for (const example of document.querySelectorAll(".example")) setIcon(example)
}
function previewTheme(example) {
  const theme = example.querySelector(".stage").dataset.cell
  return theme === "inherit" ? root.dataset.cell : theme
}
function setIcon(example) {
  const isDark = previewTheme(example) === "dark"
  example.querySelector(".invert").dataset.nextTheme = isDark ? "light" : "dark"
}
let themeTimer, themeWave
const instantTheme = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)")
function changeTheme(reset = false) {
  function apply() {
    if (reset) for (const stage of document.querySelectorAll(".stage")) stage.dataset.cell = "inherit"
    root.classList.add("changing-theme")
    clearTimeout(themeTimer)
    themeTimer = setTimeout(() => root.classList.remove("changing-theme"), 380)
    setMode()
  }
  const interrupted = !!themeWave
  themeWave?.skipTransition()
  if (interrupted || instantTheme.matches || document.hidden || !document.startViewTransition ||
      !CSS.registerProperty || selectedTheme() === root.dataset.cell) {
    apply()
    return
  }
  const icon = byId("theme").querySelector(":checked").getBoundingClientRect()
  const x = icon.left + icon.width / 2, y = icon.top + icon.height / 2
  const reach = Math.hypot(Math.max(x, innerWidth-x), innerHeight-y)
  root.style.setProperty("--pulse-origin", x+"px "+y+"px")
  root.style.setProperty("--pulse-end", reach+"px")
  const veins = document.createElement("div")
  veins.className = "theme-veins"
  veins.setAttribute("aria-hidden","true")
  veins.append(byId("theme-branches").content.cloneNode(true))
  const branches = veins.firstElementChild
  branches.style.width = x+"px"
  branches.style.height = innerHeight-y+"px"
  const wave = document.startViewTransition(() => {
    apply()
    document.body.append(veins)
  })
  themeWave = wave
  wave.finished.finally(() => {
    veins.remove()
    themeWave = null
    root.style.removeProperty("--pulse-origin")
    root.style.removeProperty("--pulse-end")
  })
}
instantTheme.addEventListener("change", () => themeWave?.skipTransition())
byId("theme").onchange = () => changeTheme(true)
dark.addEventListener("change", () => {
  if (byId("theme").querySelector("[value=auto]").checked) changeTheme()
})

function setMethod(method) {
  for (const button of setup.querySelectorAll("[data-method]")) {
    button.setAttribute("aria-pressed", String(button.dataset.method === method))
  }
  for (const block of setup.querySelectorAll("[data-step]")) block.hidden = block.dataset.step !== method
  setup.querySelector(".instruction").innerHTML = method === "command"
    ? 'Run in <code>app/</code> with <code>library/</code> beside it in the <a href="#start">same workspace</a>.'
    : 'Add this entry to <code>deps</code> in <code>app/package.blood</code>. See <a href="#start">workspace setup</a>.'
}

let notice
const confirmations = new WeakMap()
async function copy(text,control,message = "Copied") {
  const status = byId("feedback")
  try {
    await navigator.clipboard.writeText(text)
    status.textContent = message
  } catch {
    control?.classList.remove("confirmed")
    // A local file may not have clipboard permission.
    const dialog = document.createElement("dialog")
    dialog.className = "fallback"
    dialog.setAttribute("aria-label", "Copy text")
    dialog.innerHTML = '<label>Copy the selected text<textarea rows="9" readonly></textarea></label><button class="tool">Done</button>'
    const field = dialog.querySelector("textarea")
    field.value = text
    dialog.querySelector("button").onclick = () => dialog.close()
    dialog.onclose = () => dialog.remove()
    document.body.append(dialog)
    dialog.showModal()
    field.select()
    return
  }
  const icon = control?.querySelector("use")
  if (icon) {
    if (!icon.nextElementSibling) {
      const check = icon.cloneNode(false)
      check.setAttribute("href","#i-check")
      icon.after(check)
      icon.parentElement.classList.add("copy-feedback")
    }
    clearTimeout(confirmations.get(control))
    control.classList.add("confirmed")
    const timer = setTimeout(()=>{
      control.classList.remove("confirmed")
      confirmations.delete(control)
    },1450)
    confirmations.set(control,timer)
  }
  clearTimeout(notice)
  notice = setTimeout(() => { status.textContent = "" }, 1600)
}

const typePage = byId("typography")
const typeLayout = matchMedia("(min-width: 48rem)")
const specimens = [...typePage.querySelectorAll(".specimen")]
const testText = byId("try-type")
for (const item of specimens) {
  const sample = item.querySelector("[data-cell-type]")
  const initial = sample.textContent
  item.querySelector(".tool").onclick = event => copy('data-cell-type="' + sample.dataset.cellType + '"',event.currentTarget)
  testText.addEventListener("input", () => { sample.textContent = testText.value.trim() ? testText.value : initial })
}
function showScale(layout) {
  for (const button of typePage.querySelectorAll("[data-layout]")) {
    button.setAttribute("aria-pressed", String(button.dataset.layout === layout))
  }
  for (const item of specimens) {
    const [size, line] = item.querySelectorAll("[data-regular]")
    const sample = item.querySelector("[data-cell-type]")
    sample.style.fontSize = size.dataset[layout] / 16 + "rem"
    sample.style.lineHeight = line.dataset[layout] / size.dataset[layout]
  }
  typePage.dataset.scale = layout
}
const followWidth = () => showScale(typeLayout.matches ? "regular" : "compact")
typeLayout.addEventListener("change", followWidth)
followWidth()
for (const button of typePage.querySelectorAll("[data-layout]")) {
  button.onclick = () => showScale(button.dataset.layout)
}

for (const example of document.querySelectorAll(".example")) {
  const stage = example.querySelector(".stage")
  const code = example.querySelector(".source")
  const toggle = example.querySelector(".invert")
  code.hidden = true
  toggle.onclick = () => {
    stage.dataset.cell = toggle.dataset.nextTheme
    setIcon(example)
  }
  example.querySelector(".copy").onclick = event => copy(code.textContent,event.currentTarget)
  // Play is appended after the guide initializes. Keep the view list live.
  const buttons = example.querySelector(".segment").children
  for (const button of buttons) button.onclick = () => {
    const reading = button.dataset.view === "code"
    if (example.classList.contains("playing")) {
      stage.after(code)
      example.classList.remove("playing")
      example.querySelector(".adjustments").hidden = true
    }
    stage.inert = reading
    code.hidden = !reading
    toggle.disabled = reading
    if (reading && !code.querySelector("span")) colourCode(code.querySelector("code"))
    for (const option of buttons) option.setAttribute("aria-pressed", String(option === button))
    highlight()
  }
}
for (const option of setup.querySelectorAll("[data-method]")) option.onclick = () => setMethod(option.dataset.method)
const setupCode = () => setup.querySelector("[data-step]:not([hidden]) code").textContent
setup.querySelector(".copy").onclick = event => copy(setupCode(),event.currentTarget)
setup.querySelector(".prompt").onclick = event => {
  const label = current.querySelector("h1").textContent
  const sample = current.querySelector(".source")?.textContent || byId("overview").querySelector(".source").textContent
  const tip = current.querySelector("[data-jump=Usage] p")?.textContent || ""
  copy("Build the " + label + " example in Blood Cell. Check the installed API and reuse the page theme. " +
    "If needed, add the library from the sibling workspace folder.\n\n" + setupCode() + "\n\n" +
    sample + "\n\n" + tip + " Check keyboard use and the result in both themes.",event.currentTarget)
}

function report(source, message) {
  source.closest(".stage").querySelector("output").textContent = message
}
// Only the latest change should confirm, even if the user toggles again mid-save.
function setupNotificationPreference(setting, checkedControl, fail, sync) {
  const stage = setting.closest(".stage")
  let saved = setting.checked
  let timer

  function clearFeedback() {
    clearTimeout(timer)
    delete stage.dataset.result
    report(setting, "")
  }

  function save() {
    clearTimeout(timer)
    stage.dataset.result = "saving"
    report(setting, "Saving…")
    fail.disabled = true
    timer = setTimeout(() => {
      fail.disabled = false
      if (setting.hasAttribute("data-fail-next")) {
        stage.dataset.result = "error"
        setting.checked = saved
        fail.checked = false
        sync()
        report(setting, "Couldn’t save. Try again.")
        return
      }
      saved = setting.checked
      stage.dataset.result = "success"
      report(setting, "Saved")
      timer = setTimeout(clearFeedback, 1800)
    }, 900)
  }

  setting.addEventListener("change", save)
  checkedControl.addEventListener("change", save)
  return () => {
    clearFeedback()
    fail.disabled = false
    saved = setting.checked
  }
}

// Simulate availability locally. No username leaves the preview.
function setupUsernameCheck() {
  const field = byId("username")
  const note = byId("username-note")
  const hint = note.textContent
  const taken = new Set(["alex", "admin", "blood", "derrick", "jane", "john", "test", "username"])
  let timer
  note.setAttribute("role", "status")
  note.setAttribute("aria-atomic", "true")
  field.spellcheck = false
  field.autocapitalize = "none"

  function show(state, message) {
    if (state === "checking") field.setAttribute("aria-busy", "true")
    else field.removeAttribute("aria-busy")
    if (state === "error") field.setAttribute("aria-invalid", "true")
    else field.removeAttribute("aria-invalid")
    field.setCustomValidity(state === "error" ? message : "")
    note.dataset.state = state
    if (note.textContent !== message) note.textContent = message
  }

  function check(event) {
    clearTimeout(timer)
    const name = field.value
    if (!name || event.isComposing) return show("idle", hint)
    if (field.validity.patternMismatch || name.length < field.minLength) {
      const message = field.validity.patternMismatch
        ? "Use letters, numbers or underscores."
        : "Use at least 3 characters."
      show("idle", hint)
      timer = setTimeout(() => show("error", message), 400)
      return
    }
    show("checking", "Checking availability…")
    timer = setTimeout(() => {
      if (taken.has(name.toLowerCase())) show("error", "Username taken. Try another.")
      else show("available", "Username available")
    }, 950)
  }

  field.addEventListener("input", check)
  field.addEventListener("compositionend", check)
}
setupUsernameCheck()

// The guide simulates a request. Editing the example cancels any pending result.
const saveChanges = byId("save-changes")
const saveStage = saveChanges.closest(".stage")
let saveTimer
function finishSave(message, result = "") {
  clearTimeout(saveTimer)
  saveStage.dataset.result = result
  saveChanges.disabled = false
  saveChanges.removeAttribute("aria-busy")
  report(saveChanges, message)
}
saveStage.addEventListener("examplechange", () => finishSave(""))
saveChanges.addEventListener("click", event => {
  if (saveChanges.disabled) return
  const keyboard = event.detail === 0 && document.activeElement === saveChanges
  const fail = saveChanges.hasAttribute("data-fail-next")
  saveStage.dataset.result = ""
  saveChanges.setAttribute("aria-busy", "true")
  saveChanges.disabled = true
  report(saveChanges, "Saving…")
  saveTimer = setTimeout(() => {
    if (fail) {
      const control = byId("fail-next-save")
      control.checked = false
      control.dispatchEvent(new Event("input"))
      finishSave("Save failed. Try again.", "error")
    } else finishSave("Changes saved", "success")
    if (keyboard && document.activeElement === document.body && current.id === "button") {
      saveChanges.focus({preventScroll:true})
    }
  }, 1200)
})

for (const id of ["button", "colour", "alert"]) {
  byId(id).addEventListener("click", event => {
    const button = event.target.closest(".stage [data-cell-action]")
    if (button && !event.defaultPrevented && !button.closest("[data-guide-actions]") && button !== saveChanges) report(button, "You pressed “" + (button.getAttribute("aria-label") || button.textContent) + "”.")
  })
}
{
  const form = byId("settings")
  form.addEventListener("reset", () => report(form, "Defaults restored."))
  form.addEventListener("submit", event => {
    event.preventDefault()
    const values = new FormData(form)
    report(form, "Saved “" + values.get("project") + "” · " + byId("visibility").selectedOptions[0].textContent +
      " · Summary " + (values.has("activity") ? "on" : "off"))
  })
}
byId("menu-draft").addEventListener("reset", event => {
  report(event.target, "Original title restored.")
  queueMicrotask(() => byId("menu-draft-title").dispatchEvent(new Event("change",{bubbles:true})))
})
byId("menu-draft-title").addEventListener("input", event => report(event.target, ""))
byId("menu-draft").onsubmit = event => event.preventDefault()
byId("menu-draft").addEventListener("click", event => {
  const command = event.target.closest("[data-cell-command]")
  if (!command || command.type === "reset" || event.defaultPrevented) return
  const title = byId("menu-draft-title")
  title.value = command.value === "duplicate" ? title.value + " copy" : ""
  report(title, command.value === "duplicate" ? "Name the new copy." : "Title cleared.")
  title.dispatchEvent(new Event("change",{bubbles:true}))
  requestAnimationFrame(() => { title.focus(); title.select() })
})

byId("sort-estimate").addEventListener("submit", event => {
  event.preventDefault()
  const button = event.submitter
  if (button?.name !== "sort") return
  const table = button.closest("table")
  const column = button.closest("th").cellIndex
  const [key, order] = button.value.split(":")
  const sign = order === "asc" ? 1 : -1
  const body = table.tBodies[0]
  const value = row => row.cells[column].textContent
  const compare = key === "item"
    ? (a, b) => a.localeCompare(b)
    : (a, b) => Number(a.replaceAll(",", "")) - Number(b.replaceAll(",", ""))
  const rows = [...body.rows].sort((a, b) => sign * compare(value(a), value(b)))
  body.append(...rows)
  for (const item of table.querySelectorAll("th button[name=sort]")) {
    const active = item === button
    const cell = item.closest("th")
    cell.removeAttribute("aria-sort")
    if (active) cell.setAttribute("aria-sort", sign === 1 ? "ascending" : "descending")
    item.value = item.value.split(":")[0] + (active && sign === 1 ? ":desc" : ":asc")
  }
  report(table, "Sorted by " + key + (sign === 1 ? " in ascending order." : " in descending order."))
})
const projects = byId("table-example")
projects.addEventListener("click", event => {
  const command = event.target.closest("[data-cell-command]")
  if (!command) return
  const target = command.closest("tr").querySelector("[data-cell-row-check]")
  for (const item of projects.querySelectorAll("[data-cell-row-check]")) {
    if (command.value === "only" ? item.checked !== (target === item) : target === item) item.click()
  }
})
projects.addEventListener("change", () => {
  const count = projects.querySelectorAll("[data-cell-row-check]:checked").length
  report(projects.querySelector("table"), count + (count === 1 ? " project selected" : " projects selected"))
})

const draft = byId("draft")
draft.addEventListener("input", () => draft.setCustomValidity(""))
byId("rename-form").addEventListener("reset", () => draft.setCustomValidity(""))
byId("rename-form").addEventListener("submit", event => {
  event.preventDefault()
  const name = draft.value.trim()
  const taken = name.toLowerCase() === "studio notes"
  if (name.length < 3 || taken) {
    draft.setCustomValidity(taken ? "Studio notes is already in use." : "Use at least three characters.")
    draft.reportValidity()
    return
  }
  draft.defaultValue = draft.value = name
  draft.dispatchEvent(new Event("rename"))
  byId("dialog").querySelector("[data-cell-row] > [data-cell-type=title]").textContent = name
  const dialog = draft.closest("dialog")
  if (dialog.matches(":modal")) dialog.close()
  report(event.target, "Name changed to “" + name + "”.")
})

setMode()
setMethod("command")
colourCode(byId("workspace").querySelector("pre code"))
root.classList.add("ready")
navigate(false)
