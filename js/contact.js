import { $, icon, notify } from './ui.js'

export function initContact() {
  const form = $('#contactForm')
  const button = form.querySelector('button')
  const label = button.querySelector('span')
  const feedback = $('#feedback')
  const fields = [...form.querySelectorAll('input, textarea')]
  const subject = form.elements.subject
  let suggestion = ''
  for (const link of document.querySelectorAll('[data-quote]')) {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      if (!subject.value.trim() || subject.value === suggestion) {
        suggestion = 'Orçamento · ' + link.dataset.quote
        subject.value = suggestion
        setError(subject, '')
      }
      feedback.textContent = ''
    })
  }
  for (const field of fields) {
    const error = document.createElement('span')
    error.className = 'field-error'
    error.id = field.name + '-error'
    field.setAttribute('aria-describedby', error.id)
    field.after(error)
  }

  function setError(field, message) {
    field.setAttribute('aria-invalid', Boolean(message))
    field.nextElementSibling.textContent = message
  }

  function warnIfDirty(event) {
    if (fields.some((field) => field.value.trim())) {
      event.preventDefault()
      event.returnValue = true
    }
  }
  form.oninput = (e) => {
    window.addEventListener('beforeunload', warnIfDirty)
    setError(e.target, '')
    feedback.textContent = ''
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (button.disabled) return
    const data = { website: '' }
    for (const field of fields) {
      const value = field.value.trim()
      setError(
        field,
        !value
          ? 'Preencha este campo.'
          : field.validity.typeMismatch
            ? 'Informe um e-mail válido.'
            : '',
      )
      data[field.name] = value
    }
    const invalid = form.querySelector('[aria-invalid=true]')
    if (invalid) {
      invalid.focus()
      return
    }
    button.querySelector('svg').outerHTML = icon('loader-circle')
    button.disabled = true
    form.setAttribute('aria-busy', 'true')
    label.textContent = 'Enviando…'
    feedback.textContent = ''
    try {
      const response = await fetch('https://api-send-email-sigma.vercel.app/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok || !(await response.json()).success) throw new Error('Envio não confirmado')
      feedback.textContent = 'Mensagem enviada. Obrigado pelo contato!'
      const current = new FormData(form)
      if ([...current].every(([key, value]) => data[key] === value.trim())) {
        form.reset()
        window.removeEventListener('beforeunload', warnIfDirty)
      }
    } catch {
      feedback.textContent =
        'Não foi possível confirmar o envio. Tente novamente ou escreva para nobrecoding@gmail.com.'
    } finally {
      notify(feedback.textContent)
      button.querySelector('svg').outerHTML = icon('send')
      button.disabled = false
      form.removeAttribute('aria-busy')
      label.textContent = 'Enviar mensagem'
    }
  }
}
