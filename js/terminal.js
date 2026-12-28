import { $, all, appendLine } from './ui.js'
import { themes, setTheme } from './preferences.js'

const commands = {
  about: ['about', 'Sobre João Miguel'],
  projects: [
    'projects',
    'MyFeedback · Bolão da Copa · Gestão de recursos · Cloud Bot · LibraryManager · Path Planner',
  ],
  skills: ['stack', 'Python · JavaScript · Java · Flask · Node.js · MySQL'],
  contact: ['network', 'nobrecoding@gmail.com · @nobredoscodigos'],
  mentor: ['mentoria', 'Mentoria de robótica'],
  extras: ['extras', 'Temas, snippets e easter eggs'],
  home: ['home', 'Dashboard'],
}

export function initTerminal(open, unlock) {
  const terminal = $('#terminal')
  const input = $('#command')
  const history = $('#history')
  const consolePanel = $('#console')
  const log = $('#log')
  const entries = []
  let index = 0
  let draft = ''

  function selectShell(active) {
    consolePanel.hidden = !active
    log.hidden = active
    $('#shell').setAttribute('aria-pressed', active)
    $('#output').setAttribute('aria-pressed', !active)
    if (active) input.focus()
    else log.scrollTop = log.scrollHeight
  }

  function toggle(visible) {
    terminal.hidden = !visible
    all('[data-toggle="terminal"]').forEach((button) =>
      button.setAttribute('aria-expanded', visible),
    )
    if (visible) selectShell(true)
    else {
      maximize(false)
      $('#editor').focus()
    }
  }

  function maximize(enabled) {
    terminal.classList.toggle('maximized', enabled)
    const title = enabled ? 'Restaurar terminal' : 'Maximizar terminal'
    $('#maximize').title = title
    $('#maximize').setAttribute('aria-label', title)
  }

  for (const button of all('[data-toggle="terminal"]')) {
    button.onclick = () => toggle(terminal.hidden)
    button.setAttribute('aria-expanded', 'true')
  }
  $('#shell').onclick = () => selectShell(true)
  $('#output').onclick = () => selectShell(false)
  $('#clear').onclick = () => {
    if (log.hidden) {
      terminal.classList.remove('reading')
      history.replaceChildren()
      input.focus()
    } else log.replaceChildren()
  }
  $('#maximize').onclick = () => maximize(!terminal.classList.contains('maximized'))
  consolePanel.onclick = () => {
    if (!window.getSelection().toString()) input.focus()
  }
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.code === 'Backquote' && !$('dialog[open]')) {
      e.preventDefault()
      toggle(terminal.hidden || document.activeElement !== input)
    }
  })

  function execute(raw) {
    const [name, arg] = raw.toLowerCase().split(/\s+/)
    if (Object.hasOwn(commands, name)) {
      const [file, title] = commands[name]
      open(file)
      return title
    }
    switch (name) {
      case 'help':
        return (
          'Abrir arquivos — ' +
          Object.keys(commands).join(' · ') +
          '\nOutros — whoami · clear · theme [' +
          themes.join(' | ') +
          ']\nUse ↑ e ↓ para navegar no histórico.'
        )
      case 'whoami':
        return 'João Miguel Nobre Barros · Desenvolvedor Full Stack · Sites, sistemas e automações · Fortaleza, CE'
      case 'theme':
        return setTheme(
          arg ||
            themes[(themes.indexOf(document.documentElement.dataset.theme) + 1) % themes.length],
        )
      case 'nobre':
        unlock(2)
        return 'Código secreto encontrado!'
      case 'clear':
        history.replaceChildren()
        return ''
      default:
        return 'Comando desconhecido. Digite help para ver a lista.'
    }
  }

  $('#prompt').onsubmit = (event) => {
    event.preventDefault()
    const command = input.value.trim()
    if (!command) return
    entries.push(command)
    if (entries.length > 100) entries.shift()
    index = entries.length
    draft = input.value = ''
    appendLine(history, 'nobre@portfolio:~$ ' + command)
    const response = execute(command)
    terminal.classList.toggle('reading', response.includes('\n') || response.length > 50)
    if (response) appendLine(history, response)
    consolePanel.scrollTop = consolePanel.scrollHeight
  }

  input.oninput = () => {
    if (input.value.trim().toLowerCase() === 'nobre') unlock(2)
  }
  input.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    if (index === entries.length) draft = input.value
    index = Math.max(0, Math.min(entries.length, index + (e.key === 'ArrowUp' ? -1 : 1)))
    input.value = entries[index] ?? draft
    input.setSelectionRange(input.value.length, input.value.length)
  }
  return () => {
    maximize(false)
    terminal.classList.remove('reading')
  }
}
