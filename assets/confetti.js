'use strict'

// Набор для жеста и для кнопки на главной. Рисуем только во время эффекта.
window.makeConfetti = function (canvas, calm) {
  const ctx = canvas.getContext('2d')
  const {sin, cos, PI, exp, min, max, abs} = Math
  const rand = (a, b) => a + Math.random() * (b - a)
  const pick = items => items[Math.floor(Math.random() * items.length)]
  const clamp = n => min(1, max(0, n))
  const colors = ['#2455ff', '#ff3265', '#ffb800', '#00bf88', '#8549ff', '#00bcf3', '#ff6323']
  const shapes = {
    paper: new Path2D('M-.51 -.25H.51V.25H-.51Z'),
    triangle: new Path2D('M-.54 .42L0 -.54L.54 .42Z'),
    plus: new Path2D('M-.15 -.52H.15V-.15H.52V.15H.15V.52H-.15V.15H-.52V-.15H-.15Z'),
    wink: new Path2D('M0 -.63Q.08 -.08 .54 0Q.08 .08 0 .63Q-.08 .08 -.54 0Q-.08 -.08 0 -.63Z'),
    arch: new Path2D('M-.54 .23A.54 .54 0 0 1 .54 .23H.22A.22 .22 0 0 0 -.22 .23Z'),
    bolt: new Path2D('M-.7 .14L-.38 -.35L0 -.02L.34 -.38L.72 .14L.51 .31L.31 .05L0 .39L-.33 .08L-.48 .31Z'),
    dot: new Path2D(),
    ring: new Path2D()
  }
  shapes.dot.arc(0, 0, .34, 0, 2 * PI)
  shapes.ring.arc(0, 0, .52, 0, 2 * PI)
  shapes.ring.moveTo(.27, 0)
  shapes.ring.arc(0, 0, .27, 0, 2 * PI, true)
  for (const [name, points, inner] of [['star', 5, .28], ['pop', 9, .39]]) {
    const path = shapes[name] = new Path2D()
    for (let i = 0; i < points * 2; i++) {
      const a = i * PI / points, r = i % 2 ? inner : .6
      path.lineTo(sin(a) * r, -cos(a) * r)
    }
    path.closePath()
  }

  const deposit = window.makeSweep(calm, shapes, colors)

  // У каждого варианта собственные фигуры, точка старта и траектория.
  const effects = [
    {
      id: 'cannons', ru: 'Конфетти из двух хлопушек!', en: 'Twin confetti cannons!',
      count: 228, size: 19, shapes: ['paper','paper','paper','dot','paper','ring'],
      emit(p, {w,h,cx,cy,dx}) {
        p.x = cx + p.side * dx * .84
        p.y = cy + h * rand(.02, .12)
        p.moveX = p.side * (rand(.04, .54) * w - dx * .84)
        p.lift = p.y - h * rand(-.13, .43)
        p.peak = rand(.38, .68)
      }
    },
    {
      id: 'ribbons', ru: 'Закрутился серпантин!', en: 'Curly streamers!',
      count: 155, size: 17, shapes: ['ribbon','ribbon','paper','dot','paper','dot','paper'],
      emit(p, {w,h}) {
        p.x = w * (.5 + p.side * .54)
        p.y = h * rand(.74, .99)
        p.moveX = -p.side * w * rand(.07, .82)
        p.lift = p.y - h * rand(-.12, .48)
        p.peak = rand(.49, .85)
        p.delay *= 2.3
      }
    },
    {
      id: 'rain', ru: 'Дождь из конфетти!', en: 'Confetti shower!',
      count: 252, size: 18, shapes: ['paper','dot','paper','paper','dot','paper'],
      emit(p, {w,h,wind}) {
        p.x = w * rand(-.13, 1.13)
        p.y = -rand(3, h * .105)
        p.moveX = wind * w * rand(.04, .23)
        p.delay = .55 * Math.random() ** 2
        p.fall = h * rand(.35, .76)
        p.drift *= 1.7
      }
    },
    {
      id: 'pop', ru: 'Разлетелись цветные фигуры!', en: 'Geometric confetti!',
      count: 165, size: 23, shapes: ['plus','ring','bolt','triangle','arch','dot','pop'],
      emit(p, {w,h,cx,cy,dx}) {
        const a = rand(-1.54, 1.54), reach = rand(.6, 1.1)
        p.x = cx + p.side * dx * .62
        p.y = cy
        p.moveX = p.side * (cos(a) * reach * w * .55 - dx * .62)
        p.moveY = (sin(a) * reach * .51 - .115) * h
        p.delay *= .6
      }
    },
    {
      id: 'stars', ru: 'Звёздный каскад!', en: 'A cascade of stars!',
      count: 168, size: 21, shapes: ['star','wink','star','dot','wink'],
      colors: ['#ffb900','#ff8a00','#ff477e','#2855ff','#8d52ff'],
      emit(p, {w,h,cx,cy,wind}) {
        const u = Math.random()
        p.x = cx
        p.y = cy - .16 * h
        p.moveX = (u - .5) * w * 1.06
        p.lift = p.y - h * (rand(-.08, .27) + .105 * sin(u * PI * 2))
        p.peak = rand(.32, .53)
        p.delay = .48 * (wind > 0 ? u : 1 - u) + rand(0, .09)
      }
    }
  ]

  // Случайная перестановка полного набора. На стыке двух серий тоже без дубля.
  let bag = [], last
  function next() {
    if (!bag.length) bag = effects.slice()
    let index = Math.floor(Math.random() * bag.length)
    if (bag.length > 1 && bag[index] === last) index = (index + 1 + Math.floor(Math.random() * (bag.length - 1))) % bag.length
    last = bag.splice(index, 1)[0]
    return last
  }

  let raf, timer, w, h, start, pieces, quietZones, end
  function scatter(effect, box) {
    const bounds = {
      w, h, cx: box.left + box.width / 2, cy: box.top + box.height * .45,
      dx: box.width / 2, wind: pick([-1, 1])
    }
    const scale = max(.7, min(1.2, Math.sqrt(w / 960)))
    const count = Math.round(effect.count * max(.64, min(1.45, w * h / 750000)))
    return Array.from({length: count}, (_, i) => {
      const kind = pick(effect.shapes)
      const p = {
        kind, color: pick(effect.colors || colors), side: i % 2 ? 1 : -1,
        size: effect.size * scale * rand(.54, 1.5),
        spin: rand(-6, 6), phase: rand(0, PI * 2), flip: rand(5, 11),
        drift: rand(9, 33) * scale, gravity: h * rand(.51, .92),
        delay: rand(0, .13), life: rand(1.65, 2.08)
      }
      effect.emit(p, bounds)
      return p
    })
  }

  function paint(p, t) {
    if (t < 0 || t > p.life) return
    const sway = t * 5 + p.phase
    let x = p.x + p.drift * sin(sway) * min(1, t * 3)
    let y = p.y
    if (p.fall) {
      x += p.moveX * t
      y += p.fall * t + .14 * h * t * t
    } else if (p.moveY !== undefined) {
      const distance = 1 - exp(-5 * t)
      x += p.moveX * distance
      y += p.moveY * distance + p.gravity * .44 * t * t
    } else {
      x += p.moveX * (1 - exp(-3 * t / p.peak))
      // Лёгкая бумага быстро взлетает, затем планирует с ограниченной скоростью.
      if (t < p.peak) y -= p.lift * (1 - (1 - t / p.peak) ** 2)
      else {
        const f = t - p.peak
        y += -p.lift + p.gravity * (f - (1 - exp(-4 * f)) / 4)
      }
    }
    if (x < -65 || x > w + 65 || y < -75 || y > h + 75) return
    let opacity = clamp((p.life - t) / .36)
    for (const zone of quietZones) {
      const distance = max(abs(x - zone.x) - zone.rx, abs(y - zone.y) - zone.ry)
      if (distance < 32) opacity *= .07 + .93 * clamp(distance / 32)
    }
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(x, y)
    if (p.kind === 'ribbon') {
      ctx.rotate(.58 * sin(sway) + p.spin * .11)
      ctx.scale(p.size, p.size)
      ctx.strokeStyle = p.color
      ctx.lineWidth = .32
      ctx.beginPath()
      for (let i = 0; i <= 36; i++) {
        const u = i / 36
        ctx.lineTo(.46 * sin(4.5 * PI * u + sway * 1.6), (u - .5) * 4.1)
      }
      ctx.stroke()
    } else {
      ctx.rotate(p.phase + p.spin * t)
      const flip = p.kind === 'paper' ? .19 + .81 * abs(cos(p.phase + t * p.flip)) : 1
      ctx.scale(p.size, p.size * flip)
      ctx.fillStyle = p.color
      ctx.fill(shapes[p.kind])
    }
    ctx.restore()
  }

  function stop() {
    cancelAnimationFrame(raf)
    clearTimeout(timer)
    pieces = null
    delete canvas.dataset.state
    delete canvas.dataset.effect
    canvas.width = canvas.height = 1
  }
  function frame(now) {
    if (calm.matches && canvas.dataset.state === 'playing') return stop()
    const elapsed = max(0, (now - start) / 1000)
    if (elapsed > end) return stop()
    ctx.clearRect(0, 0, w, h)
    for (const p of pieces) paint(p, elapsed - p.delay)
    if (!calm.matches) raf = requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  calm.addEventListener('change', stop)

  return box => {
    cancelAnimationFrame(raf)
    clearTimeout(timer)
    const effect = next()
    canvas.dataset.state = calm.matches ? 'still' : 'playing'
    canvas.dataset.effect = effect.id
    w = canvas.clientWidth
    h = canvas.clientHeight
    const ratio = min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio)
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    // Оставляем свободное место вокруг текста, включая движущуюся подсказку.
    quietZones = [...document.querySelectorAll('.brand, .lang, .actions button, .hanging nav a')].map(el => {
      const r = el.getBoundingClientRect()
      const shift = el.closest('.hanging') ? parseFloat(getComputedStyle(el.parentElement).getPropertyValue('--shift')) || 0 : 0
      return {x:r.left + r.width / 2, y:r.top + r.height / 2 - shift / 2, rx:r.width / 2 + 5, ry:(r.height + shift) / 2 + 4}
    })
    pieces = scatter(effect, box)
    end = Math.max(...pieces.map(p => p.life + p.delay))
    start = performance.now()
    if (calm.matches) {
      frame(start + 680)
      timer = setTimeout(stop, 1050)
    } else raf = requestAnimationFrame(frame)
    deposit(effect)
    return effect
  }
}
