// Horizontal travel belongs to the panorama. Vertical scrolling stays on the page.
export function setupViewer(scene: HTMLElement, reduced: MediaQueryList) {
  const stage = scene.parentElement!
  const figure = stage.closest('figure')!
  const expand = figure.querySelector<HTMLButtonElement>('#expand')!
  const caption = figure.querySelector('figcaption')!
  const desktop = matchMedia('(min-width: 851px)')
  let expanded = false
  let previousY = 0
  let pageWidth = 0
  let transition: Animation | undefined

  function size(center: number) {
    pageWidth = document.documentElement.clientWidth
    // Keep fine details legible on a phone without stretching the city vertically.
    const panorama = Math.max(pageWidth, Math.min(720, pageWidth * 2))
    figure.style.width = expanded && !desktop.matches ? pageWidth + 'px' : ''
    scene.style.width = expanded && panorama > pageWidth ? panorama + 'px' : ''
    stage.toggleAttribute('data-movable', expanded && panorama > pageWidth)
    stage.scrollLeft = expanded ? center * panorama - pageWidth / 2 : 0
  }

  function expandedScrollTop() {
    const top = stage.getBoundingClientRect().top + window.scrollY
    if (desktop.matches) {
      // Keep the entire introduction if it fits above the city and the next heading.
      const spaceAbove = window.innerHeight - figure.offsetHeight - 112
      if (spaceAbove >= top) return 0
      return top - Math.max(16, Math.min(84, spaceAbove))
    }
    const room = window.innerHeight - caption.offsetHeight - 24
    const height = stage.offsetHeight
    const offset =
      height > room
        ? Math.max(Math.min((height - room) / 2, height * 0.068), height * 0.77 - room)
        : (height - room) / 2
    return top + Math.max(-100, offset)
  }

  function toggle() {
    transition?.cancel()
    const before = scene.getBoundingClientRect()
    expanded = !expanded
    if (expanded) previousY = window.scrollY
    figure.toggleAttribute('data-expanded', expanded)
    expand.setAttribute('aria-expanded', String(expanded))
    expand.title = expanded ? 'Collapse panorama' : 'Expand panorama'
    expand.setAttribute('aria-label', expand.title)
    size(0.53)
    window.scrollTo({
      top: expanded ? expandedScrollTop() : previousY,
      behavior: 'instant',
    })
    expand.focus({ preventScroll: true })
    if (reduced.matches) return
    // Animate the entire drawing on phones so it grows before its sides leave the frame.
    const target = expanded && stage.scrollWidth > stage.clientWidth ? scene : stage
    const after = target.getBoundingClientRect()
    const from = `translate(${before.left - after.left}px,${before.top - after.top}px) scale(${before.width / after.width})`
    transition = target.animate([{ transform: from }, { transform: 'none' }], {
      duration: 420,
      easing: 'cubic-bezier(.22,.75,.22,1)',
    })
    caption.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 210,
      delay: 120,
      fill: 'backwards',
    })
  }

  expand.hidden = false
  expand.onclick = toggle
  scene.onclick = () => {
    if (!expanded) toggle()
  }
  figure.onkeydown = (event) => {
    if (!expanded || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Escape') toggle()
    else if (event.target instanceof HTMLInputElement) return
    else if (event.key === 'ArrowLeft') stage.scrollLeft -= 70
    else if (event.key === 'ArrowRight') stage.scrollLeft += 70
    else return
    event.preventDefault()
  }

  // Touch and trackpad use native scrolling, including inertia and page zoom.
  let startX = 0,
    startScroll = 0
  stage.onpointerdown = (event) => {
    if (!stage.hasAttribute('data-movable') || event.pointerType !== 'mouse' || event.button !== 0)
      return
    startX = event.clientX
    startScroll = stage.scrollLeft
    stage.setPointerCapture(event.pointerId)
    stage.toggleAttribute('data-dragging', true)
  }
  stage.onpointermove = (event) => {
    if (stage.hasPointerCapture(event.pointerId) && event.pointerType === 'mouse')
      stage.scrollLeft = startScroll + startX - event.clientX
  }
  stage.onlostpointercapture = () => stage.removeAttribute('data-dragging')

  function resizePanorama() {
    if (!expanded || pageWidth === document.documentElement.clientWidth) return
    const center =
      stage.scrollWidth > stage.clientWidth
        ? (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth
        : 0.53
    size(center)
  }

  // Changing the panorama width can also change the observed document height.
  new ResizeObserver(() => {
    if (expanded && pageWidth !== document.documentElement.clientWidth)
      requestAnimationFrame(resizePanorama)
  }).observe(document.documentElement)
}
