'use strict'

// На полу два узких слоя. Осевшие кусочки остаются пикселями на нижнем.
// Верхний нужен только для нескольких последних кусочков и вихря у щётки.
window.makeSweep = function (calm, shapes, palette) {
  const floor = document.querySelector('.confetti-floor')
  const pile = floor.querySelector('.settled').getContext('2d')
  const loose = floor.querySelector('.loose').getContext('2d')
  const truck = floor.querySelector('.sweeper')
  const wheels = truck.querySelectorAll('.rolling')
  const body = truck.querySelector('.chassis'), beacon = truck.querySelector('.beacon')
  const gaze = truck.querySelector('.gaze'), wink = truck.querySelector('.wink')
  const brush = truck.querySelector('.bristles')
  const nav = document.querySelector('.hanging nav')
  const {min, max, sin, cos, PI, exp} = Math
  const rand = (a,b) => a + Math.random() * (b-a)
  const pick = a => a[Math.floor(Math.random()*a.length)]
  const clamp = t => max(0, min(1,t))
  const reveal = 5, full = 10
  const coil = new Path2D('M-.99 .11Q-.85 -.58 -.55 -.04T-.06 -.04T.45 -.04T.99 .09')
  let width, height, size, gap, peak, phase
  let reduced = calm.matches
  let history = [], pending = [], settled = 0, timer, raf, cleaning = false

  function measure() {
    // Учитываем смещение ссылок во время натяжения шнурка.
    const shift = parseFloat(getComputedStyle(nav).getPropertyValue('--shift')) || 0
    const links = [...nav.querySelectorAll('a,button')]
    const bottom = Math.max(...links.map(a => a.getBoundingClientRect().bottom)) - shift
    width = document.documentElement.clientWidth
    gap = max(0, innerHeight - bottom)
    peak = min(innerHeight * .42, max(61, gap + 10))
    size = min(23, max(13, width / 54))
    height = Math.ceil(max(peak + size*2, 132))
    const ratio = min(2, devicePixelRatio || 1, Math.sqrt(1400000 / (width * height)))
    floor.style.height = height + 'px'
    for (const ctx of [pile, loose]) {
      ctx.canvas.width = Math.round(width * ratio)
      ctx.canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
  }

  // Две боковые горки и центральная. До финального слоя оставляем место меню.
  function contour(x, n) {
    if (n < reveal) return 0
    const u = x / width
    const t = (n - reveal) / (full - reveal)
    const mound = (center, spread) => exp(-(((u-center)/spread)**2))
    const left = .47 * mound(.13 + .054 * sin(phase), .14)
    const right = .36 * mound(.84 + .07 * cos(phase), .19)
    const middle = .55 * mound(.51 + .025 * cos(phase), .13)
    const ripple = .05 * sin(x/48 + phase) + .028 * sin(x/19) + .025 * sin(x/9)
    const ridge = min(1, .41 + left + middle + right + ripple)
    const initial = min(peak * .29, max(size * 1.18, peak * .12))
    const first = initial * clamp((ridge - .43) * 2.1 + .21 * sin(x/29))
    let level = first + (peak * ridge - first) * t ** 1.15
    if (n < full) {
      // На низких экранах куча растёт быстрее по краям, не закрывая ссылки.
      const distance = Math.abs(x - width/2)
      const space = max(0, gap - size * .96)
      const inset = clamp((distance - min(139, width*.29)) / min(95, width*.18))
      const mix = inset * inset * (3 - 2*inset)
      level = min(level, space * (.38 + .72*t) + mix * peak)
    }
    return max(0, level)
  }

  function scrap(effect) {
    const kind = pick(effect.shapes)
    return {
      shape: kind === 'ribbon' ? coil : shapes[kind],
      color: pick(effect.colors || palette), scale: size * rand(.6, 1.34),
      tilt: rand(-1.04, 1.04), squash: rand(.58, .98)
    }
  }

  function stamp(ctx, p, x, y, angle, scale = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(p.scale * scale, p.scale * p.squash * scale)
    if (p.shape === coil) {
      ctx.strokeStyle = p.color
      ctx.lineWidth = .23
      ctx.stroke(coil)
    } else {
      if (ctx === pile) {
        ctx.fillStyle = 'rgba(24,33,79,.16)'
        ctx.translate(0, .1)
        ctx.fill(p.shape)
        ctx.translate(0, -.1)
      }
      ctx.fillStyle = p.color
      ctx.fill(p.shape)
    }
    ctx.restore()
  }

  function depositLayer(n, rows, landing) {
    // Выборка в полосе между старым и новым контурами. Только новые кусочки.
    const columns = Math.ceil(width / (size * .42))
    const step = width / columns
    let budget = 0
    for (let i=0; i<columns; i++) {
      const x = step * (i + .5)
      const low = contour(x, n-1), high = contour(x,n)
      if (high <= low) continue
      budget += (high - low) * step * 6.2 / (size*size)
      while (budget >= 1) {
        budget--
        const depth = Math.random()
        const mix = n === reveal || Math.random() < .28
        const p = scrap(mix ? history[Math.floor(Math.random()*n)] : history[n-1])
        p.x = x + rand(-step, step)
        p.y = height - low - (high - low) * depth + size * rand(-.26,.32)
        if (depth > .72 && landing && landing.length < 24 && x / width > landing.length / 24) {
          p.start = rand(.12,.59)
          landing.push(p)
        } else {
          rows[Math.floor(depth * rows.length)].push(p)
        }
      }
    }
  }

  function shade() {
    pile.save()
    pile.globalCompositeOperation = 'source-atop'
    pile.fillStyle = 'rgba(20,29,77,.073)'
    pile.fillRect(0,0,width,height)
    pile.restore()
  }

  function drawRows(rows, from, to) {
    for(let i=from; i<to; i++) {
      for (const p of rows[i]) stamp(pile,p,p.x,p.y,p.tilt)
    }
  }

  function show(n) {
    const rows = Array.from({length: 16}, () => []), falling = []
    if (!settled) {
      phase = rand(0,2*PI)
      measure()
      floor.hidden = false
    }
    if (settled) shade()
    for (let i=max(reveal, settled+1); i<=n; i++) depositLayer(i,rows,calm.matches ? null : falling)
    floor.dataset.state = 'landing'
    const start = performance.now()
    let drawn = 0
    function land(now) {
      const t = calm.matches ? 1 : clamp((now-start)/650)
      const target = Math.floor(rows.length * (1-(1-t)**2))
      drawRows(rows, drawn, target)
      drawn = target
      loose.clearRect(0,0,width,height)
      for (const p of falling) {
        if (t < p.start) continue
        const f = (t-p.start)/(1-p.start)
        const lift = (1-f*f) * min(68, p.y - 5)
        loose.globalAlpha = min(1,f*4)
        stamp(loose,p,p.x+sin(PI*f)*11,p.y-lift,p.tilt + 2.4*(1-f))
      }
      if (t < 1) { raf = requestAnimationFrame(land); return }
      for (const p of falling) stamp(pile,p,p.x,p.y,p.tilt)
      loose.clearRect(0,0,width,height)
      loose.globalAlpha = 1
      settled = n
      floor.dataset.level = n
      floor.dataset.state = 'rest'
      if (n === full) {
        cleaning = true
        timer = setTimeout(calm.matches ? finish : sweep, calm.matches ? 450 : 320)
      } else schedule()
    }
    land(start)
  }


  function sweep() {
    if (calm.matches) return finish()
    floor.dataset.state = 'sweeping'
    const scale = truck.getBoundingClientRect().width / 210
    const radius = scale * 21.4
    const distance = width + 248 * scale
    const duration = min(4900, max(2700, distance * 3.2))
    const start = performance.now()
    const scraps = Array.from({length: 32}, () => ({
      ...scrap(pick(history)), offset: Math.random(), lift: rand(.24,1.08), speed: rand(2.4,4.7)
    }))
    let previous = -2
    function drive(now) {
      if (calm.matches) return finish()
      const t = clamp((now-start)/duration)
      const x = t * distance - 218 * scale
      const tip = x + 181 * scale, base = height - 19 * scale
      const turn = (tip / radius) * 180/PI
      truck.style.transform = 'translate3d(' + x + 'px,0,0)'
      for (const hub of wheels) hub.setAttribute('transform', 'rotate(' + turn + ')')
      brush.setAttribute('transform', 'rotate(' + (-turn*.4) + ')')
      body.setAttribute('transform', 'translate(0 ' + (.6*sin(tip/11) - .55) + ')')
      beacon.style.opacity = .55 + .4 * sin(t*duration*.009)

      // Оглядывается на зрителя и один раз подмигивает в центре экрана.
      const dt = Math.abs((t - .5) * duration)
      const look = .5 + .5 * cos(PI * clamp((dt - 240)/430))
      const lid = .5 + .5 * cos(PI * clamp((dt - 66)/86))
      gaze.setAttribute('transform', 'translate(' + (138 - 8*look) + ' ' + (55 - 2*look) + ')')
      wink.setAttribute('transform', 'scale(' + (1+.81*lid) + ' ' + (1-.8*lid) + ')')

      // Снимаем полосу с наклонным краем. У колёс остаётся низкая кромка.
      const reach = 38*scale + height*.46
      pile.globalCompositeOperation = 'destination-out'
      pile.beginPath()
      pile.moveTo(previous, height+2)
      for (let i=0; i<=32; i++) {
        const u = i/32
        const edge = tip + radius*.5 + reach * u**.78
        const jitter = size * (.33*sin(i*7.9+edge/15) + .22*sin(i*1.7-edge/9))
        pile.lineTo(edge+jitter, height+2-u*(height+4))
      }
      pile.lineTo(previous,-2)
      pile.closePath()
      pile.fill()
      pile.globalCompositeOperation = 'source-over'

      loose.clearRect(previous-360,0,460 + reach, height)
      previous = tip - size
      const crest = contour(max(0,min(width,tip + 34)),full)
      for (let i=0; i<scraps.length; i++) {
        const p = scraps[i], f = (p.offset + t*duration*.001*p.speed)%1
        const rise = (crest + size) * p.lift
        const a = tip + radius*.4 + reach * (1-f) * (rise/height)**.78 + size * .83 * sin(f*PI*2+p.offset*8)
        const b = base - rise*(1-f*f) - size*.44*sin(PI*f)
        if (a < 0 || a > width || tip > width) continue
        loose.globalAlpha = min(1,f*7,(1-f)*7)
        stamp(loose,p,a,b,p.tilt+f*4,.75)
      }
      // Короткий блик на чистом месте за машиной.
      for (let i=0; i<4; i++) {
        const f = (i*.25 + (t*duration)/670)%1
        const a = x - 5 - 108 * scale * f
        if (a < 0) continue
        loose.globalAlpha = .8 * sin(PI*f)
        stamp(loose, {shape:shapes.wink, color:'#7296ff', scale:14, squash:1},
              a, height - 12 - (i%2 ? 18 : 0) - 8*sin(PI*f), 0, sin(PI*f))
      }
      loose.globalAlpha = 1
      if (t < 1) raf = requestAnimationFrame(drive)
      else finish()
    }
    drive(start)
  }

  function finish() {
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    timer = null
    cleaning = false
    settled = 0
    history = pending
    pending = []
    floor.hidden = true
    delete floor.dataset.state
    delete floor.dataset.level
    for (const ctx of [pile,loose]) ctx.canvas.width = ctx.canvas.height = 1
    schedule()
  }

  function schedule() {
    if (timer || cleaning || floor.dataset.state === 'landing' ||
        history.length < reveal || history.length <= settled) return
    timer = setTimeout(() => {
      timer = null
      show(history.length)
    }, calm.matches ? 0 : 1040)
  }

  function reset() {
    pending = []
    finish()
  }
  window.addEventListener('pagehide',reset)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (cleaning || floor.dataset.state === 'landing')) reset()
  })
  function syncMotion() {
    if (calm.matches === reduced) return
    reduced = calm.matches
    reset()
  }
  calm.addEventListener('change',syncMotion)
  let resizeTimer
  window.addEventListener('resize', () => {
    if (floor.hidden) return
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      if (floor.hidden) return
      if (cleaning) return finish()
      if (floor.dataset.state === 'landing') cancelAnimationFrame(raf)
      measure()
      const rows = [[]]
      for(let i=reveal; i<=settled; i++) {
        if (i > reveal) shade()
        depositLayer(i,rows,null)
        drawRows(rows,0,1)
        rows[0].length = 0
      }
      floor.dataset.state = 'rest'
      schedule()
    },120)
  })

  return effect => {
    syncMotion()
    // Первые четыре запуска занимают только четыре ссылки на варианты.
    // Пока едет машина, следующая серия собирается отдельно.
    const batch = history.length === full ? pending : history
    if (batch.length < full) batch.push(effect)
    schedule()
  }
}
