// Free flight is in screen pixels. Only landings follow the moving landscape.
function createFlight(insects) {
  const twigs = branches.filter(b => b.level === 1 && b.y > 80)
  const blades = grass.filter(g => g.height > 18 && (
    g.x > 174 && g.x < 187 || g.x > 361 && g.x < 379 ||
    g.x > 589 && g.x < 637 || g.x > 705))
  let width, height, gap, nextLanding, previousBeacon, perchIndex = 0

  // The rotating order is independent of the catalogue and its search order.
  // Reserve the first foreground spot for the first published work on load.
  const realCount = insects.length
  // Sponsorship lights live in the flower and never enter the roaming pool.
  const order = insects.filter(b => b.type !== 'support')
  const guide = order.find(b => b.type === 'tools')
  for (let i = order.length - 1; i > 1; i--) {
    const j = 1 + Math.floor(random() * i)
    const swap = order[i]
    order[i] = order[j]
    order[j] = swap
  }
  let density, nextChange, nextGather
  const active = []

  function populate(dt, held, browsing) {
    // In test mode every requested light participates, even above the usual cap.
    const testing = insects.length > realCount
    const limit = testing ? insects.length : Math.round(60 * density)
    const near = Math.round(8 * density)
    const middle = Math.round(24 * density)
    const still = reduced.matches
    if (order.length > 1 && !still && !browsing && time >= nextChange) {
      order.unshift(order.pop())
      nextChange = time + 1.8 + random() * 1.1
    }

    active.length = 0
    const step = still ? 1 : 1 - Math.exp(-dt * 2.6)
    for (let i = 0; i < order.length; i++) {
      const b = order[i]
      const wanted = i < limit || b === held
      const depth = i < near ? 1 : i < middle ? .5 : testing ? .14 : 0
      const k = b.presence === undefined ? 1 : step
      b.presence = mix(b.presence ?? 0, Number(wanted), k)
      b.depth = mix(b.depth, depth, k)
      if (b.presence < .015 && !wanted) {
        b.presence = 0
        b.landing = null
        b.rest = 0
      } else active.push(b)
    }
    gap = Math.min(132, Math.sqrt(width * height * .38 / Math.max(1, active.length)) * 1.25)
  }

  function reset(w, h) {
    width = w
    height = h
    density = Math.max(.6, Math.min(1, Math.sqrt(w * h / 900000)))
    nextChange = time + 4
    nextLanding = time + 1.6
    nextGather = time + 16 + random() * 9
    for (const b of order) initialize(b)
    if (guide && island.tools.guiding && !reduced.matches) {
      const beacon = island.tools
      const x = Math.min(width - 28, beacon.x + width * .16)
      const y = Math.max(42, beacon.y - height * .24)
      guide.pos = { x, y }
      guide.landing = { beacon, intro: true, x, y, elapsed: time, duration: 1.5, stay: 3.3 }
    }
  }

  function initialize(b) {
    b.heading = random() * 2 * PI
    b.presence = undefined
    b.speed = density * (32 + 13 * random())
    b.landing = null
    b.rest = 0
  }

  function sync(added) {
    // Rotation changes the drawing order; the catalogue indices stay stable.
    for (let i = order.length - 1; i >= 0; i--) {
      if (order[i].index >= insects.length) order.splice(i, 1)
    }
    for (const b of added) {
      initialize(b)
      b.presence = 0
      order.push(b)
    }
  }

  function point(perch) {
    return { x: (perch.px - left) * unit, y: (perch.py - topY) * unit - 3 }
  }

  function visit(held) {
    nextLanding = time + 3.4 + random() * 3.2
    const sites = [twigs]
    if (blades.length) sites.push(blades)
    const choices = sites[perchIndex++ % sites.length]
    const perch = choices[Math.floor(random() * choices.length)]
    const p = point(perch)
    let visitor, best = Infinity
    for (const b of active) {
      if (b === held || b.landing || b.depth < .3) continue
      const distance = Math.hypot(b.pos.x - p.x, b.pos.y - p.y)
      // Prefer a nearby, visible light with room for an arcing approach.
      const score = Math.abs(distance - 84) + (1 - b.depth) * 100 + random() * 50
      if (score < best) {
        best = score
        visitor = b
      }
    }
    if (!visitor) return
    const { x, y } = visitor.pos
    const duration = Math.min(6, 1.2 + Math.hypot(x - p.x, y - p.y) / 86)
    visitor.landing = { perch, x, y, duration, elapsed: 0, stay: 3 + random() * 3 }
  }

  function land(b, dt) {
    const l = b.landing
    l.elapsed += dt
    const p = l.intro ? {
      x: l.beacon.x - 39 + 7 * cos(l.elapsed * 3),
      y: l.beacon.y - 27 + 6 * sin(l.elapsed * 3)
    } : l.beacon ? {
      x: l.beacon.x + 23 * cos(l.elapsed * 3),
      y: l.beacon.y - 31 + 9 * sin(l.elapsed * 3)
    } : point(l.perch)
    if (l.orbit !== undefined) {
      const a = l.orbit + l.elapsed * .91
      p.x += 30 * cos(a)
      p.y += 17 * sin(a)
    }
    const t = smooth(l.elapsed / l.duration)
    b.pos.x = mix(l.x, p.x, t)
    b.pos.y = mix(l.y, p.y, t) - Math.min(44, l.y * .42) * sin(PI * t)
    b.rest = l.beacon || l.orbit !== undefined ? 0 : smooth((t - .8) * 5)
    if (l.perch?.height && b.rest > 0) l.perch.load = b.rest
    if (l.elapsed > l.duration + l.stay) {
      b.landing = null
      b.heading = -PI / 2 + random() * 1.8 - .9
    }
  }

  // Occasionally two or three nearby lights circle the same moving twig.
  function gather(held) {
    nextGather = time + 31 + random() * 28
    const perch = twigs[Math.floor(random() * twigs.length)]
    const p = point(perch)
    const distance = b => Math.hypot(b.pos.x - p.x, b.pos.y - p.y)
    const visitors = active.filter(b => b !== held && !b.landing && b.depth > .28 && distance(b) < 420)
      .sort((a, b) => distance(a) - distance(b)).slice(0, 3)
    if (visitors.length < 2) return
    visitors.forEach((b, i) => {
      b.landing = { perch, ...b.pos, orbit: i * 2 * PI / visitors.length, elapsed: 0, duration: 3.4, stay: 4 + random() }
    })
    nextLanding = time + 8
  }

  function advance(dt, held, browsing) {
    populate(dt, held, browsing)
    if (guide?.landing?.intro && !island.tools.guiding) guide.landing = null
    for (const g of blades) g.load = 0
    if (browsing || !dt || reduced.matches) return
    const beacon = island.beacon
    if (beacon && beacon !== previousBeacon && !active.some(b => b.landing?.beacon === beacon)) {
      let visitor, distance = Infinity
      for (const b of active) {
        if (b === held || b.landing || b.type !== beacon.type) continue
        const d = Math.hypot(b.pos.x - beacon.x, b.pos.y - beacon.y)
        if (d < distance) {
          visitor = b
          distance = d
        }
      }
      if (visitor) {
        const { x, y } = visitor.pos
        visitor.landing = { beacon, x, y, elapsed: 0, duration: Math.min(3, .7 + distance / 180), stay: 1.8 }
      }
    }
    previousBeacon = beacon
    if (time >= nextGather) gather(held)
    if (time >= nextLanding) visit(held)

    // Short-range separation spreads lights out without pulling them back
    // toward their starting positions. Paused lights stay easy to select.
    const repulsion = 54 * Math.min(1, gap / 100)
    for (const b of active) b.pushX = b.pushY = 0
    for (let i = 0; i < active.length; i++) {
      const a = active[i]
      for (let j = 0; j < i; j++) {
        const b = active[j]
        const dx = a.pos.x - b.pos.x, dy = a.pos.y - b.pos.y
        const d2 = dx * dx + dy * dy
        if (d2 >= gap * gap) continue
        const d = Math.max(.1, Math.sqrt(d2))
        const force = repulsion * (1 - d / gap) ** 2 / d
        a.pushX += dx * force
        a.pushY += dy * force
        b.pushX -= dx * force
        b.pushY -= dy * force
      }
    }

    // Steer into the scene before reaching an edge.
    const margin = Math.min(52, width * .08)
    const groundY = -topY * unit
    const bottom = Math.min(height, groundY + 94 * unit)
    const avoid = (v, limit) => clamp(1 - v / margin) - clamp(1 - (limit - v) / margin)
    for (const b of active) {
      if (b === held) {
        if (b.landing?.perch?.height) b.landing.perch.load = b.rest
        continue
      }
      if (b.landing) {
        land(b, dt)
        continue
      }
      b.rest = Math.max(0, b.rest - dt * 3)
      const p = b.pos
      const turn = time * (.74 + b.depth * .46) + b.phase
      b.heading += dt * (.61 * sin(turn) + .47 * sin(turn * 2.74 + b.phase))
      const speed = b.speed * (.23 + .77 * b.depth) * (1 + .23 * sin(1.8 * turn) + b.rest)
      let vx = cos(b.heading), vy = sin(b.heading)
      // Use the full sky, leaving the space below the wordmark clear.
      const side = smooth((Math.abs(p.x - width / 2) - 365 * unit) / 46)
      const low = groundY - 36 + side * (36 + 40 * unit)
      vy -= dt * 2.3 * clamp((p.y - low) / 48)
      vx += dt * 6 * avoid(p.x, width)
      vy += dt * 6 * avoid(p.y, bottom)
      if (p.x < 16 && vx < 0 || p.x > width - 16 && vx > 0) vx = -vx
      if (p.y < 20 && vy < 0 || p.y > bottom - 20 && vy > 0) vy = -vy
      b.heading = Math.atan2(vy, vx)
      p.x = Math.max(14, Math.min(width - 14, p.x + (cos(b.heading) * speed + b.pushX + 16 * gust((p.x / unit) + left)) * dt))
      p.y = Math.max(18, Math.min(bottom - 18, p.y + (sin(b.heading) * speed + b.pushY) * dt))
    }
  }
  return { reset, advance, order, sync }
}
