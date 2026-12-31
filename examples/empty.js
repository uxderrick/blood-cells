// Use the same Blood-generated marks and controls as the initial preview.
function emptyPlayground({sample, panel, entry, picker, track, quoted}) {
  const empty = sample.querySelector("[data-cell-empty]")
  const heading = empty.querySelector("strong")
  const note = empty.querySelector("[data-cell-note]")
  const row = empty.querySelector("[data-cell-row]")
  const buttons = [...row.querySelectorAll("button")]
  const title = entry("Title", heading.textContent)
  const description = entry("Description", note.textContent)
  const labels = buttons.map((button, index) => entry(index ? "Secondary label" : "Primary label", button.textContent))
  const icon = picker("empty-icon")
  const align = picker("empty-align")
  const marks = byId("empty-marks").content.querySelectorAll("svg")
  const [details, ...actions] = ["description", "primary", "secondary"].map(name => {
    const box = byId("show-" + name)
    panel.append(box.closest("label").parentElement)
    return track(box)
  })
  const value = field => field.value.trim() ? field.value : field.defaultValue
  for (const field of [title, description, ...labels]) field.defaultValue = field.value

  return changed => {
    const ranges = []
    let text = "blood_cell.empty_state(\n"
    function add(control, token) {
      if (changed === control) ranges.push([text.length, text.length + token.length])
      text += token
    }
    heading.textContent = value(title)
    note.hidden = description.disabled = !details.checked
    note.textContent = value(description)
    empty.toggleAttribute("data-cell-start", align.value === "Start")
    empty.querySelector("svg")?.remove()
    if (icon.selectedIndex > 0) empty.prepend(marks[icon.selectedIndex - 1].cloneNode(true))

    text += "    title: "
    add(title, quoted(heading.textContent))
    text += ",\n    description: "
    add(changed === details ? details : description, quoted(note.hidden ? "" : note.textContent))
    text += ",\n    icon: ."
    add(icon, icon.value)
    text += ", align: ."
    add(align, align.value)
    text += ",\n    actions: ["
    const start = text.length - 1
    let count = 0
    buttons.forEach((button, i) => {
      button.hidden = labels[i].disabled = !actions[i].checked
      button.querySelector("span").textContent = value(labels[i])
      if (button.hidden) return
      if (count++) text += ","
      text += "\n        blood_cell.action(label: "
      add(labels[i], quoted(button.textContent))
      text += i ? ", look: .Secondary)" : ")"
    })
    row.hidden = count === 0
    text += count ? "\n    ]" : "]"
    if (actions.includes(changed)) ranges.push([start, text.length])
    return {text:text + "\n)", ranges}
  }
}

document.addEventListener("DOMContentLoaded", () => {
  function example(name, template) {
    const stage = byId("empty-state-" + name).querySelector(".stage")
    const empty = stage.querySelector("[data-cell-empty]")
    const results = byId(template).content.firstElementChild.cloneNode(true)
    results.hidden = true
    empty.after(results)
    const status = stage.querySelector("output")
    status.setAttribute("aria-live", "polite")
    status.setAttribute("aria-atomic", "true")
    function display(found, message) {
      empty.hidden = found
      results.hidden = !found
      status.textContent = message
    }
    return {stage, empty, results, display}
  }

  const project = example("example", "project-created")
  const choices = project.empty.querySelectorAll("button")
  const undo = project.results.querySelector("button")
  let previous
  choices.forEach((button, index) => {
    button.addEventListener("click", () => {
      previous = button
      const title = index ? "Spring issue" : "Untitled project"
      const message = index ? "Sample project" : "Project created"
      project.results.querySelector("strong").textContent = title
      project.results.querySelector("[data-cell-note]").textContent = message
      project.display(true, message + " · " + title)
      undo.focus({preventScroll:true})
    })
  })
  undo.addEventListener("click", () => {
    project.display(false, "No projects")
    previous.focus({preventScroll:true})
  })
  project.stage.addEventListener("examplechange", () => project.display(false, ""))

  const search = example("search", "project-results")
  const query = byId("find-project")
  function find() {
    const term = query.value.trim().toLowerCase()
    let count = 0
    for (const item of search.results.children) {
      item.hidden = !item.querySelector("strong").textContent.toLowerCase().includes(term)
      if (!item.hidden) count++
    }
    search.display(count > 0, count === 1 ? "1 project" : count + " projects")
  }
  search.stage.addEventListener("examplechange", find)
  find()
  search.empty.querySelector("button").addEventListener("click", () => {
    query.value = ""
    query.dispatchEvent(new Event("input", {bubbles:true}))
    query.focus({preventScroll:true})
  })

  const tags = example("tags", "project-results")
  const archived = byId("archived-only")
  tags.stage.addEventListener("examplechange", () => {
    tags.display(!archived.checked, archived.checked ? "No archived projects" : "2 active projects")
  })
  tags.empty.querySelector("button").addEventListener("click", () => {
    archived.click()
    archived.focus({preventScroll:true})
  })

  const retry = example("retry", "project-results")
  const button = retry.empty.querySelector("button")
  const replay = byId("project-replay").content.firstElementChild.cloneNode(true)
  retry.results.append(replay)
  let pending
  function restore() {
    clearTimeout(pending)
    button.removeAttribute("aria-busy")
    button.removeAttribute("aria-disabled")
    retry.display(false, "")
  }
  retry.stage.addEventListener("examplechange", restore)
  button.addEventListener("click", () => {
    if (button.hasAttribute("aria-busy")) return
    button.setAttribute("aria-busy", "true")
    button.setAttribute("aria-disabled", "true")
    retry.display(false, "Loading projects…")
    pending = setTimeout(() => {
      const focused = document.activeElement === button
      retry.display(true, "2 projects loaded")
      if (focused) replay.focus({preventScroll:true})
    }, 900)
  })
  replay.addEventListener("click", () => {
    restore()
    button.focus({preventScroll:true})
  })
})
