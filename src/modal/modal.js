;(() => {
  if (!globalThis.HTMLDialogElement?.prototype.showModal) return

  function button(link) {
    const control = document.createElement('button')
    control.type = 'button'
    for (const { name, value } of link.attributes) {
      if (name !== 'href') control.setAttribute(name, value)
    }
    control.append(...link.childNodes)
    link.replaceWith(control)
    return control
  }

  // Group by destination once. Leave unmatched links and panels intact.
  const groups = new Map()
  for (const link of document.querySelectorAll('[data-cell] a[data-cell-modal-open]')) {
    const target = document.getElementById(link.dataset.cellModalOpen)
    if (!target?.matches('[data-cell] dialog[data-cell-modal][open]')) continue
    if (!groups.has(target)) groups.set(target, [])
    groups.get(target).push(link)
  }

  for (const [dialog, links] of groups) {
    const close = dialog.querySelector(':scope > header > a[data-cell-modal-close]')
    if (!close) continue
    dialog.removeAttribute('open')
    const controls = links.map(button)
    let opener
    let cancel

    function discardDraft() {
      if (!cancel || cancel.defaultPrevented) return
      cancel = null
      for (const form of dialog.querySelectorAll('form')) {
        if (form.closest('dialog') === dialog) HTMLFormElement.prototype.reset.call(form)
      }
    }

    dialog.addEventListener('cancel', event => { cancel = event })
    button(close).addEventListener('click', () => {
      if (dialog.requestClose) dialog.requestClose()
      else if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close()
    })
    dialog.addEventListener('close', () => {
      if (dialog.open) return
      discardDraft()
      if (document.activeElement === document.body || dialog.contains(document.activeElement)) {
        const target = opener?.isConnected ? opener : controls.find(control => control.isConnected)
        target?.focus({ preventScroll: true })
      }
    })
    for (const control of controls) {
      control.setAttribute('aria-haspopup', 'dialog')
      control.setAttribute('aria-controls', dialog.id)
      control.addEventListener('click', () => {
        if (dialog.open || !dialog.isConnected) return
        // A second open can arrive before the queued close event.
        discardDraft()
        opener = control
        control.focus({ preventScroll: true })
        dialog.showModal()
      })
    }
  }
})()
