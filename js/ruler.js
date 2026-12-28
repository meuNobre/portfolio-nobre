import { $ } from './ui.js'
import { motion } from './preferences.js'

// A régua mede a página renderizada. Cada arquivo conserva a posição do clique.
export function createRuler(editor) {
  const lines = $('#lines')
  const views = $('#views')
  const input = $('#jump input')
  const position = $('#position')
  let file
  let lineHeight

  function setCursor(row, column) {
    const line = Math.min(lines.childElementCount, Math.max(1, row))
    if (file) Object.assign(file, { line, column })
    lines.querySelector('.current')?.classList.remove('current')
    lines.children[line - 1]?.classList.add('current')
    position.textContent = `Ln ${line}, Col ${column}`
    input.value = line
  }

  function resize() {
    if (!editor.clientHeight) return
    lineHeight = parseFloat(getComputedStyle(lines).lineHeight)
    const count = Math.max(1, Math.floor(views.offsetHeight / lineHeight))
    if (count !== lines.childElementCount) {
      lines.innerHTML = Array.from(
        { length: count },
        (_, i) => `<button tabindex="-1" aria-label="Linha ${i + 1}">${i + 1}</button>`,
      ).join('')
      input.max = count
    }
    setCursor(file?.line || 1, file?.column || 1)
  }

  function goToLine(row) {
    setCursor(row, 1)
    editor.scrollTo({ top: (row - 1) * lineHeight, behavior: motion() ? 'smooth' : 'instant' })
  }

  $('#jump form').onsubmit = (event) => {
    event.preventDefault()
    $('#jump').close()
    goToLine(input.valueAsNumber)
  }
  lines.onclick = (event) => {
    if (event.target.matches('button')) goToLine(Number(event.target.textContent))
  }
  views.addEventListener('click', (e) => {
    if (!e.detail) return
    const rect = views.getBoundingClientRect()
    const row = Math.floor((e.clientY - rect.top) / lineHeight)
    const column = Math.floor((e.clientX - rect.left) / 8)
    setCursor(1 + row, 1 + Math.max(0, column))
  })
  new ResizeObserver(resize).observe(views)
  return (current) => {
    file = current
    resize()
  }
}
