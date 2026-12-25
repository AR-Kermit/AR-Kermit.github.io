// Velocities live in screen space so the same gesture works at any zoom.
// A swept segment deposits wind even between widely spaced pointer events.
function createBreeze() {
  const main = document.querySelector('main')
  const cell = 18
  let cols, rows, horizontal, vertical, scratch, lastStroke, pointer
  let light = null, lastFast = -Infinity

  function reset() {
    cols = Math.ceil(canvas.clientWidth / cell) + 2
    rows = Math.ceil(canvas.clientHeight / cell) + 2
    horizontal = new Float32Array(cols * rows)
    vertical = new Float32Array(cols * rows)
    scratch = new Float32Array(cols * rows)
    pointer = light = null
    lastStroke = lastFast = -Infinity
  }

  function track(e) {
    if (e.type !== 'pointermove' || e.pointerType === 'touch' ||
        e.target.closest?.('.light-test, .github, .collection .controls, .qr') ||
        main.classList.contains('gathering')) {
      pointer = null
      return
    }
    const x = e.clientX, y = e.clientY
    const dx = pointer ? x - pointer.x : 0, dy = pointer ? y - pointer.y : 0
    const length = Math.hypot(dx, dy)
    const speed = pointer ? length * 1000 / Math.max(8, Math.min(45, e.timeStamp - pointer.stamp)) : 0
    pointer = { x, y, stamp: e.timeStamp }

    if (reduced.matches || !length || !speed) return
    const radius = 53 + 25 * clamp(speed / 950)
    const amount = Math.min(1, length / 54) * (.25 + 1.18 * clamp(speed / 980))
    const x0 = Math.max(0, Math.floor((Math.min(x, x-dx) - radius)/cell))
    const x1 = Math.min(cols - 1, Math.ceil((Math.max(x, x-dx) + radius)/cell))
    const y0 = Math.max(0, Math.floor((Math.min(y, y-dy) - radius)/cell))
    const y1 = Math.min(rows - 1, Math.ceil((Math.max(y, y-dy) + radius)/cell))
    for (let j=y0; j<=y1; j++) {
      for (let i=x0; i<=x1; i++) {
        const u = i*cell - x, v = j*cell - y
        const t = clamp(-(u*dx + v*dy)/(length*length))
        const d = Math.hypot(u + t*dx, v + t*dy)
        if (d >= radius) continue
        const weight = smooth(1 - d/radius) * amount / length
        const k = i + j*cols
        horizontal[k] = Math.max(-1.6, Math.min(1.6, horizontal[k] + weight*dx))
        vertical[k] = Math.max(-1.6, Math.min(1.6, vertical[k] + weight*dy))
      }
    }
    lastStroke = time
    if (speed > 850 && length > 3) lastFast = time
  }

  // Spread a little momentum into neighbouring cells as the wake dies away.
  function diffuse(field, dt) {
    const decay = Math.exp(-5.6 * dt)
    const spread = 1 - Math.exp(-5 * dt)
    for (let i=0; i<field.length; i++) {
      const adjacent = (i < cols || i >= field.length-cols || i%cols === 0 || i%cols === cols-1)
        ? field[i] : (field[i-1] + field[i+1] + field[i-cols] + field[i+cols]) * .25
      scratch[i] = mix(field[i], adjacent, spread) * decay
    }
    const result = scratch
    scratch = field
    return result
  }

  function advance(dt) {
    if (main.classList.contains('gathering') || reduced.matches) {
      if (pointer || lastStroke !== -Infinity || light) reset()
      return
    }
    if (lastStroke !== -Infinity) {
      horizontal = diffuse(horizontal, dt)
      vertical = diffuse(vertical, dt)
      if (time - lastStroke > 1) {
        horizontal.fill(0)
        vertical.fill(0)
        lastStroke = -Infinity
      }
    }
    // A short-lived afterglow is rendered by the jade's own clipping mask.
    if (pointer) {
      const x = left + pointer.x / unit, y = topY + pointer.y / unit
      if (x > -60 && x < 789 && y > -60 && y < 150) {
        const follow = 1 - Math.exp(-23*dt)
        light = { x: mix(light?.x ?? x,x,follow), y: mix(light?.y ?? y,y,follow),
          power: mix(light?.power ?? 0,.72,follow), color: '#76e5e4', r: 57 }
        return
      }
    }
    if (light) {
      light.power *= Math.exp(-10*dt)
      if (light.power < .01) light = null
    }
  }

  const calm = { x: 0, y: 0 }
  function sample(x, y) {
    if (lastStroke === -Infinity || x<0 || y<0) return calm
    const u = x/cell, v = y/cell
    const i = Math.floor(u), j = Math.floor(v)
    if (i >= cols-1 || j >= rows-1) return calm
    const k = i+j*cols
    const read = field => mix(mix(field[k],field[k+1],u-i),
      mix(field[k+cols],field[k+cols+1],u-i),v-j)
    return { x: read(horizontal), y: read(vertical) }
  }

  function local(x, y) {
    return sample((x-left)*unit, (y-topY)*unit)
  }
  return { reset, track, advance, local,
    get fastStroke() { return time - lastFast < .16 },
    get light() { return light } }
}

// Exact underdamped spring step. A long frame cannot destabilise a blade.
function flex(node, goal, frequency, dt) {
  if (reduced.matches) {
    node.bend = node.velocity = 0
    return 0
  }
  const decay = frequency*.35
  const angle = frequency*dt
  const attenuation = Math.exp(-decay*dt)
  const x = node.bend - goal, v = node.velocity
  node.bend = goal + attenuation * (x*cos(angle) + (v + decay*x)*sin(angle)/frequency)
  node.velocity = attenuation * (v*cos(angle) - (frequency*x + decay*(v+decay*x)/frequency)*sin(angle))
  return node.bend
}
