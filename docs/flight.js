// Free flight is in screen pixels. Only landings follow the moving landscape.
function createFlight(insects) {
  const twigs = branches.filter(b => b.level === 1 && b.y > 80)
  const blades = grass.filter(g => g.height > 18 && (
    g.x > 174 && g.x < 187 || g.x > 361 && g.x < 379 ||
    g.x > 589 && g.x < 637 || g.x > 705))
  let width, height, gap, nextLanding, previousBeacon, perchIndex = 0

  // The rotating order is independent of the catalogue and its search order.
  // Reserve the first foreground spot for the first published work on load.
  const order = insects.slice()
  for (let i = order.length - 1; i > 1; i--) {
    const j = 1 + Math.floor(random() * i)
    const swap = order[i]
    order[i] = order[j]
    order[j] = swap
  }
  let density, activity, nextChange
  const active = []

  function populate(dt, held, browsing) {
    const [spring, summer, autumn, frost] = weights
    activity = .71 * spring + summer + .55 * autumn + .22 * frost
    const limit = Math.min(order.length * (1 - .4 * frost), (40 * spring + 60 * summer + 29 * autumn + 8 * frost) * density)
    const near = (5 * spring + 8 * summer + 4 * autumn + frost) * density
    const middle = near + (11 * spring + 16 * summer + 8 * autumn + 2 * frost) * density
    const still = reduced.matches
    if (order.length > 1 && !still && !browsing && time >= nextChange) {
      order.unshift(order.pop())
      nextChange = time + (1.8 + random() * 1.1) / activity
    }

    active.length = 0
    const step = still ? 1 : 1 - Math.exp(-dt * 2.6)
    for (let i = 0; i < order.length; i++) {
      const b = order[i]
      const wanted = i < Math.round(limit) || b === held
      const depth = i < Math.max(1, Math.round(near)) ? 1 : i < Math.round(middle) ? .5 : 0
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
    for (const b of insects) {
      b.heading = random() * 2 * PI
      b.presence = undefined
      b.speed = density * (32 + 13 * random())
      b.landing = null
      b.rest = 0
    }
  }

  function point(perch) {
    return { x: (perch.px - left) * unit, y: (perch.py - topY) * unit - 3 }
  }

  function visit(held) {
    nextLanding = time + (3.4 + random() * 3.2) / activity
    const sites = [twigs]
    if (winter < .45 && snow < .15 && blades.length) sites.push(blades)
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
    const p = l.beacon ? {
      x: l.beacon.x + 23 * cos(l.elapsed * 3),
      y: l.beacon.y - 31 + 9 * sin(l.elapsed * 3)
    } : point(l.perch)
    const t = smooth(l.elapsed / l.duration)
    b.pos.x = mix(l.x, p.x, t)
    b.pos.y = mix(l.y, p.y, t) - Math.min(44, l.y * .42) * sin(PI * t)
    b.rest = l.beacon ? 0 : smooth((t - .8) * 5)
    if (l.elapsed > l.duration + l.stay || winter > .6 && l.perch?.height) {
      b.landing = null
      b.heading = -PI / 2 + random() * 1.8 - .9
    }
  }

  function advance(dt, held, browsing) {
    populate(dt, held, browsing)
    if (browsing || !dt || reduced.matches) return
    const beacon = island.beacon
    if (beacon && (winter < .7 || beacon.near > .62) && beacon !== previousBeacon && !active.some(b => b.landing?.beacon === beacon)) {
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
    if (time >= nextLanding && winter < .8) visit(held)

    // Short-range separation spreads lights out without pulling them back
    // toward their starting positions. Paused lights stay easy to select.
    const repulsion = 54 * activity * Math.min(1, gap / 100)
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
    const band = Math.min(height * .42, 240 * unit + 88)
    const avoid = (v, limit) => clamp(1 - v / margin) - clamp(1 - (limit - v) / margin)
    for (const b of active) {
      if (b === held) continue
      if (b.landing) {
        land(b, dt)
        continue
      }
      b.rest = Math.max(0, b.rest - dt * 3)
      const p = b.pos
      const turn = time * (.74 + b.depth * .46) + b.phase
      b.heading += dt * (.61 * sin(turn) + .47 * sin(turn * 2.74 + b.phase))
      const speed = b.speed * activity * (.23 + .77 * b.depth) * (1 + .23 * sin(1.8 * turn) + b.rest)
      let vx = cos(b.heading), vy = sin(b.heading)
      // Keep the open sky quiet. A broad, soft band leaves room for
      // excursions while turning the flight back toward the canopies.
      const edge = Math.abs(p.x - width / 2) / width
      const high = groundY - band * (1.08 - .4 * b.depth)
      const low = groundY - 44 + smooth((edge - .25) * 7) * 95
      vy += dt * (1.65 * clamp((high - p.y) / 72) - 2.3 * clamp((p.y - low) / 48))
      vx += dt * 6 * avoid(p.x, width)
      vy += dt * 6 * avoid(p.y, height)
      if (p.x < 16 && vx < 0 || p.x > width - 16 && vx > 0) vx = -vx
      if (p.y < 20 && vy < 0 || p.y > height - 20 && vy > 0) vy = -vy
      b.heading = Math.atan2(vy, vx)
      p.x = Math.max(14, Math.min(width - 14, p.x + (cos(b.heading) * speed + b.pushX) * dt))
      p.y = Math.max(18, Math.min(height - 18, p.y + (sin(b.heading) * speed + b.pushY) * dt))
    }
  }
  return { reset, advance, order }
}
