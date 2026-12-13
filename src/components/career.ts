// Measure only the visible characters. Revealing the existing text keeps line
// breaks, selection and the button position stable throughout the animation.
function visibleCharacters(excerpt: HTMLElement) {
  const bounds = excerpt.getBoundingClientRect()
  const range = document.createRange()
  const frames = []
  const text = document.createTreeWalker(excerpt, NodeFilter.SHOW_TEXT)
  let node: Node | null
  while ((node = text.nextNode())) {
    const value = node.textContent ?? ''
    if (!value.trim()) continue
    for (let i = 0; i < value.length; i++) {
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const rect = range.getBoundingClientRect()
      if (rect.top >= bounds.bottom) return frames
      if (rect.width === 0) continue
      frames.push({
        char: value[i],
        center: rect.left + rect.width / 2 - bounds.left,
        x: rect.right - bounds.left,
        y: rect.top - bounds.top,
        height: rect.height,
      })
    }
  }
  return frames
}

function delayAfter(char: string) {
  if (/[.!?]/.test(char)) return 290 + Math.random() * 150
  if (char === ',') return 155 + Math.random() * 85
  if (char === ' ') return 85 + Math.random() * 65
  return 55 + Math.random() * 45
}

function prepareTyping(excerpt: HTMLElement, motion: MediaQueryList) {
  const paper = excerpt.parentElement!
  let frames: ReturnType<typeof visibleCharacters> | undefined
  let index = 0
  let timer: number | undefined
  let width = 0

  function finish() {
    observer.disconnect()
    window.clearTimeout(timer)
    window.removeEventListener('resize', resize)
    motion.removeEventListener('change', finish)
    frames = undefined
    paper.style.removeProperty('--dots')
    delete excerpt.dataset.typing
    excerpt.style.removeProperty('--caret-x')
    excerpt.style.removeProperty('--caret-y')
    excerpt.style.removeProperty('--caret-height')
  }

  function resize() {
    if (excerpt.clientWidth !== width) finish()
  }

  function typeNext() {
    const frame = frames?.[index++]
    if (!frame) return finish()
    excerpt.style.setProperty('--caret-x', frame.x + 'px')
    excerpt.style.setProperty('--caret-y', frame.y + 'px')
    excerpt.style.setProperty('--caret-height', frame.height + 'px')
    timer = window.setTimeout(typeNext, delayAfter(frame.char))
  }

  const observer = new IntersectionObserver(([entry]) => {
    window.clearTimeout(timer)
    if (!entry.isIntersecting || !excerpt.dataset.typing) return
    if (!frames) {
      width = excerpt.clientWidth
      frames = visibleCharacters(excerpt)
      // Draw the unwritten text once. The opaque reveal covers each dot in turn.
      const dots = frames
        .filter(({ char }) => char !== ' ')
        .map(({ center, y, height }) => `${center}px ${y + height * 0.56}px`)
      paper.style.setProperty('--dots', dots.join(','))
      window.addEventListener('resize', resize)
      excerpt.dataset.typing = 'running'
    }
    typeNext()
  })
  motion.addEventListener('change', finish)
  excerpt.dataset.typing = 'waiting'
  observer.observe(excerpt)
  return finish
}

export function initCareer() {
  const career = document.querySelector<HTMLElement>('#career')!
  const excerpt = career.querySelector<HTMLElement>('#career-excerpt')!
  const story = career.querySelector<HTMLElement>('#career-story')!
  const toggle = career.querySelector('button')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const finishTyping = motion.matches ? undefined : prepareTyping(excerpt, motion)
  story.setAttribute('aria-hidden', 'true')
  delete career.dataset.pending
  toggle.hidden = false

  let transition: Animation | undefined
  toggle.addEventListener('click', (event) => {
    finishTyping?.()
    const opening = toggle.getAttribute('aria-expanded') === 'false'
    const from = story.getBoundingClientRect().height
    transition?.cancel()
    toggle.setAttribute('aria-expanded', String(opening))
    story.setAttribute('aria-hidden', String(!opening))
    const to = story.getBoundingClientRect().height
    // The button moves below the full story. Keep keyboard readers at its beginning.
    if (opening && event.detail === 0) {
      story.tabIndex = -1
      story.focus({ preventScroll: true })
      story.firstElementChild!.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    }
    if (!opening) story.removeAttribute('tabindex')
    if (!opening && toggle.getBoundingClientRect().top < 0) {
      career.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' })
    }
    if (!motion.matches) {
      transition = story.animate([{ height: from + 'px' }, { height: to + 'px' }], {
        duration: opening ? 360 : 275,
        easing: 'cubic-bezier(.22,.75,.22,1)',
      })
    }
  })
}
