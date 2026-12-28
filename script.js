import { createRuler } from './js/ruler.js'
import { $, all, icon, appendLine } from './js/ui.js'
import { initPreferences, motion } from './js/preferences.js'
import { initTerminal } from './js/terminal.js'
import { initExtras, measure } from './js/extras.js'
import { initContact } from './js/contact.js'
import { sync, loadActivity } from './github-api.js'

const files = [
  ['home', 'Dashboard.jsx', 'react', 'JavaScript JSX', 'início serviços'],
  ['stack', 'TechStack.ts', 'typescript', 'TypeScript', 'tecnologias linguagens'],
  ['projects', 'Projects.ts', 'typescript', 'TypeScript', 'projetos github'],
  ['mentoria', 'Mentoria.py', 'python', 'Python', 'robótica sem limites equipes FLL FTC'],
  ['about', 'about-me.md', 'markdown', 'Markdown', 'sobre mim'],
  ['network', 'Network.tsx', 'react', 'TypeScript JSX', 'contato orçamento'],
  ['extras', 'Extras.js', 'javascript', 'JavaScript', 'temas jogos snippets'],
].map(([id, name, type, language, keywords]) => ({ id, name, type, language, keywords }))
const teams = [
  [
    'Pipeline Surfers',
    'Santa Catarina',
    '2025/26',
    'Champions Award no nacional e Champions Award Finalist no mundial',
  ],
  ['Crazy Tech', 'Ceará', '2023/24', 'Champions Award no regional'],
  ['New Xp', 'Ceará', '2023/24', 'Etapa nacional da FLL'],
  ['Construtores', 'Rio Grande do Sul', '2024/25', 'Etapa nacional da FLL'],
]
$('#teams').innerHTML = teams
  .map(
    ([name, region, season, result]) => `
  <article><h3>${icon('bot')}${name}</h3>
  <small>${region} · ${season}</small><p>${result}</p></article>`,
  )
  .join('')

for (const element of all('[data-icon]')) element.outerHTML = icon(element.dataset.icon)
for (const control of all('button[aria-label], a[aria-label]'))
  control.title = control.getAttribute('aria-label')
for (const link of all('a[href^="https://"]')) {
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
}
function fileLabel(file) {
  return `<span class="${file.type}">${icon(file.type)}</span>${file.name}`
}
const fileLink = (file) => `<a href="#${file.id}" translate="no">${fileLabel(file)}</a>`
$('#files nav').innerHTML = files.map(fileLink).join('')

const editor = $('#editor')
const showRuler = createRuler(editor)
const tabs = $('#tabs')
const drawer = $('#drawer')
const mobile = matchMedia('(max-width: 900px)')
const explorer = $('#explorer')
const opened = [...files]
const trail = []
let pointer = -1
let active

function expand(button, expanded) {
  button.setAttribute('aria-expanded', expanded)
  if (button.getAttribute('aria-controls') === 'project') {
    $('#collapse').title = expanded ? 'Recolher pastas' : 'Expandir pastas'
    $('#collapse').setAttribute('aria-label', $('#collapse').title)
  }
  document.getElementById(button.getAttribute('aria-controls')).inert = !expanded
}
for (const button of all('.folder')) {
  button.onclick = () => expand(button, button.getAttribute('aria-expanded') !== 'true')
}
$('#collapse').onclick = () => {
  const expandAll = $('#project').inert
  all('.folder').forEach((button) => expand(button, expandAll))
}
function setExplorer(show) {
  if (mobile.matches) {
    explorer.hidden = false
    if (show) drawer.showModal()
    else drawer.close()
  } else explorer.hidden = !show
  all('[data-toggle="explorer"], #menu').forEach((b) => b.setAttribute('aria-expanded', show))
}
function layout() {
  drawer.close()
  if (mobile.matches) drawer.append(explorer)
  else drawer.before(explorer)
  setExplorer(!mobile.matches)
}
mobile.onchange = layout
layout()
drawer.onclose = () => $('#menu').setAttribute('aria-expanded', 'false')
for (const button of all('[data-toggle="explorer"], #menu, #dismiss')) {
  button.onclick = () => setExplorer(mobile.matches ? !drawer.open : explorer.hidden)
}

const finder = $('#finder')
const search = $('#finder input')
const normalize = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
function filter() {
  const results = files.filter((file) =>
    normalize(file.name + ' ' + file.keywords).includes(normalize(search.value.trim())),
  )
  $('#finder nav').innerHTML = results.map(fileLink).join('') || '<p>Nenhum arquivo encontrado.</p>'
}
search.oninput = filter
finder.onkeydown = (e) => {
  const links = all('#finder a')
  if (e.key === 'Enter' && e.target === search) links[0]?.click()
  if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !links.length) return
  e.preventDefault()
  const index = links.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1)
  if (index === -1) search.focus()
  else links.at(index < 0 ? -1 : index % links.length).focus()
}

function showDialog(id) {
  if (id === 'finder') {
    search.value = ''
    filter()
  }
  $('#' + id).showModal()
}
for (const button of all('[data-dialog]')) button.onclick = () => showDialog(button.dataset.dialog)
for (const dialog of all('dialog')) {
  if (!['drawer', 'finder'].includes(dialog.id)) {
    const close = document.createElement('button')
    close.className = 'tool close'
    close.setAttribute('aria-label', 'Fechar')
    close.innerHTML = icon('x')
    close.onclick = () => dialog.close()
    dialog.append(close)
  }
  dialog.onclick = (e) => {
    if (e.target === dialog) {
      const box = dialog.getBoundingClientRect()
      if (
        e.clientX < box.left ||
        e.clientX > box.right ||
        e.clientY < box.top ||
        e.clientY > box.bottom
      )
        dialog.close()
    }
  }
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (!$('dialog[open]')) showDialog('finder')
  }
})

function drawTabs() {
  tabs.innerHTML = opened
    .map(
      (file) => `<div>${fileLink(file)}
    <button aria-label="Fechar ${file.name}" data-close="${file.id}">${icon('x')}</button></div>`,
    )
    .join('')
}
function closeFile(id) {
  const i = opened.findIndex((file) => file.id === id)
  if (i < 0) return
  opened.splice(i, 1)
  drawTabs()
  openFile(active === id ? ((opened[i] ?? opened[i - 1])?.id ?? 'empty') : active)
  const target = $('#tabs [aria-current]') || $('#empty button')
  target.focus({ preventScroll: true })
}
tabs.onclick = (e) => {
  const button = e.target.closest('button')
  if (button) closeFile(button.dataset.close)
}
tabs.onkeydown = (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Delete'].includes(e.key)) return
  e.preventDefault()
  const id = e.target.closest('div').querySelector('a').hash.slice(1)
  if (e.key === 'Delete') return closeFile(id)
  const index = opened.findIndex((file) => file.id === id)
  const next = { Home: 0, End: -1, ArrowLeft: index - 1, ArrowRight: (index + 1) % opened.length }
  openFile(opened.at(next[e.key]).id)
  $('#tabs [aria-current]').focus({ preventScroll: true })
}

function openFile(id, record = true) {
  const file = files.find((f) => f.id === id)
  if (!file && id !== 'empty') return
  restoreEditor()
  const changed = active !== id
  if (changed && active) {
    const previous = files.find((f) => f.id === active)
    if (previous) previous.scroll = editor.scrollTop
  }
  if (record && changed) {
    trail.splice(++pointer, Infinity, id)
    if (active && location.hash !== '#' + id) history.pushState(null, '', '#' + id)
  }
  active = id
  if (file && !opened.includes(file)) {
    opened.push(file)
    drawTabs()
  }
  $('#back').disabled = pointer <= 0
  $('#forward').disabled = pointer >= trail.length - 1
  all('#views > section').forEach((section) => (section.hidden = section.id !== id))
  all('#tabs a, #files a, .rail a').forEach((link) => {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
  $('#filename').innerHTML = file ? fileLabel(file) : 'Sem arquivo'
  $('#lang').textContent = file?.language || ''
  document.title = `${file?.name ?? 'NobreIDE'} · João Miguel Nobre Barros`
  $('#tabs [aria-current]')?.parentElement.scrollIntoView({
    inline: 'nearest',
    block: 'nearest',
    behavior: motion() && changed ? 'smooth' : 'instant',
  })
  if (!changed) return
  if (file)
    all('[aria-controls="project"], [aria-controls="files"]').forEach((b) => expand(b, true))
  editor.scrollTop = file?.scroll || 0
  showRuler(file)
  measure()
  if (id === 'projects') loadActivity()
  if (file) appendLine($('#log'), 'Aberto src/' + file.name)
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]')
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  const transferFocus = link.closest('dialog') || editor.contains(link)
  $('dialog[open]')?.close()
  if (link.hash !== '#editor') openFile(link.hash.slice(1))
  if (transferFocus || link.hash === '#editor') editor.focus({ preventScroll: true })
})
function travel(step) {
  const id = trail[pointer + step]
  if (!id) return
  pointer += step
  history.pushState(null, '', '#' + id)
  openFile(id, false)
}
$('#back').onclick = () => travel(-1)
$('#forward').onclick = () => travel(1)
window.onpopstate = () => openFile(location.hash.slice(1) || 'home')
$('#logo').onclick = () => openFile('home')

$('#seeActivity').onclick = () => {
  const heading = $('#githubHeading')
  heading.focus({ preventScroll: true })
  heading.scrollIntoView({ behavior: motion() ? 'smooth' : 'instant', block: 'start' })
}

const demo = $('#feedbackDemo')
const departments = all('#feedbackDemo input')
function updateDemo() {
  const done = departments.filter((input) => input.checked).length
  demo.querySelector('output').textContent = [
    '0 de 2 · Aguardando as duas avaliações.',
    '1 de 2 · Falta a avaliação de ' +
      departments.find((input) => !input.checked)?.parentElement.textContent.trim() +
      '.',
    '2 de 2 · Neste ponto, o bot gera o relatório em PNG.',
  ][done]
}
demo.onchange = updateDemo
$('#restartDemo').onclick = () => {
  departments.forEach((input) => (input.checked = input.defaultChecked))
  updateDemo()
}
updateDemo()

initPreferences()
const unlock = initExtras()
const restoreEditor = initTerminal(openFile, unlock)
initContact()
drawTabs()
const initial = location.hash.slice(1)
openFile(files.some((f) => f.id === initial) ? initial : 'home')
$('#sync').onclick = $('#refresh').onclick = () => sync(true)
sync()
