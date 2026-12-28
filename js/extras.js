import { $, all, read, save, notify } from './ui.js'

function fibonacci(n) {
  let previous = 0
  let current = 1
  for (let i = 0; i < n; i++) {
    const next = previous + current
    previous = current
    current = next
  }
  return previous
}

function quickSort(values) {
  if (values.length < 2) return values
  const [pivot, ...rest] = values
  const left = rest.filter((n) => n < pivot)
  const right = rest.filter((n) => n >= pivot)
  return [...quickSort(left), pivot, ...quickSort(right)]
}

function binarySearch(values, target) {
  let low = 0
  let high = values.length - 1
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    if (values[mid] === target) return mid
    if (values[mid] < target) low = mid + 1
    else high = mid - 1
  }
  return -1
}

const examples = [
  ['Fibonacci', fibonacci, [10]],
  ['Quick Sort', quickSort, [[64, 34, 25, 12, 22]]],
  ['Binary Search', binarySearch, [[1, 3, 5, 7, 9, 11], 7]],
]

function initSnippets() {
  for (const [name, fn, args] of examples) {
    const button = document.createElement('button')
    button.textContent = name
    $('#snippets').append(button)
    button.onclick = () => {
      for (const item of all('#snippets button')) item.setAttribute('aria-pressed', item === button)
      const input = args.map((value) => JSON.stringify(value)).join(', ')
      const source = `${fn}\n\n${fn.name}(${input})`
      $('#code').innerHTML = Prism.highlight(source, Prism.languages.javascript, 'javascript')
      $('#result').textContent = ''
      $('#run').onclick = () => ($('#result').textContent = '→ ' + JSON.stringify(fn(...args)))
    }
  }
  $('#snippets button').click()
}

let frame
export function measure() {
  cancelAnimationFrame(frame)
  if ($('#extras').hidden || document.hidden) return
  const start = performance.now()
  let frames = 0
  const monitor = $('#performance')
  monitor.textContent = 'Medindo quadros por segundo…'
  function sample(now) {
    frames++
    if (now - start < 1000) {
      frame = requestAnimationFrame(sample)
      return
    }
    const fps = Math.round((frames * 1000) / (now - start))
    const load = performance.getEntriesByType('navigation')[0]?.loadEventEnd
    const memory = performance.memory?.usedJSHeapSize
    const heap = memory ? Math.round(memory / 1048576) + ' MB' : 'indisponível'
    monitor.textContent = `${fps} FPS · Memória JS ${heap} · Carregamento ${load ? Math.round(load) + ' ms' : 'pendente'}`
  }
  frame = requestAnimationFrame(sample)
}

export function initExtras() {
  initSnippets()
  $('#measure').onclick = measure
  document.addEventListener('visibilitychange', measure)
  const eggs = all('#eggs li')
  const saved = read('eggs', [])
  const found = new Set(Array.isArray(saved) ? saved.filter((id) => eggs[id - 1]) : [])
  function paint() {
    eggs.forEach((egg, index) => egg.classList.toggle('found', found.has(index + 1)))
    $('#count').textContent = `${found.size}/${eggs.length}`
    $('#stats').textContent =
      `${all('#files a').length} arquivos · ${all('[data-repo]').length} projetos em destaque · ${all('#teams article').length} equipes · ${examples.length} algoritmos`
  }
  paint()
  function unlock(id) {
    if (found.has(id)) return
    found.add(id)
    save('eggs', [...found])
    paint()
    notify(
      found.size === eggs.length
        ? 'Você encontrou os 5 segredos!'
        : 'Segredo encontrado — ' + eggs[id - 1].textContent,
    )
  }
  function repeated(selector, count, id) {
    let clicks = 0
    let last = 0
    $(selector).addEventListener('click', () => {
      const now = performance.now()
      clicks = now - last < 1400 ? clicks + 1 : 1
      last = now
      if (clicks === count) unlock(id)
    })
  }
  repeated('#logo', 3, 1)
  repeated('#sync', 5, 4)
  let sequence = ''
  function arrow(direction) {
    sequence = (sequence + direction).slice(-4)
    if (sequence === 'uudd') unlock(3)
  }
  $('#up').onclick = () => arrow('u')
  $('#down').onclick = () => arrow('d')
  $('#shortcut').onclick = () => unlock(5)
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyD') {
      e.preventDefault()
      unlock(5)
    }
    if (e.target.closest('input:not(#command),textarea,dialog')) return
    if (e.key === 'ArrowUp') arrow('u')
    else if (e.key === 'ArrowDown') arrow('d')
    else sequence = ''
  })
  return unlock
}
