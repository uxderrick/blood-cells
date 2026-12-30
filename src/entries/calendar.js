// The original input owns the submitted value, validation and reset.
;(() => {
  if (!("showPopover" in HTMLElement.prototype) || !Intl.Locale) return
  const fields = document.querySelectorAll('[data-cell] input[data-cell-entry][type="date"]')
  if (!fields.length) return

  const day = 86400000
  const iso = date => date.toISOString().slice(0, 10)
  const parse = value => new Date(value + "T00:00:00Z")
  const add = (date, delta) => new Date(date.getTime() + delta * day)
  const first = (date, offset = 0) => {
    const start = new Date(date)
    start.setUTCMonth(start.getUTCMonth() + offset, 1)
    return start
  }
  const format = options => new Intl.DateTimeFormat(undefined, { timeZone: "UTC", calendar: "gregory", ...options })
  const title = format({ month: "long", year: "numeric" })
  const full = format({ dateStyle: "full" })
  const short = format({ dateStyle: "medium" })
  const weekday = format({ weekday: "short" })
  const week = new Intl.Locale(weekday.resolvedOptions().locale)
  const startOfWeek = (week.getWeekInfo?.() || week.weekInfo)?.firstDay || 1
  const column = date => (date.getUTCDay() - startOfWeek + 7) % 7

  const template = document.createElement("template")
  template.innerHTML = `
    <button data-cell-date-trigger type="button" data-cell-layer="field" aria-haspopup="dialog">
      <span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 2V6M8 2V6M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4ZM3 10H21"/></svg>
    </button>
    <div data-cell-calendar popover="auto" role="dialog">
      <div data-calendar-heading>
        <span aria-live="polite"></span>
        <button type="button" data-previous aria-label="Previous month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18"/></svg></button>
        <button type="button" data-next aria-label="Next month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"/></svg></button>
      </div>
      <div data-calendar-week aria-hidden="true"></div>
      <div data-calendar-days role="group"></div>
      <div data-calendar-foot>
        <button type="button" data-clear>Clear</button>
        <button type="button" data-today>Today</button>
      </div>
    </div>
    <span data-cell-error data-cell-type="note" role="alert" hidden></span>`
  for (let i = 0; i < 7; i++) {
    const name = document.createElement("span")
    name.textContent = weekday.format(new Date(Date.UTC(2023, 0, 1 + startOfWeek + i)))
    template.content.querySelector("[data-calendar-week]").append(name)
  }
  for (const input of fields) {
    if (input.type !== "date" || input.closest("[data-cell-date]")) continue
    const label = input.labels[0]
    if (label) enhance(input, label)
  }

  function enhance(input, label) {
    const shell = document.createElement("div")
    shell.dataset.cellDate = ""
    shell.append(template.content.cloneNode(true))
    const get = selector => shell.querySelector(selector)
    const trigger = get("[data-cell-date-trigger]")
    const panel = get("[data-cell-calendar]")
    const error = get("[data-cell-error]")
    const summary = trigger.firstElementChild
    const month = get("[data-calendar-heading] span")
    const grid = get("[data-calendar-days]")
    const previous = get("[data-previous]")
    const next = get("[data-next]")
    const clear = get("[data-clear]")
    const todayButton = get("[data-today]")
    const name = input.id
    label.id ||= name + "-label"
    label.htmlFor = trigger.id = name + "-trigger"
    trigger.dataset.cellSize = input.dataset.cellSize
    summary.id = name + "-value"
    panel.id = name + "-calendar"
    error.id = name + "-validation"
    trigger.setAttribute("aria-labelledby", label.id + " " + summary.id)
    trigger.setAttribute("aria-controls", panel.id)
    trigger.setAttribute("popovertarget", panel.id)
    trigger.setAttribute("aria-expanded", "false")
    panel.setAttribute("aria-labelledby", label.id)
    month.id = name + "-month"
    grid.setAttribute("aria-labelledby", month.id)
    input.before(shell)
    shell.prepend(input)
    input.hidden = true

    function sync(message = "") {
      summary.textContent = input.value ? short.format(input.valueAsDate) : "Choose date"
      trigger.toggleAttribute("data-placeholder", !input.value)
      trigger.disabled = input.disabled || input.readOnly
      trigger.setAttribute("aria-invalid", String(Boolean(message) || input.getAttribute("aria-invalid") === "true"))
      const ids = [input.getAttribute("aria-describedby"), message && error.id].filter(Boolean)
      if (ids.length) trigger.setAttribute("aria-describedby", ids.join(" "))
      else trigger.removeAttribute("aria-describedby")
      error.hidden = !message
      error.textContent = message
    }
    function choose(value) {
      if (trigger.matches(":disabled") || input.readOnly || input.matches(":disabled")) return
      if (input.value !== value) {
        input.value = value
        for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }))
      }
      panel.hidePopover()
      trigger.focus({ preventScroll: true })
    }
    input.addEventListener("input", () => sync())
    input.addEventListener("change", () => sync())
    input.addEventListener("invalid", event => {
      event.preventDefault()
      sync(input.validationMessage)
      if (!input.form || [...input.form.elements].find(field => field.willValidate && !field.validity.valid) === input) trigger.focus()
    })
    input.form?.addEventListener("reset", () => setTimeout(() => sync(), 0))
    new MutationObserver(() => sync()).observe(input, { attributes: true,
      attributeFilter: ["value", "disabled", "readonly", "aria-describedby", "aria-invalid"] })
    sync()

    let probe, low, high, today, view, events
    function allowed(date) {
      if (date < low || date > high) return false
      probe.value = iso(date)
      return probe.validity.valid
    }
    function clamp(date) {
      return date < low ? low : date > high ? high : date
    }
    function position() {
      const box = trigger.getBoundingClientRect()
      const width = document.documentElement.clientWidth
      const height = document.documentElement.clientHeight
      const above = box.top - 14
      const below = height - box.bottom - 14
      const up = below < panel.scrollHeight && above > below
      const start = getComputedStyle(trigger).direction === "rtl" ? box.right - panel.offsetWidth : box.left
      panel.style.maxHeight = Math.max(100, up ? above : below) + "px"
      panel.style.left = Math.max(8, Math.min(start, width - panel.offsetWidth - 8)) + "px"
      panel.style.top = Math.max(8, Math.min(up ? box.top - panel.offsetHeight - 6 : box.bottom + 6,
        height - panel.offsetHeight - 8)) + "px"
    }
    function render(date, focus) {
      view = first(date)
      const end = first(view, 1)
      month.textContent = title.format(view)
      previous.disabled = view <= low
      next.disabled = end > high
      clear.disabled = !input.value
      todayButton.disabled = !allowed(today)
      const cells = []
      let active
      for (let d = view; d < end; d = add(d, 1)) {
        const button = document.createElement("button")
        button.type = "button"
        button.tabIndex = -1
        button.dataset.day = iso(d)
        button.textContent = d.getUTCDate()
        button.disabled = !allowed(d)
        button.setAttribute("aria-label", full.format(d))
        button.setAttribute("aria-pressed", String(input.value === iso(d)))
        if (+d === +today) button.setAttribute("aria-current", "date")
        if (!cells.length) button.style.gridColumnStart = column(d) + 1
        if (!button.disabled && (!active || Math.abs(d - date) < Math.abs(parse(active.dataset.day) - date))) active = button
        cells.push(button)
      }
      if (active) active.tabIndex = 0
      grid.replaceChildren(...cells)
      position()
      if (focus) {
        const target = active || panel.querySelector("button:enabled")
        target?.focus({ preventScroll: true })
        if (target && panel.scrollHeight > panel.clientHeight) {
          panel.scrollTop = target.offsetTop - (panel.clientHeight - target.offsetHeight) / 2
        }
      }
    }
    previous.onclick = () => render(first(view, -1), false)
    next.onclick = () => render(first(view, 1), false)
    clear.onclick = () => choose("")
    todayButton.onclick = () => choose(iso(today))
    grid.onclick = event => {
      if (event.target.matches("button:enabled")) choose(event.target.dataset.day)
    }
    grid.onkeydown = event => {
      const date = parse(event.target.dataset.day)
      const dir = getComputedStyle(grid).direction === "rtl" ? -1 : 1
      const shift = { ArrowLeft: -dir, ArrowRight: dir, ArrowUp: -7, ArrowDown: 7,
        Home: -column(date), End: 6 - column(date) }[event.key]
      let target
      if (event.key === "PageUp" || event.key === "PageDown") {
        const offset = (event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1)
        const start = first(date, offset)
        target = add(start, Math.min(date.getUTCDate(), add(first(start, 1), -1).getUTCDate()) - 1)
      } else if (shift !== undefined) {
        target = add(date, shift)
        if (event.key.startsWith("Arrow") && !allowed(target)) {
          const step = Math.max(1, Number(input.step) || 1)
          target = add(date, Math.sign(shift) * Math.ceil(Math.abs(shift) / step) * step)
        }
      } else return
      event.preventDefault()
      render(clamp(target), true)
    }
    panel.addEventListener("beforetoggle", event => {
      const open = event.newState === "open"
      trigger.setAttribute("aria-expanded", String(open))
      events?.abort()
      if (!open) return
      const now = new Date()
      today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
      // Ask the browser to apply the input's step base and range rules.
      probe = input.cloneNode()
      probe.removeAttribute("form")
      low = parse(input.min) > parse("0001-01-01") ? parse(input.min) : parse("0001-01-01")
      high = parse(input.max) < parse("9999-12-31") ? parse(input.max) : parse("9999-12-31")
      events = new AbortController()
      const signal = events.signal
      window.addEventListener("resize", position, { signal })
      window.addEventListener("scroll", event => {
        if (!panel.contains(event.target)) position()
      }, { capture: true, signal })
    })
    trigger.addEventListener("click", event => {
      event.preventDefault()
      if (panel.matches(":popover-open")) {
        panel.hidePopover()
        return
      }
      trigger.focus({ preventScroll: true })
      panel.showPopover({ source: trigger })
      render(clamp(input.valueAsDate || today), true)
    })
  }
})()
