;(() => {
  for (const image of document.querySelectorAll('[data-cell] img[data-cell-avatar]')) {
    let fallback
    function failed() {
      if (!image.complete || image.naturalWidth || image.hidden) return
      const name = image.alt.trim()
      fallback = document.createElement('span')
      fallback.setAttribute('data-cell-avatar', '')
      fallback.dataset.cellType = 'key'
      if (name) {
        const words = name.split(/\s+/)
        const parts = words.length > 1 ? [words[0], words.at(-1)] : words
        fallback.textContent = parts.map(word=>Array.from(word)[0]).join('').toUpperCase()
        fallback.setAttribute('role','img')
        fallback.setAttribute('aria-label',name)
      } else fallback.setAttribute('aria-hidden','true')
      image.hidden = true
      image.after(fallback)
    }
    image.addEventListener('error',failed)
    image.addEventListener('load',()=>{
      if (!fallback) return
      fallback.remove()
      fallback = null
      image.hidden = false
    })
    failed()
  }
})()
