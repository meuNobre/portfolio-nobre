import { $, appendLine, notify } from './js/ui.js'

const account = 'meuNobre'
let pending = false
let synced = 0
let activityRequest

async function repositories() {
  const repos = []
  for (let page = 1; ; page++) {
    const response = await fetch(
      `https://api.github.com/users/${account}/repos?per_page=100&page=${page}`,
      {
        signal: AbortSignal.timeout(8000),
      },
    )
    if (!response.ok) throw new Error('GitHub indisponível')
    const items = await response.json()
    if (!Array.isArray(items)) throw new Error('Resposta inesperada')
    repos.push(...items)
    if (items.length < 100) return repos
  }
}

export async function sync(manual = false) {
  if (pending) return
  if (manual && synced && Date.now() - synced < 5000) {
    if (!$('#toast').textContent) notify('O GitHub foi atualizado há poucos segundos.')
    return
  }
  pending = true
  $('#sync').setAttribute('aria-busy', 'true')
  $('#gitStatus').textContent = 'GitHub…'
  if (manual) {
    activityRequest = null
    if (!$('#projects').hidden) loadActivity()
  }
  try {
    const repos = await repositories()
    const total = (field) => repos.reduce((sum, repo) => sum + repo[field], 0)
    $('#repoStats').textContent =
      `${repos.length} repositórios públicos · ${total('stargazers_count')} estrelas · ${total('forks_count')} forks`
    synced = Date.now()
    $('#gitStatus').textContent = 'GitHub online'
    if (manual) notify('Repositórios atualizados.')
    else appendLine($('#log'), 'GitHub conectado a @' + account)
  } catch {
    $('#gitStatus').textContent = 'GitHub offline'
    if (!synced)
      $('#repoStats').textContent =
        'Repositórios indisponíveis. Use o botão de sincronizar para tentar novamente.'
    if (manual) notify('GitHub indisponível. Tente novamente mais tarde.')
  } finally {
    pending = false
    $('#sync').removeAttribute('aria-busy')
  }
}

const dayLabel = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const monthLabel = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })

function drawCalendar(contributions) {
  if (!Array.isArray(contributions) || contributions.length < 365 || contributions.length > 372)
    throw new Error('Calendário incompleto')
  const days = contributions.map(({ date, count, level }) => {
    const time = Date.parse(date + 'T00:00:00Z')
    if (
      !Number.isFinite(time) ||
      !Number.isInteger(count) ||
      count < 0 ||
      !Number.isInteger(level) ||
      level < 0 ||
      level > 4
    )
      throw new Error('Dia inválido')
    return { date: new Date(time), count, level }
  })
  const count = days.reduce((sum, day) => sum + day.count, 0)
  const chart = $('#activity')
  const grid = chart.querySelector('.calendar')
  const start = days[0].date.getUTCDay()
  const weeks = Math.ceil((days.length + start) / 7)
  grid.style.setProperty('--weeks', weeks)
  const fragment = document.createDocumentFragment()
  const cells = []
  let lastMonth = -4
  for (const [index, day] of days.entries()) {
    const week = Math.floor((start + index) / 7)
    if (week - lastMonth >= 3 && week < weeks - 2 && day.date.getUTCDate() <= 7) {
      const label = document.createElement('span')
      label.textContent = monthLabel.format(day.date).slice(0, 3)
      label.style.gridArea = `1 / ${week + 1}`
      fragment.append(label)
      lastMonth = week
    }
    const cell = document.createElement('i')
    cell.className = 'level-' + day.level
    cell.style.gridArea = `${day.date.getUTCDay() + 2} / ${week + 1}`
    cell.dataset.index = index
    cells.push(cell)
    fragment.append(cell)
  }
  grid.replaceChildren(fragment)
  let selected
  function show(index) {
    if (!days[index]) return
    cells[selected]?.classList.remove('selected')
    selected = index
    const { date, count } = days[index]
    cells[index].classList.add('selected')
    $('#dayInfo').textContent =
      `${dayLabel.format(date)} · ${count} ${count === 1 ? 'contribuição' : 'contribuições'}`
  }
  grid.onpointerover = grid.onclick = (e) => show(Number(e.target.dataset.index))
  grid.onkeydown = (e) => {
    const step = {
      ArrowLeft: -7,
      ArrowRight: 7,
      ArrowUp: -1,
      ArrowDown: 1,
      Home: -selected,
      End: days.length - 1 - selected,
    }
    if (!Object.hasOwn(step, e.key)) return
    e.preventDefault()
    show(selected + step[e.key])
  }
  const last = days.findLastIndex((day) => day.count > 0)
  show(last < 0 ? days.length - 1 : last)
  chart.querySelector('figcaption').textContent =
    `${count.toLocaleString('pt-BR')} ${count === 1 ? 'contribuição' : 'contribuições'} no último ano · públicas e privadas`
  $('#calendarDate').textContent = `Até ${dayLabel.format(days.at(-1).date)}`
  chart.hidden = false
}

export function loadActivity() {
  if (activityRequest) return
  const request = fetch('assets/activity.json', {
    signal: AbortSignal.timeout(8000),
    cache: 'no-cache',
  })
    .then((response) => {
      if (!response.ok) throw new Error('Calendário indisponível')
      return response.json()
    })
    .then((data) => {
      if (activityRequest === request) drawCalendar(data)
    })
    .catch(() => {
      if (activityRequest !== request) return
      activityRequest = null
      $('#activity').hidden = true
      appendLine($('#log'), 'Calendário indisponível. Consulte o perfil no GitHub.')
    })
  activityRequest = request
}
