import { $, all } from './ui.js'

const criteria = ['Realização de atividades', 'Frequência', 'Comunicação', 'Nota do gestor']
const teams = ['Atendimento', 'Operações']
const colors = ['#8eabff', '#64e4bc']
const format = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length

// A mesma imagem é usada na prévia e no download.
function renderReport(canvas, name, scores, ready) {
  const ctx = canvas.getContext('2d')
  const white = '#f2f5ff'
  const muted = '#a7b4cd'
  const line = '#2a354e'
  const average = mean(scores.flat())
  const text = (value, x, y, size, color = white, weight = 600, width = 980) => {
    ctx.font = `${weight} ${size}px Manrope, sans-serif`
    ctx.fillStyle = color
    ctx.fillText(value, x, y, width)
  }
  const box = (x, y, w, h, r, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  ctx.fillStyle = '#10182a'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  box(52, 49, 11, 30, 5, colors[0])
  box(70, 38, 11, 41, 5, colors[1])
  box(88, 55, 11, 24, 5, colors[0])
  text('MyFeedback', 120, 79, 38, white, 800)
  text(ready ? 'Relatório final' : 'Prévia do ciclo', 785, 77, 30, ready ? colors[1] : muted)
  box(52, 116, 976, 2, 0, line)
  text(name, 54, 201, 56, white, 800, 690)
  text('Avaliação de desempenho', 54, 253, 31, muted)
  const ratio = average / 10
  ctx.lineWidth = 16
  ctx.lineCap = 'round'
  for (const [value, color] of [
    [1, line],
    [ratio, colors[1]],
  ]) {
    ctx.beginPath()
    ctx.arc(915, 239, 97, -Math.PI / 2, Math.PI * (2 * value - 0.5))
    ctx.strokeStyle = color
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  text(format.format(average), 915, 246, 56, white, 800)
  text('Média', 915, 285, 27, muted)
  ctx.textAlign = 'left'
  teams.forEach((team, i) => {
    const x = 55 + 335 * i
    box(x, 316, 23, 23, 6, colors[i])
    text(team, x + 36, 340, 31)
  })
  criteria.forEach((criterion, i) => {
    const y = 417 + i * 139
    text(criterion, 54, y, 34)
    scores.forEach((row, j) => {
      const top = y + 21 + j * 34
      box(55, top, 862, 16, 8, line)
      box(55, top, row[i] * 86.2, 16, 8, colors[j])
      text(format.format(row[i]), 947, top + 18, 27, colors[j], 700)
    })
  })
  box(52, 953, 976, 2, 0, line)
  text('Escala de 1 a 10   /   Demonstração', 54, 1008, 27, muted)
  text('NobreIDE', 875, 1008, 30, white, 800)
}

export function initDemo() {
  const dialog = $('#feedbackDemo')
  const canvas = dialog.querySelector('canvas')
  const member = $('#memberName')
  const buttons = all('.review-teams button')
  const submit = $('#saveReview')
  const download = $('#exportReport')
  const status = $('#reviewStatus')
  let active, scores, confirmed

  $('#criteria').innerHTML = criteria
    .map(
      (criterion, index) => `
   <label for="rating-${index}">${criterion}<b></b></label>
   <input type="range" id="rating-${index}" min="1" max="10" step="1">`,
    )
    .join('')
  const sliders = all('#criteria input')

  function refresh() {
    const name = member.value.trim()
    const ready = confirmed.every(Boolean) && Boolean(name)
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', active === i)
      button.querySelector('span').textContent = confirmed[i] ? '✓' : ''
      button.setAttribute('aria-label', teams[i] + (confirmed[i] ? ', confirmado' : ', em edição'))
    })
    sliders.forEach((slider, i) => {
      slider.value = scores[active][i]
      slider.previousElementSibling.querySelector('b').textContent = slider.value + ' / 10'
    })
    submit.disabled = confirmed[active] || !name
    submit.textContent = confirmed[active] ? 'Avaliação confirmada' : 'Confirmar ' + teams[active]
    download.disabled = !ready
    const count = confirmed.filter(Boolean).length
    status.textContent = !name
      ? 'Informe um nome para o relatório.'
      : ready
        ? '2 de 2 · Relatório pronto para baixar.'
        : count === 0
          ? '0 de 2 · Confirme as duas avaliações.'
          : `1 de 2 · Falta confirmar ${teams[confirmed.indexOf(false)]}.`
    renderReport(canvas, name || 'Sem nome', scores, ready)
    $('#reportText').textContent =
      `Média geral ${format.format(mean(scores.flat()))} de 10. ` +
      teams
        .map(
          (team, i) =>
            team + ' — ' + criteria.map((label, j) => label + ' ' + scores[i][j]).join(', '),
        )
        .join('. ')
  }
  function reset() {
    member.value = member.defaultValue
    active = 1
    scores = [
      [9, 10, 8, 9],
      [7, 9, 9, 8],
    ]
    confirmed = [true, false]
    refresh()
  }
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        active = i
        refresh()
      }),
  )
  sliders.forEach(
    (slider, i) =>
      (slider.oninput = () => {
        confirmed[active] = false
        scores[active][i] = slider.valueAsNumber
        refresh()
      }),
  )
  member.oninput = refresh
  $('#reviewForm').onsubmit = (event) => {
    event.preventDefault()
    if (!member.value.trim()) return
    confirmed[active] = true
    if (!confirmed.every(Boolean)) active = confirmed.indexOf(false)
    refresh()
    if (!download.disabled) download.focus()
    else sliders[0].focus()
  }
  download.onclick = () => {
    if (download.disabled) return
    canvas.toBlob((blob) => {
      if (!blob) {
        status.textContent = 'Não foi possível gerar a imagem. Tente novamente.'
        return
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'MyFeedback.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    }, 'image/png')
  }
  $('#restartDemo').onclick = reset
  dialog.addEventListener('close', reset)
  reset()
  document.fonts.ready.then(refresh)
}
