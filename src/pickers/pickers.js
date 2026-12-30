// Optional behaviour. Native inputs and selects keep their own form values.
(() => {
  if (!("showPopover" in HTMLElement.prototype)) return

  function placeOnOpen(trigger, panel, picker) {
    const alignEnd = !picker && Boolean(trigger.closest("[data-cell-row-actions]"))
    let events
    function position() {
      const box = trigger.getBoundingClientRect()
      const width = document.documentElement.clientWidth
      const height = document.documentElement.clientHeight
      const below = height - box.bottom - 12
      const above = box.top - 12
      const up = below < 220 && above > below
      panel.setAttribute("data-cell-placed", "")
      panel.style.width = picker ? Math.max(box.width, 240) + "px" : "max-content"
      panel.style.maxHeight = Math.max(100, Math.min(416, up ? above : below)) + "px"
      const rtl = getComputedStyle(trigger).direction === "rtl"
      const left = rtl !== alignEnd ? box.right - panel.offsetWidth : box.left
      panel.style.left = Math.max(8, Math.min(left, width - panel.offsetWidth - 8)) + "px"
      panel.style.top = Math.max(8, Math.min(up ? box.top - panel.offsetHeight - 4 : box.bottom + 4,
        height - panel.offsetHeight - 8)) + "px"
    }
    panel.addEventListener("toggle", () => {
      events?.abort()
      if (!panel.matches(":popover-open")) return
      position()
      events = new AbortController()
      const signal = events.signal
      if (picker && typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(position)
        observer.observe(trigger)
        signal.addEventListener("abort", () => observer.disconnect())
      }
      window.addEventListener("resize", position, { signal })
      window.addEventListener("scroll", event => {
        if (!panel.contains(event.target)) position()
      }, { capture: true, signal })
    })
    return position
  }

  function markActive(control, panel, previous, next) {
    previous?.removeAttribute("data-cell-active")
    if (!next) {
      control.removeAttribute("aria-activedescendant")
      return
    }
    next.dataset.cellActive = ""
    control.setAttribute("aria-activedescendant", next.id)
    if (panel.matches(":popover-open")) next.scrollIntoView({ block: "nearest" })
  }

  function enhance(select, shell) {
    const content = shell.content.cloneNode(true)
    const trigger = content.querySelector("[data-cell-trigger]")
    const summary = content.querySelector("[data-cell-value]")
    const panel = content.querySelector("[data-cell-panel]")
    const filter = content.querySelector("[data-cell-filter]")
    const control = filter || trigger
    const list = content.querySelector("[data-cell-options]")
    const empty = content.querySelector("[data-cell-no-match]")
    const validation = content.querySelector("[data-cell-validation]")
    const label = select.labels[0]
    const place = placeOnOpen(trigger, panel, true)
    const multiple = select.multiple
    let visible = []
    let current
    let records = []
    let dirty = true
    let prefix = ""
    let lastKey = 0

    validation.id = select.id + "-validation"
    label.id = select.id + "-label"
    label.htmlFor = trigger.id
    select.hidden = true
    shell.replaceWith(content)

    function syncValue() {
      const labels = Array.from(select.selectedOptions, option => option.label)
      summary.textContent = labels.join(", ") || summary.dataset.placeholder || label.textContent
      if (dirty) return
      for (const { option, element } of records) {
        const selected = String(option.selected)
        if (element.getAttribute("aria-selected") !== selected) element.setAttribute("aria-selected", selected)
      }
    }

    function update(message = "") {
      trigger.disabled = select.disabled
      if (trigger.disabled && panel.matches(":popover-open")) panel.hidePopover()
      list.setAttribute("aria-required", String(select.required))
      if (!filter) trigger.setAttribute("aria-required", String(select.required))
      const description = [select.getAttribute("aria-describedby"), message && validation.id].filter(Boolean)
      if (description.length) trigger.setAttribute("aria-describedby", description.join(" "))
      else trigger.removeAttribute("aria-describedby")
      const invalid = message ? "true" : select.getAttribute("aria-invalid")
      if (invalid) trigger.setAttribute("aria-invalid", invalid)
      else trigger.removeAttribute("aria-invalid")
      validation.hidden = !message
      validation.textContent = message
      syncValue()
    }

    function choose(option) {
      if (option.matches(":disabled") || select.matches(":disabled")) return
      const changed = multiple || !option.selected
      option.selected = multiple ? !option.selected : true
      if (!multiple) {
        panel.hidePopover()
        trigger.focus({ preventScroll: true })
      }
      else filter.focus({ preventScroll: true })
      if (changed) {
        select.dispatchEvent(new Event("input", { bubbles: true }))
        select.dispatchEvent(new Event("change", { bubbles: true }))
      }
    }

    // Create the result rows only when someone opens the picker.
    function build() {
      dirty = false
      records = []
      const groups = new Map()
      const rows = document.createDocumentFragment()
      for (const option of select.options) {
        if (select.required && !multiple && !option.value) continue
        const parent = option.parentElement
        if (parent !== select && !groups.has(parent)) {
          const group = document.createElement("div")
          group.setAttribute("role", "group")
          group.setAttribute("aria-label", parent.label)
          const title = document.createElement("div")
          title.setAttribute("aria-hidden", "true")
          title.dataset.cellSection = ""
          title.dataset.cellType = "note"
          title.textContent = parent.label
          group.append(title)
          groups.set(parent, group)
          rows.append(group)
        }
        const element = document.createElement("div")
        element.id = list.id + "-" + option.index
        element.setAttribute("role", "option")
        element.setAttribute("aria-disabled", String(option.matches(":disabled")))
        const title = document.createElement("span")
        title.textContent = option.label
        element.append(title)
        const detail = option.dataset.cellDetail || ""
        if (detail) {
          const line = document.createElement("span")
          line.dataset.cellType = "note"
          line.dataset.cellNote = ""
          line.textContent = detail
          element.append(line)
        }
        const group = groups.get(parent)
        const query = filter
          ? [option.label, detail, group ? parent.label : ""].join(" ").toLowerCase()
          : option.label.trimStart().toLowerCase()
        records.push({ element, option, group, query })
        const target = group || rows
        target.append(element)
      }
      list.replaceChildren(rows)
    }

    function highlight(record) {
      markActive(control, panel, current?.element, record?.element)
      current = record
    }

    function search() {
      const term = filter ? filter.value.trim().toLowerCase() : ""
      visible = []
      let count = 0
      for (const group of list.querySelectorAll("[role=group]")) group.hidden = true
      for (const record of records) {
        const hidden = !record.query.includes(term)
        if (record.element.hidden !== hidden) record.element.hidden = hidden
        if (hidden) continue
        if (record.group?.hidden) record.group.hidden = false
        count++
        if (!record.option.matches(":disabled")) visible.push(record)
      }
      empty.hidden = count > 0
      if (panel.matches(":popover-open")) place()
      highlight(visible.find(record => record.option.selected) || visible[0])
    }

    // Keep rows across opens until the source options change.
    const observer = new MutationObserver(() => {
      dirty = true
      if (panel.matches(":popover-open") && !select.disabled) build()
      update()
      if (panel.matches(":popover-open")) search()
    })
    observer.observe(select, { subtree: true, childList: true, characterData: true,
      attributeFilter: ["label", "value", "required", "disabled", "data-cell-detail", "selected"] })

    panel.addEventListener("beforetoggle", event => {
      const opening = event.newState === "open"
      trigger.setAttribute("aria-expanded", String(opening))
      if (!opening) {
        highlight(null)
        prefix = ""
        return
      }
      if (filter) filter.value = ""
      else trigger.focus({ preventScroll: true })
      const pending = observer.takeRecords().length
      if (pending || dirty) build()
      if (pending) update()
      else syncValue()
      search()
    })
    if (filter) {
      // Let the trigger's click close the popup before focus returns to it.
      trigger.addEventListener("mousedown", event => {
        if (event.button === 0 && panel.matches(":popover-open")) event.preventDefault()
      })
      panel.addEventListener("focusout", event => {
        if (event.relatedTarget && !panel.contains(event.relatedTarget) && panel.matches(":popover-open")) {
          panel.hidePopover()
        }
      })
    }
    panel.addEventListener("toggle", () => {
      if (!panel.matches(":popover-open")) return
      current?.element.scrollIntoView({ block: "nearest" })
    })

    // A plain picker jumps to a matching label without hiding any choices.
    // Repeating a letter cycles through the names that begin with it.
    function typeAhead(letter) {
      const now = performance.now()
      if (now - lastKey > 650 || prefix === letter) prefix = ""
      const start = Math.max(0, visible.indexOf(current) + (prefix ? 0 : 1))
      lastKey = now
      prefix += letter
      for (let i = 0; i < visible.length; i++) {
        const record = visible[(start + i) % visible.length]
        if (record.query.startsWith(prefix)) {
          highlight(record)
          return
        }
      }
    }

    filter?.addEventListener("input", search)
    control.addEventListener("keydown", event => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
      const key = event.key
      const step = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0
      if (!filter) {
        const open = panel.matches(":popover-open")
        const typing = key.length === 1 && key !== " "
        if (!typing) prefix = ""
        if (key === "Tab") {
          if (open && current) choose(current.option)
          else if (open) panel.hidePopover()
          return
        }
        if (!open) {
          if (!typing && !step && !["Home", "End", "Enter", " "].includes(key)) return
          event.preventDefault()
          panel.showPopover({ source: trigger })
          if (step || key === "Enter" || key === " ") return
        }
        if (typing) {
          event.preventDefault()
          typeAhead(key.toLowerCase())
          return
        }
        if (key === "Home" || key === "End") {
          event.preventDefault()
          highlight(key === "Home" ? visible[0] : visible.at(-1))
          return
        }
      }
      if (step) {
        event.preventDefault()
        if (visible.length) highlight(visible[(visible.indexOf(current) + step + visible.length) % visible.length])
      } else if (key === "Enter" || (!filter && key === " ")) {
        event.preventDefault()
        if (current) choose(current.option)
        else if (!filter) panel.hidePopover()
      } else if (key === "Escape") {
        event.preventDefault()
        panel.hidePopover()
        trigger.focus()
      }
    })
    list.addEventListener("mousedown", event => event.preventDefault())
    list.addEventListener("click", event => {
      const row = event.target.closest("[role=option]")
      const record = visible.find(item => item.element === row)
      if (record) choose(record.option)
    })
    select.addEventListener("change", () => update())
    select.form?.addEventListener("reset", () => {
      if (panel.matches(":popover-open")) panel.hidePopover()
      setTimeout(update, 0)
    })
    select.addEventListener("invalid", event => {
      event.preventDefault()
      update(select.validationMessage)
      if (!select.form || [...select.form.elements].find(field => field.willValidate && !field.validity.valid) === select) trigger.focus()
    })
    update()
  }

  for (const shell of document.querySelectorAll("[data-cell] template:is([data-cell-select], [data-cell-search])")) {
    enhance(shell.previousElementSibling, shell)
  }

  // Keep the draft in the input. Moving through suggestions never rewrites it.
  for (const input of document.querySelectorAll("[data-cell] [data-cell-combo][list]")) {
    const source = input.list
    if (!source) continue
    const panel = input.parentElement.querySelector("[data-cell-panel]")
    const list = panel.querySelector("[data-cell-options]")
    const place = placeOnOpen(input, panel, true)
    let rows
    let matches = []
    let active
    let choosing = false

    input.removeAttribute("list")
    input.setAttribute("role", "combobox")
    input.setAttribute("aria-controls", list.id)
    input.setAttribute("aria-autocomplete", "list")
    input.setAttribute("aria-expanded", "false")
    panel.hidden = false

    function highlight(row) {
      markActive(input, panel, active, row)
      active = row
    }

    function close() {
      if (panel.matches(":popover-open")) panel.hidePopover()
    }

    function show(query) {
      if (input.matches(":disabled") || input.readOnly) return
      rows ??= Array.from(source.options, (option, index) => {
        const row = document.createElement("div")
        row.id = list.id + "-" + index
        row.setAttribute("role", "option")
        row.textContent = option.value
        list.append(row)
        return row
      })
      highlight(null)
      const term = query.trim().toLowerCase()
      matches = rows.filter(row => {
        row.hidden = !row.textContent.toLowerCase().includes(term)
        row.setAttribute("aria-selected", String(row.textContent === input.value))
        return !row.hidden
      })
      if (!matches.length) return close()
      if (!panel.matches(":popover-open")) panel.showPopover({ source: input })
      place()
    }

    function choose(row) {
      const value = row.textContent
      close()
      if (input.value === value) return
      input.value = value
      choosing = true
      input.dispatchEvent(new Event("input", { bubbles: true }))
      choosing = false
      input.dispatchEvent(new Event("change", { bubbles: true }))
    }

    panel.addEventListener("beforetoggle", event => {
      input.setAttribute("aria-expanded", String(event.newState === "open"))
      if (event.newState === "closed") highlight(null)
    })
    input.addEventListener("click", () => show(""))
    input.addEventListener("input", event => {
      if (!choosing && !event.isComposing) show(input.value)
    })
    input.addEventListener("compositionstart", close)
    input.addEventListener("compositionend", () => show(input.value))
    input.addEventListener("blur", close)
    input.form?.addEventListener("reset", close)
    input.addEventListener("keydown", event => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
      const key = event.key
      const step = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0
      if (step) {
        event.preventDefault()
        if (!panel.matches(":popover-open")) show("")
        if (!matches.length) return
        const from = active ? matches.indexOf(active) : step > 0 ? -1 : 0
        highlight(matches[(from + step + matches.length) % matches.length])
      } else if (key === "Enter" && active) {
        event.preventDefault()
        choose(active)
      } else if (key === "Escape" && panel.matches(":popover-open")) {
        event.preventDefault()
        close()
      } else if (key === "Tab" || key === "Enter") {
        close()
      } else if (["Home", "End", "ArrowLeft", "ArrowRight"].includes(key)) {
        highlight(null)
      }
    })
    list.addEventListener("mousedown", event => event.preventDefault())
    list.addEventListener("click", event => {
      const row = event.target.closest("[role=option]")
      if (matches.includes(row)) choose(row)
    })
  }

  for (const menu of document.querySelectorAll("[data-cell] [data-cell-menu]")) {
    const trigger = menu.querySelector("[data-cell-trigger]")
    const panel = menu.querySelector("[data-cell-panel]")
    placeOnOpen(trigger, panel, false)
    panel.addEventListener("click", event => {
      if (event.target.closest("[data-cell-command]:enabled")) panel.hidePopover()
    })
    panel.addEventListener("keydown", event => {
      const items = [...panel.querySelectorAll("[data-cell-command]:enabled")]
      if (!items.length) return
      const index = items.indexOf(document.activeElement)
      const next = new Map([["Home", 0], ["End", items.length - 1],
        ["ArrowDown", (index + 1) % items.length], ["ArrowUp", (index + items.length - 1) % items.length]])
      if (!next.has(event.key)) return
      event.preventDefault()
      items[next.get(event.key)].focus()
    })
  }
})()
