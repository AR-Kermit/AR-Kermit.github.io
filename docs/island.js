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
  // Sky details use CSS pixels, independent of the lettering's responsive scale.
  const stars = Array.from({ length: 125 }, () => [random(), random(), random()])
  let nextMeteor = 6, meteor = null

  function shootingStar(w, h) {
    if (reduced.matches) return
    if (time >= nextMeteor) {
      meteor = { x: w * (.55 + random() * .38), y: h * (.05 + random() * .13), start: time }
      nextMeteor = time + 19 + random() * 29
    }
    if (!meteor) return
    const t = (time - meteor.start) / 1.28
    if (t >= 1) {
      meteor = null
      return
    }
    const length = Math.min(w * .42, h * .62, 360)
    ctx.save()
    ctx.translate(meteor.x - length * t, meteor.y + length * t * .43)
    ctx.rotate(-.406)
    ctx.globalAlpha = sin(PI * t) ** 2 * .88
    const tail = ctx.createLinearGradient(0, 0, length * .48, 0)
    tail.addColorStop(0, '#fffadf')
    tail.addColorStop(.3, '#a6e7ff80')
    tail.addColorStop(1, '#85ccff00')
    ctx.fillStyle = tail
    ctx.beginPath()
    ctx.moveTo(0, -1)
    ctx.lineTo(length * .48, 0)
    ctx.lineTo(0, 1)
    ctx.fill()
    glow(0, 0, 10, '#acebff88')
    dot(0, 0, 1.35, '#fffdea')
    ctx.restore()
  }

  function sky(w, h) {
    ctx.save()
    ctx.translate(left, topY)
    ctx.scale(1 / unit, 1 / unit)
    const quiet = main.classList.contains('gathering') ? .24 : 1
    const horizon = -topY * unit
    for (let i = 0; i < 3; i++) {
      ctx.save()
      ctx.translate(w * (.21 + i * .28 + .06 * sin(.097 * time + i)), horizon - (54 + 58 * i) * unit)
      ctx.scale(1, .26 + .04 * i)
      glow(0, 0, w * .42, '#518e9020')
      ctx.restore()
    }
    for (const [u, v, r] of stars) {
      ctx.globalAlpha = quiet * (.18 + .65 * r) * (.6 + .27 * sin(.54 * time + u * 83))
      dot(w * u, v * horizon, .26 + r * .78, '#d0e7ff')
    }
    ctx.globalAlpha = quiet
    if (quiet === 1) shootingStar(w, h)
    ctx.restore()
  }

  let scale, pointer, beacon
  function entry(type, phase, delay) {
    const el = main.querySelector('[data-group="' + type + '"]')
    const spot = { type, el, phase, next: delay, idleStart: -Infinity, near: 0, action: 0,
      intensity: 0, bend: 0, velocity: 0 }
    el.addEventListener('click', () => {
      spot.over = true
      spot.velocity = -5.8
    })
    return spot
  }
  const tools = entry('tools', 0, 3)
  const games = entry('games', 2.1, 7)
  const support = entry('support', 4.2, 11)
  support.visitDuration = 8
  support.visitStart = -Infinity
  const spots = [tools, games, support]

  // Use the real toolbox and its existing hover label for the first visit.
  function guide() {
    tools.guiding = true
    tools.next = 14
    main.classList.add('guiding')
    main.addEventListener('pointerdown', endGuide)
    main.addEventListener('focusin', endGuide)
    try { sessionStorage.setItem('toolboxGuided', '1') } catch {}
  }

  function endGuide() {
    tools.guiding = false
    main.classList.remove('guiding')
    tools.el.classList.remove('guided')
    main.removeEventListener('pointerdown', endGuide)
    main.removeEventListener('focusin', endGuide)
  }

  function resize() {
    scale = Math.max(unit, .66) / unit
    for (const [spot, x, y, height] of [[tools, 148, 0, 21], [games, 420, 22, 19]]) {
      spot.el.hidden = false
      spot.el.style.left = (x - left) * unit + 'px'
      // The hit target can be taller than the prop on a small screen.
      spot.el.style.top = (y - topY) * unit - Math.max(height * scale * unit, spot.el.offsetHeight / 2 + 1) + 'px'
    }
    for (const spot of spots) {
      const box = spot.el.getBoundingClientRect()
      spot.x = box.left + box.width / 2
      spot.y = box.top + box.height / 2
    }
  }

  function track(e) {
    breeze.track(e)
    pointer = e.type === 'pointermove' && e.pointerType !== 'touch' ? { x: e.clientX, y: e.clientY } : null
    if (reduced.matches) paint()
  }
  main.addEventListener('pointermove', track)
  main.addEventListener('pointerleave', track)
  window.addEventListener('blur', track)

  function feedback(dt) {
    const busy = main.classList.contains('gathering')
    const hovered = pointer && spots.find(s => s.el.matches(':hover'))
    if (tools.guiding && (busy || time >= 4.8 || hovered || main.querySelector('.firefly.held'))) endGuide()
    const highlight = !tools.guiding ? 0 : reduced.matches ? 1 :
      smooth((time - 1) / .65) * smooth((4.8 - time) / .65)
    tools.el.classList.toggle('guided', highlight > .35)
    let animating = tools.guiding || spots.some(s => time - s.idleStart < 2.3)
    beacon = null
    for (const s of spots) {
      const selected = s.el.getAttribute('aria-pressed') === 'true'
      const focus = s.el.matches(':focus-visible')
      const distance = pointer ? Math.hypot(pointer.x - s.x, pointer.y - s.y) : Infinity
      const near = hovered === s || focus ? 1 : smooth((120 - distance) / 94)
      s.el.classList.toggle('near', distance <= 30 && (!hovered || hovered === s))
      s.near = reduced.matches ? near : mix(s.near, near, .22)
      if (!reduced.matches && !s.empty && time >= s.next && !busy && !animating) {
        s.idleStart = time
        if (s === support) s.visitStart = time
        s.next = time + (s.visitDuration || 0) + 8 + random() * 7
        animating = true
      }
      // Give the returning lights time to settle before the next visit.
      if (s === support && (busy || reduced.matches)) {
        s.idleStart = s.visitStart = -Infinity
        if (selected) s.next = Math.max(s.next, time + 8)
      }
      const age = (time - s.idleStart) / 1.65
      s.idle = reduced.matches || busy || age >= 1 ? 0 : sin(age * PI) ** 2
      s.lean = pointer ? Math.max(-1, Math.min(1, (pointer.x - s.x) / 36)) : 0
      const pulse = reduced.matches ? .5 : .5 + .5 * sin(time * (1.36 + s.phase * .08) + s.phase)
      const muted = busy && !selected
      s.action = selected ? 1 : Math.max(s.near, .67 * s.idle, s === tools ? highlight : 0) * (muted ? .45 : 1)
      if (near === 1 && !s.over && !muted) s.velocity = 3.1
      s.over = near === 1
      flex(s, 0, 20, dt)
      s.intensity = (muted || s.empty ? .12 : .31 + pulse * .27) + s.action * .56
      if (!busy && s.idle > .28) beacon = s
    }
  }

  function aura(x, y, radius, tint, intensity) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, intensity)
    glow(x, y, radius * (.84 + intensity * .39), tint)
    ctx.restore()
  }

  function at(x, y, spot, draw) {
    y = jade.surfaceY(x, y)
    const matrix = new DOMMatrix().translate(x, y)
      .scale(scale * (1 - spot.bend * .56), scale * (1 + spot.bend))
    ctx.save()
    ctx.transform(matrix.a, 0, 0, matrix.d, x, y)
    ctx.lineJoin = ctx.lineCap = 'round'
    draw()
    ctx.restore()
    return matrix
  }

  function landscape(dt) {
    feedback(dt)
    sky(canvas.clientWidth, canvas.clientHeight)
  }

  // Visible outlines and rain collision geometry share the same paths.
  const lid = 'M-24 -19V-27L-20 -31H20L24 -27V-19Z'
  const shell = 'M-27 -21Q-26 -33 -17 -33H17Q26 -33 27 -21L31 -6Q32 1 26 1Q21 2 14 -9H-14Q-21 2 -26 1Q-32 1 -31 -6Z'
  const lidPath = new Path2D(lid)
  const shellPath = new Path2D(shell)
  const boxPath = new Path2D('M-23 -22H23V-1H-23Z')
  const surfaces = { tools: new Path2D(), games: new Path2D() }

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
    shape(lid, '#dd7244', '#6e392a', 1.6)
    shape('M-23 -27L-20 -31H20L23 -27Z', '#ffa568')
    shape('M-16 -31V-20M16 -31V-20', null, '#7c3b25', 3)
    shape('M-22 -18H-5M5 -18H22', null, '#9cddff', .7 + intensity)
    shape('M-4 -22H4V-14H-4Z', '#ffcf79', '#70482a')
    dot(0, -18, 1.5, '#633a25')
    ctx.restore()
  }

  function gamepadAngle() {
    return .1 * games.idle * sin(7 * time) + games.lean * games.action * .06
  }

  function gamepad() {
    const { action, intensity } = games
    aura(0, -21, 53, '#ffcc458c', intensity)
    ctx.translate(0, -action * 6)
    ctx.rotate(gamepadAngle())
    // Shoulder buttons, grips, and the warm ivory faceplate.
    shape('M-23 -29Q-23 -36 -17 -36H-10L-8 -29M23 -29Q23 -36 17 -36H10L8 -29', '#93704e', '#483e35', 1.7)
    shape(shell, '#ac8858', '#39342d', 2)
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
  }

  function landmarks() {
    const box = at(148, 0, tools, toolbox)
    const pad = at(420, 22, games, gamepad)
    surfaces.tools = new Path2D()
    surfaces.tools.addPath(boxPath, box)
    surfaces.tools.addPath(lidPath, box.translate(0,-tools.action*7))
    surfaces.games = new Path2D()
    surfaces.games.addPath(shellPath, pad
      .translate(0,-games.action*6).rotate(gamepadAngle()*180/PI))
  }
  return { resize, landscape, landmarks, guide, tools, games, support, surfaces, get beacon() { return beacon } }
}
