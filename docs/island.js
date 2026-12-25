// All drawings use the lettering's local coordinates, with y = 0 at the foot of each prop.
function drawing(c) {
  const paths = new Map()
  function shape(d, fill, stroke, width = 1) {
    if (!paths.has(d)) paths.set(d, new Path2D(d))
    const path = paths.get(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(path)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(path)
    }
  }

  function dot(x, y, r, color, ry = r) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, r, ry, 0, 0, 2 * PI)
    c.fill()
  }

  function glow(x, y, r, color) {
    const gradient = c.createRadialGradient(x, y, 0, x, y, r)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = gradient
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }

  return { shape, dot, glow }
}

function createIsland() {
  const { shape, dot, glow } = drawing(ctx)
  const main = document.querySelector('main')
  const stars = Array.from({ length: 70 }, () => [random(), random(), random()])
  const crown = Array.from({ length: 180 }, () => [random(), random() * 2 * PI, random()])
  let scale, pointer, beacon
  function entry(type, phase, delay) {
    const el = main.querySelector('[data-group="' + type + '"]')
    return { type, el, phase, next: delay, idleStart: -Infinity, near: 0, action: 0, intensity: 0 }
  }
  const tools = entry('tools', 0, 3)
  const games = entry('games', 2.1, 7)
  const support = entry('support', 4.2, 11)
  const spots = [tools, games, support]

  function resize() {
    scale = Math.max(unit, .66) / unit
    for (const [spot, x, y, height] of [[tools, 148, 0, 21], [games, 420, 22, 19]]) {
      spot.el.style.left = (x - left) * unit + 'px'
      spot.el.style.top = (y - topY - height * scale) * unit + 'px'
      spot.el.hidden = false
    }
    for (const spot of spots) {
      const box = spot.el.getBoundingClientRect()
      spot.x = box.left + box.width / 2
      spot.y = box.top + box.height / 2
    }
  }

  function track(e) {
    pointer = e.type === 'pointermove' && e.pointerType !== 'touch' ? { x: e.clientX, y: e.clientY } : null
    if (reduced.matches) paint()
  }
  main.addEventListener('pointermove', track)
  main.addEventListener('pointerleave', track)
  window.addEventListener('blur', track)

  function feedback() {
    const busy = main.classList.contains('gathering')
    const hovered = pointer && spots.find(s => s.el.matches(':hover'))
    let animating = spots.some(s => time - s.idleStart < 2.3)
    beacon = null
    for (const s of spots) {
      const selected = s.el.getAttribute('aria-pressed') === 'true'
      const focus = s.el.matches(':focus-visible')
      const distance = pointer ? Math.hypot(pointer.x - s.x, pointer.y - s.y) : Infinity
      const near = hovered === s || focus ? 1 : smooth((120 - distance) / 94)
      s.el.classList.toggle('near', distance <= 30 && (!hovered || hovered === s))
      s.near = reduced.matches ? near : mix(s.near, near, .22)
      if (!reduced.matches && time >= s.next && !busy && !animating) {
        s.idleStart = time
        s.next = time + 8 + random() * 7
        animating = true
      }
      const age = (time - s.idleStart) / 1.65
      s.idle = reduced.matches || busy || age >= 1 ? 0 : sin(age * PI) ** 2
      s.lean = pointer ? Math.max(-1, Math.min(1, (pointer.x - s.x) / 36)) : 0
      const pulse = reduced.matches ? .5 : .5 + .5 * sin(time * (1.36 + s.phase * .08) + s.phase)
      const muted = busy && !selected
      s.action = selected ? 1 : Math.max(s.near, .67 * s.idle) * (muted ? .45 : 1)
      s.intensity = (muted ? .12 : .31 + pulse * .27) + s.action * .56
      if (!busy && (s.near > .62 || s.idle > .28) && (!beacon || s.near > beacon.near)) beacon = s
    }
  }

  function aura(x, y, radius, tint, intensity) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, intensity)
    glow(x, y, radius * (.84 + intensity * .39), tint)
    ctx.restore()
  }

  function at(x, y, size, draw) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    ctx.lineJoin = ctx.lineCap = 'round'
    draw()
    ctx.restore()
  }

  function landscape(palette) {
    feedback()
    const width = right - left, height = bottomY - topY
    ctx.save()
    glow(365, -70, 380, '#29413921')
    glow(355, topY * .68, 480, '#25395332')
    for (const [u, v, r] of stars) {
      ctx.globalAlpha = (.3 + .7 * r) * (.66 + .3 * sin(time * .55 + u * 75)) * .27
      const x = left + u * width, y = topY + v * height * .56
      dot(x, y, (.32 + r * .56) / unit, '#e1e9ed')
    }
    ctx.restore()

    at(301, 0, 1, () => {
      shape('M-7 0Q2 -21 -3 -55L-22 -79L-4 -65L-1 -96L5 -69L27 -87L6 -60L5 -48L46 -61L43 -57L6 -42Q3 -19 8 0', '#967050')
      shape('M-4 0Q1 -26 0 -59L-14 -72M1 -51L3 -66L19 -79', null, '#bc9165', 2)
      at(32, -55, 1, () => {
        ctx.rotate(.11 * sin(time * 1.7))
        shape('M-7 3V41H7V-1', null, '#c9b894', 1.2)
        shape('M-11 39H11V43H-11Z', '#c88851')
      })
      for (const [r, a, shade] of crown) {
        const x = cos(a) * Math.sqrt(r) * 49 + 2 * wind(301, shade)
        const y = sin(a) * Math.sqrt(r) * 32 - 89 + 5 * sin(x * .16)
        const size = (8 + 5 * shade) * (1 - winter * .83) * (.85 + .15 * growth)
        const index = Math.max(0, Math.min(4, Math.floor(shade * 2 + (-y - 50) / 26)))
        if (winter < .96) leaf(x, y, a + wind(x) * .4, size, palette[index])
      }
      if (snow) {
        ctx.globalAlpha = snow
        shape('M-21 -80L-3 -65M5 -69L26 -87M6 -49L45 -62', null, '#ddebf1', 3)
      }
    })
  }

  function toolbox() {
    const { action, intensity } = tools
    aura(0, -19, 52, '#77ceff9e', intensity)
    shape('M-23 -22H23V-1H-23Z', '#8b412a', '#452f21', 2)
    shape('M-21 -17H21V-5H-21Z', '#c86239')
    shape('M-16 -17V-3M16 -17V-3', null, '#713925', 3)
    shape('M-22 -6H-17V-2H-22ZM17 -6H22V-2H17', '#e2ae62')
    ctx.save()
    shape('M-21 -21H21', null, '#b4edff', 1.4 + 1.8 * intensity)
    ctx.translate(0, -action * 7)
    aura(0, -16, 23, '#8cdeffea', intensity)
    shape('M-9 -30V-38Q-9 -40 -6 -40H6Q9 -40 9 -38V-30', null, '#edb97b', 3)
    shape('M-24 -19V-27L-20 -31H20L24 -27V-19Z', '#dd7244', '#6e392a', 1.6)
    shape('M-23 -27L-20 -31H20L23 -27Z', '#ffa568')
    shape('M-16 -31V-20M16 -31V-20', null, '#7c3b25', 3)
    shape('M-22 -18H-5M5 -18H22', null, '#9cddff', .7 + intensity)
    shape('M-4 -22H4V-14H-4Z', '#ffcf79', '#70482a')
    dot(0, -18, 1.5, '#633a25')
    if (snow) {
      ctx.globalAlpha = snow
      shape('M-21 -31H21', null, '#effaff', 5)
    }
    ctx.restore()
  }

  function gamepad() {
    const { action, idle, intensity } = games
    aura(0, -21, 53, '#ffcc458c', intensity)
    ctx.translate(0, -action * 6)
    ctx.rotate(.1 * idle * sin(7 * time) + games.lean * action * .06)
    // Shoulder buttons, grips, and the warm ivory faceplate.
    shape('M-23 -29Q-23 -36 -17 -36H-10L-8 -29M23 -29Q23 -36 17 -36H10L8 -29', '#93704e', '#483e35', 1.7)
    shape('M-27 -21Q-26 -33 -17 -33H17Q26 -33 27 -21L31 -6Q32 1 26 1Q21 2 14 -9H-14Q-21 2 -26 1Q-32 1 -31 -6Z', '#ac8858', '#39342d', 2)
    shape('M-26 -21Q-24 -32 -17 -32H17Q24 -32 26 -21L30 -6Q30 0 25 -3L15 -13H-15L-25 -3Q-30 0 -30 -6Z', '#f4e5be')
    shape('M-24 -25Q-22 -31 -16 -31H16Q22 -31 24 -25', null, '#fff9df', 2)
    shape('M-23 -21H-10M-16.5 -27.5V-14.5', null, '#363941', 4)
    for (const [x, y, color] of [[12,-20,'#799d78'],[18,-26,'#7eabd1'],[23,-20,'#de6754'],[17,-15,'#eeaa3b']]) {
      dot(x, y, 3, '#654e3a')
      dot(x, y - .45, 2.35, color)
    }
    shape('M-5 -19H-2M2 -19H5', null, '#796853', 2.2)
    glow(0, -26, 8 + action * 7, '#ffb900aa')
    dot(0, -26, 1.55 + action, '#fffce1')
    if (action > .1) glow(23, -20, 9 * action, '#ffcb57cf')
    if (snow) {
      ctx.globalAlpha = snow
      shape('M-21 -35Q-16 -37 -11 -35M10 -35Q17 -37 21 -35', null, '#effaff', 4)
    }
  }

  function landmarks() {
    at(148, -2 * snow, scale, toolbox)
    at(420, 22 - 3 * snow, scale, gamepad)
  }
  return { resize, landscape, landmarks, support, get beacon() { return beacon }, get pointer() { return pointer } }
}
