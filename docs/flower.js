// Use the landscape's clock, wind and coordinate system so the flower stays
// rooted in the grass as the viewport changes.
function createFlower(rootX, rootY) {
  const trigger = document.querySelector('.flower')
  let watered = -Infinity, moisture = 0, nod = 0, pollinated = -Infinity
  const { dot, glow } = drawing(ctx)
  const flower = { x: rootX, y: rootY - 39, resize: positionTrigger, draw }

  flower.catchRain = (amount = 1) => {
    nod = Math.min(1, nod + .36)
    moisture = Math.min(18, moisture + amount)
    if (moisture >= 18 && time - pollinated > 3) {
      moisture = 0
      pollinated = time
    }
  }

  function positionTrigger() {
    // Keep the hit area still while the flower bends toward the pointer.
    const stem = 39 * Math.max(.62, unit)
    trigger.style.left = (rootX - left) * unit + 'px'
    // Keep the bottom of the 52px touch target clear of the hyphen.
    trigger.style.top = (rootY - topY) * unit - Math.max(27, stem - 6) + 'px'
    trigger.style.setProperty('--guide', Math.max(17, (rootY + 30) * unit - stem - 15) + 'px')
  }

  trigger.addEventListener('click', () => {
    if (trigger.getAttribute('aria-pressed') !== 'true') watered = time
  })
  trigger.hidden = false
  return flower

  function draw({ action, intensity, lean, bend }) {
    const age = time - Math.max(watered, pollinated)
    const bloom = reduced.matches ? 0 : smooth(age / .9) * (1 - smooth((age - 4) / 2))
    const attention = reduced.matches ? 0 : action
    const scale = Math.max(.62, unit)
    const sway = wind(rootX) * 5 + attention * lean * 7
    if (reduced.matches) nod = moisture = 0
    else {
      nod *= .78
      moisture = Math.max(0, moisture - .025)
    }
    const height = 39 + 5 * bloom + 2 * attention - 4 * nod + 34 * bend
    const baseY = jade.surfaceY(rootX, rootY)
    flower.x = rootX + sway * scale / unit
    flower.y = baseY - height * scale / unit

    ctx.save()
    ctx.translate(rootX, baseY)
    ctx.scale(scale / unit, scale / unit)
    const stem = '#93ad62'
    blade(0, 1, sway, -height, -3, 1.5, stem)
    leaf(-1, -10, -2.25 + sway * .02, 15, stem)
    leaf(0, -17, -.75 + sway * .02, 13, stem)
    if (bloom) {
      leaf(3, -4, -.52, 20 * bloom, '#b4cd83')
      leaf(-5, -3, -2.6, 16 * bloom, '#96b96c')
    }
    ctx.translate(sway, -height)
    ctx.save()
    ctx.globalAlpha = Math.min(1, intensity)
    glow(0, 0, 33 + 14 * intensity, '#ff8db1b0')
    const sinceRain = time - pollinated
    if (!reduced.matches && sinceRain < 2) {
      ctx.globalAlpha = sin(PI*sinceRain/2)
      for (let i=0; i<8; i++) {
        dot(16*sin(i*3.9+sinceRain), -7-sinceRain*(10+i*2), 1.2, '#ffe994')
      }
    }
    ctx.restore()
    ctx.rotate(sway * .035)
    ctx.scale(1 - .65 * bend, 1 + bend)
    ctx.scale(1 + bloom * .25 + attention * .14, 1 + bloom * .25 + attention * .14)

    for (let i = 0; i < 11; i++) {
      leaf(0, 0, i * 2 * PI / 11, 10 + sin(i * 4), i % 2 ? '#fffbee' : '#ffe7e0')
    }
    dot(0, 0, 3.6, '#f5c94e')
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
}
