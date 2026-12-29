(() => {
  const chart = document.querySelector('.coupon-profit')
  if (!chart) return

  const range = chart.querySelector('input')
  const count = chart.querySelector('[data-count]')
  const profit = chart.querySelector('output')
  const plot = chart.querySelector('.profit-plot')
  const steps = chart.querySelectorAll('[data-step]')

  function update() {
    const shared = range.valueAsNumber
    const extra = (100 - shared) * 4 - shared * 8
    count.textContent = shared
    profit.value = (extra < 0 ? '−$' : '+$') + Math.abs(extra)
    range.setAttribute('aria-valuetext', shared + ' out of 100 people get both rewards')
    chart.style.setProperty('--share', shared + '%')
    chart.toggleAttribute('data-loss', extra < 0)
    for (const button of steps) {
      const next = shared + Number(button.dataset.step)
      button.disabled = next < 0 || next > 100
    }
  }

  range.addEventListener('input', update)
  for (const button of steps) {
    button.addEventListener('click', () => {
      range.stepUp(Number(button.dataset.step))
      update()
    })
    button.hidden = false
  }

  function pick(event) {
    const box = plot.getBoundingClientRect()
    range.value = Math.round(100 * (event.clientX - box.left) / box.width)
    update()
  }
  // Don't change the forecast when the reader scrolls past the graph.
  let start
  plot.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    plot.setPointerCapture(event.pointerId)
    start = {x: event.clientX, y: event.clientY}
    if (event.pointerType === 'mouse') pick(event)
  })
  plot.addEventListener('pointermove', event => {
    if (!start || !plot.hasPointerCapture(event.pointerId)) return
    if (event.pointerType !== 'mouse' && Math.abs(event.clientX - start.x) <= Math.abs(event.clientY - start.y)) return
    pick(event)
  })

  plot.addEventListener('click', pick)
  chart.querySelector('figcaption').textContent = 'Try moving the slider from 33 to 34.'
  range.disabled = false
  chart.classList.add('ready')
  window.addEventListener('pageshow', update)
  update()
})()
