// Use the landscape's clock, wind and coordinate system so the flower stays
// rooted in the grass through resizes and interrupted season changes.
function createFlower(rootX, rootY) {
  const trigger = document.querySelector('.flower')
  const dialog = document.querySelector('dialog')
  const codes = dialog.querySelectorAll('.codes button')
  let watered = -Infinity, thanked = -Infinity, lean = 0, attention = 0
  const flower = { x: rootX, y: rootY - 39, visit: 0, resize: positionTrigger, draw }

  function positionTrigger() {
    // Keep the hit area still while the flower bends toward the pointer.
    const stem = 39 * Math.max(.62, unit)
    trigger.style.left = (rootX - left) * unit + 'px'
    trigger.style.top = (rootY - topY) * unit - stem + 6 + 'px'
    trigger.style.setProperty('--guide', Math.max(17, (rootY + 30) * unit - stem - 15) + 'px')
  }

  function zoom(selected) {
    for (const code of codes) {
      code.hidden = !!selected && code !== selected
      code.setAttribute('aria-pressed', code === selected)
      code.setAttribute('aria-label', (code === selected ? '缩小' : '放大') + code.querySelector('img').alt)
    }
  }
  for (const code of codes) {
    code.addEventListener('click', () => zoom(code.getAttribute('aria-pressed') === 'true' ? null : code))
  }

  trigger.addEventListener('pointermove', e => {
    const box = trigger.getBoundingClientRect()
    lean = (e.clientX - box.left) / box.width * 2 - 1
  })
  trigger.addEventListener('click', () => {
    hide()
    for (const img of dialog.querySelectorAll('img[data-src]')) {
      img.src = img.dataset.src
      img.removeAttribute('data-src')
    }
    watered = time
    dialog.showModal()
  })
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) {
      dialog.close()
    }
  })
  dialog.addEventListener('close', () => {
    zoom(null)
    thanked = time
  })
  trigger.hidden = false
  return flower

  function draw() {
    const [spring, summer, autumn, frost] = weights
    const age = time - thanked
    const bloom = reduced.matches ? 0 : smooth(age / .9) * (1 - smooth((age - 4) / 2))
    flower.visit = reduced.matches ? 0 : smooth(age / 1.8) * (1 - smooth((age - 3.4) / 2))
    const interested = !dialog.open && trigger.matches(':hover, :focus-visible')
    attention = reduced.matches ? 0 : mix(attention, Number(interested), .18)
    const scale = Math.max(.62, unit)
    const sway = wind(rootX) * 5 + attention * lean * 7
    const height = 39 + 5 * bloom + 2 * attention
    flower.x = rootX + sway * scale / unit
    flower.y = rootY - height * scale / unit

    ctx.save()
    ctx.translate(rootX, rootY)
    ctx.scale(scale / unit, scale / unit)
    const stem = frost > .5 ? '#acc1c6' : autumn > .5 ? '#bba063' : '#93ad62'
    blade(0, 1, sway, -height, -3, 1.5, stem)
    leaf(-1, -10, -2.25 + sway * .02, 15, stem)
    leaf(0, -17, -.75 + sway * .02, 13, stem)
    if (bloom) {
      leaf(3, -4, -.52, 20 * bloom, '#b4cd83')
      leaf(-5, -3, -2.6, 16 * bloom, '#96b96c')
    }
    ctx.translate(sway, -height)
    ctx.rotate(sway * .035)
    ctx.scale(1 + bloom * .25 + attention * .14, 1 + bloom * .25 + attention * .14)

    if (spring) {
      ctx.globalAlpha = spring
      for (let i = -2; i <= 2; i++) {
        const angle = -PI / 2 + i * (.32 + .17 * attention + .35 * bloom)
        leaf(0, 3, angle, 13 - Math.abs(i), ['#f6a6a1', '#ffd2cb', '#ffe4d7'][Math.abs(i)])
      }
      leaf(0, 4, -2.5, 7, '#93ad62')
      leaf(0, 4, -.65, 7, '#bdd783')
    }
    if (summer) {
      ctx.globalAlpha = summer
      for (let i = 0; i < 11; i++) leaf(0, 0, i * 2 * PI / 11, 10 + sin(i * 4), '#fffbee')
      ctx.fillStyle = '#f5c94e'
      ctx.beginPath()
      ctx.arc(0, 0, 3.6, 0, PI * 2)
      ctx.fill()
    }
    if (autumn) {
      ctx.globalAlpha = autumn
      for (let i = 0; i < 23; i++) seedTuft(i * 2 * PI / 23, 8 + sin(i * 5))
      if (!reduced.matches) {
        const t = (time % 5) / 5
        ctx.save()
        ctx.translate(7 + t * 65, -6 - t * 48 + 6 * sin(t * 10))
        ctx.globalAlpha *= 1 - smooth(t)
        seedTuft(-1 + .6 * sin(t * 8), 8)
        ctx.restore()
      }
    }
    if (frost) {
      ctx.globalAlpha = frost
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3 - PI / 2
        leaf(0, 0, a, 11, '#a7d4ec')
        leaf(0, 0, a + PI / 6, 7, '#e4f7ff')
      }
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(0, -2 * snow, 2 + snow, 0, PI * 2)
      ctx.fill()
    }
    ctx.restore()

    if (!reduced.matches && time - watered < .65) {
      for (let i = 0; i < 3; i++) {
        const t = (time - watered - i * .11) / .36
        if (t >= 0 && t < 1) {
          leaf(flower.x + (i - 1) * 5 / unit, flower.y - (48 - 44 * t * t) / unit, PI / 2, 7 / unit, '#bde8fc')
        }
      }
    }
  }

  function seedTuft(angle, length) {
    const x = cos(angle) * length, y = sin(angle) * length
    ctx.strokeStyle = '#f5edd9bc'
    ctx.lineWidth = .7
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(x, y)
    ctx.stroke()
    leaf(x, y, angle - .6, 3.5, '#fff7e4')
    leaf(x, y, angle + .6, 3.5, '#fff7e4')
  }
}
