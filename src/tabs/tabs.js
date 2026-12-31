;(() => {
  function enhance(root) {
    const strip = root.querySelector(':scope > [data-cell-tab-strip]')
    if (!strip || strip.getAttribute('role') === 'tablist') return

    const tabs = Array.from(strip.children)
    const panels = root.querySelectorAll(':scope > [data-cell-tab-panel]')
    const enabled = tabs.filter(tab => !tab.hasAttribute('aria-disabled'))
    if (!enabled.length || tabs.length !== panels.length) return

    const vertical = () => root.hasAttribute('data-cell-tab-vertical')
    const wrap = root.hasAttribute('data-cell-tab-wrap')
    const automatic = root.hasAttribute('data-cell-tab-auto')
    const key = tab => tab.dataset.cellTabKey
    let selected = enabled.find(tab => key(tab) === root.dataset.cellTabInitial) || enabled[0]
    let stop = selected

    strip.setAttribute('role', 'tablist')
    strip.setAttribute('aria-orientation', vertical() ? 'vertical' : 'horizontal')
    tabs.forEach((tab, i) => {
      const panel = panels[i]
      tab.removeAttribute('href')
      tab.setAttribute('role', 'tab')
      tab.setAttribute('aria-controls', panel.id)
      tab.setAttribute('aria-selected', String(tab === selected))
      tab.tabIndex = tab === selected ? 0 : -1
      panel.setAttribute('role', 'tabpanel')
      panel.setAttribute('aria-labelledby', tab.id)
      panel.tabIndex = 0
      panel.hidden = tab !== selected
      const heading = panel.querySelector(':scope > [data-cell-tab-heading]')
      if (heading) heading.hidden = true
    })

    // Scroll only the strip. A late font change must not move the page.
    function reveal(tab) {
      if (vertical() || strip.scrollWidth <= strip.clientWidth) return
      const bounds = strip.getBoundingClientRect()
      const box = tab.getBoundingClientRect()
      if (box.left < bounds.left) strip.scrollLeft += box.left - bounds.left
      else if (box.right > bounds.right) strip.scrollLeft += box.right - bounds.right
    }

    function choose(tab, cause) {
      if (tab === selected) return
      const detail = { key: key(tab), previousKey: key(selected), cause, trigger: tab }
      const request = new CustomEvent('cell:before-tab-change', { bubbles: true, cancelable: true, detail })
      if (!root.dispatchEvent(request)) return

      selected.setAttribute('aria-selected', 'false')
      panels[tabs.indexOf(selected)].hidden = true
      selected = tab
      selected.setAttribute('aria-selected', 'true')
      panels[tabs.indexOf(selected)].hidden = false
      root.dispatchEvent(new CustomEvent('cell:tab-change', { bubbles: true, detail }))
    }

    // Keep a single route into the strip. On leaving, restore it to the
    // selected item even when the last arrow press only moved focus.
    function entry(tab) {
      if (stop === tab) return
      stop.tabIndex = -1
      tab.tabIndex = 0
      stop = tab
    }

    // Reveal the first invalid field before the browser tries to focus it.
    // Later errors must not switch panels away from that field.
    root.addEventListener('invalid', event => {
      if (event.defaultPrevented) return
      const field = event.target
      const tab = tabs.find((_, i) => panels[i].contains(field))
      if (!tab || tab === selected) return
      const form = field.form
      if (form && [...form.elements].find(item => item.willValidate && !item.validity.valid) !== field) {
        event.preventDefault()
        return
      }
      choose(tab, 'validation')
      if (selected !== tab) {
        event.preventDefault()
        return
      }
      entry(tab)
      reveal(tab)
    }, true)

    let cause = 'focus'
    strip.addEventListener('focusin', event => {
      const tab = event.target
      if (!enabled.includes(tab)) return
      entry(tab)
      reveal(tab)
      if (automatic && cause !== 'pointer') choose(tab, cause)
    })
    strip.addEventListener('focusout', event => {
      if (!strip.contains(event.relatedTarget)) entry(selected)
    })

    // Defer pointer focus until click so cancellation runs once per press.
    strip.addEventListener('mousedown', event => {
      if (event.button === 0 && tabs.includes(event.target)) event.preventDefault()
    })
    strip.addEventListener('click', event => {
      const tab = event.target
      if (event.defaultPrevented || !enabled.includes(tab)) return
      cause = 'pointer'
      tab.focus()
      cause = 'focus'
      choose(tab, 'pointer')
    })

    strip.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
      const index = enabled.indexOf(event.target)
      if (index < 0) return
      const pressed = event.key
      if (pressed === 'Enter' || pressed === ' ') {
        event.preventDefault()
        choose(event.target, 'keyboard')
        return
      }

      const rtl = !vertical() && getComputedStyle(strip).direction === 'rtl'
      const next = vertical() ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
      const back = vertical() ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
      let destination
      if (pressed === 'Home') destination = 0
      else if (pressed === 'End') destination = enabled.length - 1
      else if (pressed === next) destination = index + 1
      else if (pressed === back) destination = index - 1
      else return

      event.preventDefault()
      if (wrap) destination = (destination + enabled.length) % enabled.length
      if (!enabled[destination]) return
      cause = 'keyboard'
      enabled[destination].focus()
      cause = 'focus'
    })

    reveal(selected)
    if (!vertical() && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        reveal(enabled.includes(document.activeElement) ? document.activeElement : selected)
      })
      observer.observe(strip)
      for (const tab of tabs) observer.observe(tab)
    }
  }

  for (const root of document.querySelectorAll('[data-cell-tabs]')) enhance(root)
})();
