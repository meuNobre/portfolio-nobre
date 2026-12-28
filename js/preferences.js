import { $, all, read, save, notify } from './ui.js'

export const themes = ['default', 'purple', 'matrix', 'sunset']
const options = { theme: 'default', animate: true, stars: true, ...read('settings', {}) }
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export const motion = () => options.animate && !options.reduce && !reduced.matches

function apply() {
  const root = document.documentElement
  root.dataset.theme = options.theme
  root.classList.toggle('contrast', !!options.contrast)
  root.classList.toggle('still', !motion())
  $('.stars').hidden = !options.stars
  for (const input of all('[data-pref]')) input.checked = !!options[input.dataset.pref]
  for (const button of all('[data-color]')) {
    button.setAttribute('aria-pressed', button.dataset.color === options.theme)
  }
  $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--editor').trim()
}

export function setTheme(theme) {
  if (!themes.includes(theme)) return 'Temas disponíveis — ' + themes.join(', ')
  options.theme = theme
  save('settings', options)
  apply()
  return 'Tema ativo — ' + theme
}

let context
async function sound(hover = false) {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') await context.resume()
    const tone = context.createOscillator()
    const gain = context.createGain()
    const now = context.currentTime
    tone.frequency.value = hover ? 490 : 740
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(hover ? 0.012 : 0.04, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
    tone.connect(gain).connect(context.destination)
    tone.start()
    tone.stop(now + 0.1)
  } catch {
    options.sound = false
    apply()
    notify('Áudio indisponível neste navegador.')
  }
}

export function initPreferences() {
  for (const wrapper of all('.themes')) {
    wrapper.innerHTML = themes
      .map((theme) => `<button data-color="${theme}">${theme}</button>`)
      .join('')
    wrapper.onclick = (event) => setTheme(event.target.dataset.color)
  }
  for (const input of all('[data-pref]')) {
    input.onchange = () => {
      options[input.dataset.pref] = input.checked
      save('settings', options)
      apply()
      if (input.checked && input.dataset.pref === 'sound') sound()
    }
  }
  reduced.addEventListener('change', apply)
  apply()
  $('#testSound').onclick = () => sound()
  document.addEventListener('click', (e) => {
    if (options.sound && e.target.closest('button:not(#testSound), a')) sound()
  })
  document.addEventListener('pointerover', (e) => {
    const target = e.target.closest('button, a')
    if (options.sound && e.pointerType === 'mouse' && target && !target.contains(e.relatedTarget))
      sound(true)
  })
}
