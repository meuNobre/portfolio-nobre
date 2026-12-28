import { test, before, after, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import axe from 'axe-core'
import { readFile } from 'node:fs/promises'

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:5501'
let browser, page, errors
const ids = ['home', 'stack', 'projects', 'mentoria', 'about', 'network', 'extras']
const click = (selector) => page.click(selector)
const tab = (id) => click(`#tabs [href="#${id}"]`)
const visible = (id) => page.waitForSelector('#' + id)
const command = async (text) => {
  await page.fill('#command', text)
  await page.press('#command', 'Enter')
}

before(async () => {
  browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
})
after(() => browser?.close())
beforeEach(async () => {
  errors = []
  page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(3500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) errors.push(message.text())
  })
  await page.route('https://api.github.com/**', (route) => route.fulfill({ json: [] }))
  await page.route('**/assets/activity.json', (route) => {
    const contributions = Array.from({ length: 365 }, (_, index) => ({
      date: new Date(Date.UTC(2025, 0, index + 1)).toISOString().slice(0, 10),
      count: index === 310 ? 12 : 0,
      level: index === 310 ? 4 : 0,
    }))
    return route.fulfill({ json: contributions })
  })
  await page.route('**/api/contact', (route) => route.fulfill({ json: { success: false } }))
  await page.goto(url)
  await visible('filename')
})
afterEach(async () => {
  await page.close()
  assert.deepEqual(errors, [])
})

test('abas, histórico, número de linha e busca por teclado', async () => {
  for (const id of ids) {
    await tab(id)
    await visible(id)
    assert.equal(await page.getAttribute('#files [aria-current]', 'href'), '#' + id)
  }
  await click('#lines button:nth-child(8)')
  assert.equal(await page.textContent('#position'), 'Ln 8, Col 1')
  await click('#position')
  await page.fill('#jump input', '12')
  await page.press('#jump input', 'Enter')
  assert.equal(await page.textContent('#position'), 'Ln 12, Col 1')
  await click('#back')
  await visible('network')
  await click('#forward')
  await visible('extras')
  for (const id of ids) await click(`[data-close="${id}"]`)
  await visible('empty')
  await page.keyboard.press('Control+k')
  await page.keyboard.type('orcamento')
  await page.keyboard.press('Enter')
  await visible('network')
  await click('#files [href="#projects"]')
  await page.press('#tabs [aria-current]', 'ArrowLeft')
  await visible('network')
  await click('#maximize')
  await page.waitForSelector('#editor', { state: 'hidden' })
  await tab('projects')
  await visible('projects')
})

test('comandos, histórico, rascunho e limpeza', async () => {
  await command('help')
  assert.match(await page.textContent('#history'), /whoami/)
  for (const [name, file] of Object.entries({
    about: 'about',
    projects: 'projects',
    skills: 'stack',
    contact: 'network',
  })) {
    await command(name)
    await visible(file)
  }
  await command('whoami')
  assert.match(await page.textContent('#history'), /João Miguel/)
  await page.fill('#command', 'rascunho')
  await page.keyboard.press('ArrowUp')
  assert.equal(await page.inputValue('#command'), 'whoami')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.inputValue('#command'), 'rascunho')
  await command('theme matrix')
  assert.equal(await page.getAttribute('html', 'data-theme'), 'matrix')
  await command('<b>oi</b>')
  assert.match(await page.textContent('#history'), /desconhecido/)
  await command('clear')
  assert.equal(await page.textContent('#history'), '')
})

test('temas, áudio, algoritmos, desempenho e cinco segredos', async () => {
  await tab('extras')
  for (const theme of ['matrix', 'sunset', 'default', 'purple']) {
    await click('#extras [data-color=' + theme + ']')
    assert.equal(await page.getAttribute('html', 'data-theme'), theme)
  }
  for (const [i, result] of ['55', '[12,22,25,34,64]', '3'].entries()) {
    await click(`#snippets button:nth-child(${i + 1})`)
    await visible('code .token.keyword')
    await click('#run')
    assert.equal((await page.textContent('#result')).trim(), '→ ' + result)
  }
  await page.evaluate(() => {
    const create = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      window.played = true
      return create.call(this)
    }
  })
  await click('#testSound')
  await page.waitForFunction(() => window.played)
  await click('#measure')
  await page.waitForFunction(() =>
    document.querySelector('#performance').textContent.includes('FPS'),
  )
  await page.click('#logo', { clickCount: 3 })
  await command('nobre')
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'Control+Shift+d'])
    await page.keyboard.press(key)
  await page.click('#sync', { clickCount: 5 })
  await tab('extras')
  assert.equal(await page.textContent('#count'), '5/5')
  await page.reload()
  await visible('extras')
  assert.equal(await page.textContent('#count'), '5/5')
  assert.equal(await page.getAttribute('html', 'data-theme'), 'purple')
})

test('preferências de animação e contraste', async () => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await click('[data-dialog=settings]')
  for (const key of ['animate', 'reduce']) {
    await click('[data-pref=' + key + ']')
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
    await click('[data-pref=' + key + ']')
  }
  await click('[data-pref=contrast]')
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tab('about')
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
  assert.equal(
    await page.evaluate(() => document.documentElement.classList.contains('contrast')),
    true,
  )
})

test('contato valida, mantém os dados na falha e só limpa no sucesso', async () => {
  let success = false,
    sent = 0
  await page.route('**/api/contact', async (route) => {
    sent++
    assert.equal(route.request().postDataJSON().website, '')
    await new Promise((resolve) => setTimeout(resolve, 200))
    await route.fulfill({ json: { success } })
  })
  await tab('network')
  await click('#contactForm button')
  assert.equal(await page.locator('#contactForm [aria-invalid=true]').count(), 4)
  for (const [key, value] of Object.entries({
    name: 'Visitante',
    email: 'teste@example.com',
    subject: 'Teste do formulário',
    message: 'Mensagem de teste local.',
  }))
    await page.fill('#contactForm [name=' + key + ']', value)
  await click('#contactForm button')
  assert.equal(await page.isDisabled('#contactForm button'), true)
  await page.waitForSelector('#feedback:not(:empty)')
  assert.match(await page.textContent('#toast'), /Não foi possível/)
  assert.ok(await page.inputValue('textarea'))
  success = true
  await click('#contactForm button')
  await page.waitForSelector('#feedback:not(:empty)')
  assert.equal(await page.inputValue('textarea'), '')
  assert.match(await page.textContent('#toast'), /enviada/)
  assert.equal(sent, 2)
})

test('orçamento sugere o serviço sem substituir o assunto digitado', async () => {
  await click('.grid [data-quote="Automação"]')
  await visible('network')
  const field = '#contactForm [name=subject]'
  assert.equal(await page.inputValue(field), 'Orçamento · Automação')
  await tab('projects')
  await click('[data-repo="cloud-discord-rh-bot"] [data-quote]')
  assert.match(await page.inputValue(field), /Discord/)
  await page.fill(field, 'Minha loja')
  await tab('home')
  await click('.grid [data-quote="Sistema web"]')
  assert.equal(await page.inputValue(field), 'Minha loja')
})

test('calendário do perfil exibe atividade mesmo sem commits nos destaques', async () => {
  await tab('projects')
  await visible('activity')
  assert.equal(await page.locator('.calendar i').count(), 365)
  assert.match(await page.textContent('#activity figcaption'), /12 contribuições/)
  assert.match(await page.textContent('#dayInfo'), /12 contribuições/)
  await page.press('.calendar', 'ArrowLeft')
  assert.match(await page.textContent('#dayInfo'), /0 contribuições/)
  assert.equal(await page.locator('.calendar .level-4').count(), 1)
})

test('a exportação contém apenas datas, quantidades e intensidades', async () => {
  const calendar = JSON.parse(
    await readFile(new URL('../assets/activity.json', import.meta.url), 'utf8'),
  )
  assert.ok(calendar.length >= 365 && calendar.length <= 372)
  for (const [index, row] of calendar.entries()) {
    assert.deepEqual(Object.keys(row).sort(), ['count', 'date', 'level'])
    assert.match(row.date, /^\d{4}-\d\d-\d\d$/)
    assert.equal(Date.parse(row.date) - Date.parse(calendar[0].date), index * 86400000)
    assert.ok(Number.isInteger(row.count) && row.count >= 0)
    assert.ok(Number.isInteger(row.level) && row.level >= 0 && row.level <= 4)
  }
  await page.unroute('**/assets/activity.json')
  await tab('projects')
  await visible('activity')
  const total = calendar.reduce((sum, row) => sum + row.count, 0)
  assert.ok((await page.textContent('figcaption')).startsWith(total.toLocaleString('pt-BR') + ' '))
  assert.equal(await page.locator('.calendar i').count(), calendar.length)
})

test('MyFeedback recalcula notas, exige as duas confirmações e exporta o PNG', async () => {
  await tab('projects')
  assert.equal(await page.locator('#projects [data-repo]').count(), 6)
  await click('[data-dialog=feedbackDemo]')
  const result = () => page.textContent('#reviewStatus')
  assert.match(await result(), /1 de 2/)
  assert.ok(await page.isDisabled('#exportReport'))
  await page.fill('#memberName', 'Visitante')
  const old = await page.textContent('#reportText')
  await page.press('#rating-0', 'Home')
  assert.notEqual(await page.textContent('#reportText'), old)
  await click('#saveReview')
  assert.match(await result(), /2 de 2/)
  await click('.review-teams button:first-child')
  await page.press('#rating-1', 'Home')
  assert.ok(await page.isDisabled('#exportReport'))
  await click('#saveReview')
  const download = page.waitForEvent('download')
  await click('#exportReport')
  const report = await download
  assert.equal(report.suggestedFilename(), 'MyFeedback.png')
  const bytes = await readFile(await report.path())
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1080, 1040])
  await click('#restartDemo')
  assert.match(await result(), /1 de 2/)
  assert.equal(await page.textContent('#reportText'), old)
  await click('#feedbackDemo a')
  await visible('network')
  assert.equal(await page.isVisible('#feedbackDemo'), false)
  assert.match(await page.inputValue('[name=subject]'), /avaliações/)
})

test('mentoria oferece o site oficial em uma nova guia', async () => {
  await tab('mentoria')
  const link = page.getByRole('link', { name: 'Robótica Sem Limites' })
  assert.equal(await link.getAttribute('href'), 'https://robotica-sem-limites.vercel.app/')
  assert.equal(await link.getAttribute('target'), '_blank')
  assert.match(await link.getAttribute('rel'), /noopener/)
})

test('a grade de projetos acompanha a largura do editor e centraliza as margens', async () => {
  await tab('projects')
  await visible('activity')
  for (const [width, columns] of [
    [1920, 3],
    [2560, 3],
    [1366, 2],
    [390, 1],
  ]) {
    await page.setViewportSize({ width, height: 960 })
    const grid = await page.locator('#projects .cards').evaluate((cards) => {
      const bounds = cards.getBoundingClientRect()
      const area = document.querySelector('#views').getBoundingClientRect()
      return {
        columns: getComputedStyle(cards).gridTemplateColumns.split(' ').length,
        left: bounds.left - area.left,
        right: area.right - bounds.right,
        overflow: cards.scrollWidth - cards.clientWidth,
        calendar: document.querySelector('#activity').getBoundingClientRect().width,
        width: bounds.width,
      }
    })
    assert.equal(grid.columns, columns)
    assert.ok(Math.abs(grid.left - grid.right) <= 1)
    assert.ok(grid.overflow <= 1)
    assert.equal(grid.calendar, grid.width)
  }
})

test('gaveta, rolagem e largura do celular', async () => {
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 740 })
    for (const id of ids) {
      await click('#menu')
      await click(`#drawer [href="#${id}"]`)
      await visible(id)
      assert.equal(await page.isVisible('#drawer'), false)
      assert.deepEqual(
        await page.evaluate(() =>
          ['body', '#editor', '#views', 'footer'].filter((s) => {
            const el = document.querySelector(s)
            return el.scrollWidth > el.clientWidth + 1
          }),
        ),
        [],
        id + ' em ' + width,
      )
    }
  }
})

test('acessibilidade WCAG em todas as áreas', async () => {
  await page.addScriptTag({ content: axe.source })
  for (const id of ids) {
    await tab(id)
    const issues = await page.evaluate(async () => {
      const { violations } = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
      })
      return violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
    })
    assert.deepEqual(issues, [], id)
  }
})
