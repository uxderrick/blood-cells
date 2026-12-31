// The guide simulates outcomes locally. No form data leaves the page.
(() => {
  function feedback(control, text, state = "") {
    const stage = control.closest(".stage")
    stage.dataset.result = state
    report(control, text)
  }

  function onValue(id, update, event = "change") {
    const control = byId(id)
    const stage = control.closest(".stage")
    stage.classList.add("scenario")
    const refresh = () => update(control)
    control.addEventListener(event, refresh)
    if (["choice-transcript", "choice-loop", "about", "print-copies", "portfolio-path", "visit-day"].includes(id)) stage.addEventListener("examplechange", refresh)
  }

  function review(id, outcomes) {
    const buttons = byId(id).querySelectorAll(".sample button")
    buttons.forEach((button, index) => {
      const original = button.textContent.trim()
      button.addEventListener("click", event => {
        if(event.defaultPrevented)return
        const label = button.textContent.trim()
        feedback(button, original === label ? outcomes[index] : label + " · Done")
      })
    })
  }
  review("button-group-example", ["Draft approved", "Returned to the author", "Draft discarded"])
  review("group-column", ["Draft saved and closed", "Draft open for editing"])

  onValue("about", field => {
    const remaining = field.maxLength - field.value.length
    feedback(field, remaining === 0 ? "Character limit reached" : remaining + " characters left")
  }, "input")
  onValue("visit-day", field => {
    if (!field.value || !field.validity.valid) return feedback(field, "Choose an available date.", "error")
    const day = field.valueAsDate.toLocaleDateString("en", {month:"long", day:"numeric", timeZone:"UTC"})
    feedback(field, day + " · Studio tour at 10 am")
  })
  onValue("print-copies", field => {
    if (!field.value || !field.validity.valid) return feedback(field, "Choose " + field.min + " to " + field.max + " in steps of " + field.step + ".", "error")
    const packs = field.valueAsNumber / Number(field.step)
    if (!Number.isInteger(packs)) return feedback(field, "Choose a whole number of packs.", "error")
    feedback(field, packs + (packs === 1 ? " pack" : " packs") + " · €" + packs * 8)
  }, "input")
  onValue("portfolio-path", field => {
    const path = field.value.trim()
    const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(path)
    const prefix = field.parentElement.textContent.trim().replace(/\s+\/$/, "/")
    feedback(field, !path ? "" : valid ? prefix + path : "Use lowercase letters, numbers and single hyphens.",
      path && !valid ? "error" : "")
  }, "input")
  function exhibition() {
    const start = byId("show-opens").valueAsNumber
    const end = byId("show-closes").valueAsNumber
    const days = (end - start) / 86400000 + 1
    feedback(byId("show-closes"), Number.isNaN(days) ? "Choose both dates." :
      days < 1 ? "Closing day must be on or after opening day." :
      days + (days === 1 ? " day" : " days") + " on view", days < 1 ? "error" : "")
  }
  onValue("show-opens", exhibition)
  onValue("show-closes", exhibition)

  onValue("choice-transcript", box => feedback(box, box.checked ? "Audio + transcript · 18.2 MB" : "Audio only · 18 MB"))
  onValue("choice-files", group => {
    const files = group.querySelectorAll("input[name=files]:enabled:checked")
    feedback(group, files.length ? files.length + (files.length === 1 ? " file" : " files") + " ready" : "Select a file to download.")
  })
  onValue("choice-access", group => {
    const access = group.querySelector("input:checked").value
    feedback(group, {private:"Private recording", team:"Visible to team members", link:"Listeners can open the link without signing in."}[access])
  })
  onValue("choice-loop", box => feedback(box, box.checked ? "Repeating 0:12 – 0:24" : "Playback continues after 0:24"))
  function timeline() {
    const seconds = 120 / byId("choice-speed").querySelector("input:checked").value
    const layers = byId("choice-layers").querySelectorAll("input:checked").length
    feedback(byId("choice-speed"), Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") +
      " playback · " + layers + (layers === 1 ? " layer" : " layers"))
  }
  onValue("choice-speed", timeline)
  onValue("choice-layers", timeline)
  onValue("access", select => feedback(select, select.value === "all" ? "Everyone in the workspace can view." : "Only invited people can view."))
  onValue("folder", select => feedback(select, select.value ? select.selectedOptions[0].text + " / Field notes" : ""))
  onValue("topics", select => {
    const topics = [...select.selectedOptions].map(option => option.text)
    feedback(select, topics.length ? "Filed under " + topics.join(" · ") : "Uncategorised")
  })
  onValue("material", field => {
    const material = field.value.trim()
    const stock = [...byId("material-suggestions").options].some(option => option.value.toLowerCase() === material.toLowerCase())
    feedback(field, !material ? "" : stock ? "In stock · Ships in 2 days" : "Custom cover · Allow 2 weeks")
  }, "input")

  byId("feedback-passes").addEventListener("reset", event => feedback(event.target, "Original name restored"))
  onValue("feedback-group", field => feedback(field, ""), "input")
  function checklist() {
    const ready = byId("guide-captions").checked && byId("guide-links").checked
    const badge = byId("card-example").querySelector("[data-cell-badge]")
    badge.textContent = ready ? "Approved" : "In review"
    badge.dataset.cellBadge = ready ? "confirm" : "caution"
    feedback(badge, ready ? "Review complete" : "Review in progress")
  }
  onValue("guide-links", checklist)
  onValue("guide-captions", checklist)
  let offlineTimer
  onValue("basic-offline", box => {
    clearTimeout(offlineTimer)
    if (!box.checked) return feedback(box, "Offline copy removed")
    feedback(box, "Saving offline…")
    offlineTimer = setTimeout(() => feedback(box, "Available offline", "success"), 700)
  })

  onValue("profile-name", field => {
    const name = field.value.trim()
    const parts = name.split(/\s+/)
    const initials = parts.length > 1 ? [parts[0], parts.at(-1)] : parts
    const avatar = byId("avatar-profile").querySelector("[data-cell-avatar]")
    avatar.textContent = initials.map(part => Array.from(part)[0]).join("").toUpperCase() || "?"
    avatar.setAttribute("aria-label", name || "Unnamed profile")
  }, "input")
  onValue("send-review", box => {
    const badge = byId("badge-review").querySelector("[data-cell-badge]")
    badge.textContent = box.checked ? "In review" : "Draft"
    badge.dataset.cellBadge = box.checked ? "caution" : "neutral"
    feedback(box, badge.textContent)
  })
  onValue("ticket-count", field => {
    const valid = field.value && field.validity.valid
    feedback(field, valid ? "" : "Choose 1 to 12 passes.", valid ? "" : "error")
  }, "input")
  onValue("article-query", field => {
    const query = field.value.trim().toLowerCase()
    const match = ["The night garden", "Studio notes"].find(title => title.toLowerCase().includes(query))
    feedback(field, query ? match || "No matching articles" : "")
  }, "input")
  byId("article-query").addEventListener("keydown", event => {
    if (event.key !== byId("kbd-search").querySelector("kbd").textContent || event.isComposing) return
    event.preventDefault()
    event.target.value = ""
    event.target.dispatchEvent(new Event("input",{bubbles:true}))
    feedback(event.target, "Search cleared")
  })

  function giftNote() {
    const title = byId("alt-block-gift-title").value.trim()
    const field = byId("alt-block-gift-note")
    const text = field.value.trim()
    feedback(field, field.closest("details").open && text ? [title, text].filter(Boolean).join(" · ") : "")
  }
  onValue("alt-block-gift-title", giftNote, "input")
  onValue("alt-block-gift-note", giftNote, "input")
  byId("alt-block-gift-note").closest("details").addEventListener("toggle", giftNote)

  const project = byId("edit")
  const submit = project.querySelector('[type="submit"]')
  const projectFail = byId("fail-next-project")
  let pending
  let restoreSubmit = false
  function endProjectSave(message, state) {
    clearTimeout(pending)
    submit.disabled = false
    submit.removeAttribute("aria-busy")
    feedback(project, message, state)
    if (restoreSubmit && document.activeElement === document.body && current.id === "form") {
      submit.focus({preventScroll:true})
    }
    restoreSubmit = false
  }
  project.addEventListener("input", () => endProjectSave(""))
  project.addEventListener("reset", () => endProjectSave("Defaults restored."))
  project.closest(".stage").addEventListener("examplechange", () => endProjectSave(""))
  project.addEventListener("submit", event => {
    event.preventDefault()
    const name = byId("project").value.trim()
    if (name.length < 3) return endProjectSave("Use at least three characters.", "error")
    const digest = byId("digest").checked
    const reject = projectFail.checked
    if (reject) {
      projectFail.checked = false
      projectFail.dispatchEvent(new Event("input"))
    }
    restoreSubmit = document.activeElement === submit && submit.matches(":focus-visible")
    submit.disabled = true
    submit.setAttribute("aria-busy", "true")
    feedback(project, "Saving…")
    pending = setTimeout(() => {
      if (reject) endProjectSave("Couldn’t save. Your edits are still here.", "error")
      else endProjectSave("Saved “" + name + "” · Weekly digest " + (digest ? "on" : "off"), "success")
    }, 900)
  })

  const download = byId("download-list")
  const stage = download.closest(".stage")
  const bar = stage.querySelector("progress")
  const fail = byId("fail-next-download")
  let timer

  function progress(value) {
    bar.value = value
    if (value) byId("progress-download").querySelector(".adjustments > button").disabled = false
    bar.previousElementSibling.textContent = value + " / " + bar.max
  }
  function finish(message, state) {
    clearInterval(timer)
    cancel.hidden = true
    download.removeAttribute("aria-busy")
    download.disabled = false
    feedback(download, message, state)
  }
  stage.addEventListener("examplechange", () => {
    finish("")
    progress(0)
  })
  const cancel = guideAction("Cancel", 1)
  cancel.hidden = true
  download.after(cancel)
  cancel.onclick = () => {
    finish("Download cancelled")
    progress(0)
    download.focus({preventScroll:true})
  }
  download.addEventListener("click", event => {
    const keyboard = event.detail === 0
    const interrupt = fail.checked
    if (interrupt) {
      fail.checked = false
      fail.dispatchEvent(new Event("input"))
    }
    if (bar.value === bar.max) progress(0)
    download.disabled = true
    cancel.hidden = false
    download.setAttribute("aria-busy", "true")
    feedback(download, "Saving articles…")
    timer = setInterval(() => {
      progress(bar.value + 1)
      if (interrupt && bar.value === 3) finish("Connection lost. Save again to resume.", "error")
      else if (bar.value === bar.max) finish("6 articles available offline", "success")
      else return
      if (keyboard && document.activeElement === document.body && current.id === "progress") {
        download.focus({preventScroll:true})
      }
    }, 300)
  })
})()
