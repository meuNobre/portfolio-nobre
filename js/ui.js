export const $ = (selector) => document.querySelector(selector)
export const all = (selector) => [...document.querySelectorAll(selector)]
export const icon = (name) =>
  `<svg aria-hidden="true" class="icon"><use href="assets/icons.svg#${name}"/></svg>`

export function appendLine(panel, message) {
  const line = document.createElement('div')
  line.textContent = message
  panel.append(line)
  if (panel.childElementCount > 100) panel.firstElementChild.remove()
  panel.scrollTop = panel.scrollHeight
}

let timer
export function notify(message) {
  appendLine($('#log'), message)
  const toast = $('#toast')
  const modal = $('dialog[open]')
  const container = modal || document.body
  container.append(toast)
  toast.textContent = message
  clearTimeout(timer)
  timer = setTimeout(() => (toast.textContent = ''), 4000)
}

export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('nobre:' + key)) ?? fallback
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem('nobre:' + key, JSON.stringify(value))
  } catch {
    // A sessão continua funcionando quando o navegador bloqueia o armazenamento.
  }
}
