;(() => {
  for (const template of document.querySelectorAll('[data-cell] template[data-cell-all]')) {
    const set = template.parentElement
    const all = template.content.querySelector('[data-cell-toggle-all]')
    template.replaceWith(template.content)
    const enabled = () => [...set.querySelectorAll('input[type=checkbox]:not([disabled], [data-cell-toggle-all])')]

    let updating = false
    function sync() {
      const items = enabled()
      const count = items.filter(input => input.checked).length
      if (all.disabled !== (items.length === 0)) all.disabled = items.length === 0
      all.checked = count > 0 && count === items.length
      all.indeterminate = count > 0 && count < items.length
    }

    set.addEventListener('change', event => {
      if (updating) return
      if (event.target === all) {
        updating = true
        const checked = all.checked
        for (const item of enabled()) {
          if (item.checked === checked) continue
          item.checked = checked
          item.dispatchEvent(new Event('input', { bubbles: true }))
          item.dispatchEvent(new Event('change', { bubbles: true }))
        }
        updating = false
      }
      sync()
    })
    set.form?.addEventListener('reset', () => setTimeout(sync, 0))
    new MutationObserver(sync).observe(set, { subtree: true, attributeFilter: ['disabled', 'checked'] })
    sync()
  }
})()
