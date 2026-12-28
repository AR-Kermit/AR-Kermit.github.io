const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const word = document.querySelector('h1')
const hint = document.querySelector('.explore-hint')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const { sin, cos, PI } = Math
const clamp = v => Math.max(0, Math.min(1, v))
const mix = (a, b, t) => a + (b - a) * t
function smooth(v) {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

// Build one persistent landscape in the wordmark's 729 × 94 coordinate system.
let seed = 7462
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

let left, right, topY, bottomY, unit
let time = 0, frame, last
let gustStart = 5, nextDrop = 9
const grassColors = ['#214738', '#356547', '#528752', '#76a75b', '#b5ce79']
const leafColors = ['#18433b', '#22604b', '#38805b', '#669d5b', '#a2c677']

// Height of the upper edges, including the curved shoulders of e, r and m.
const hyphen = word.querySelector('#hyphen')
const hyphenX = hyphen.x.baseVal.value
const hyphenEdge = [hyphenX, hyphenX + hyphen.width.baseVal.value, hyphen.y.baseVal.value]
const ledges = [
  [43, 58, 0], [113, 187, 0, 167, 20, 5, true], hyphenEdge,
  [295, 308, 0], [361, 379, 0], [388, 451, 23, 420, 31, 10],
  [471, 483, 24], [493, 518, 24, 505, -12, 3, true],
  [531, 543, 24], [549, 587, 23, 565, 21, 9], [589, 637, 23, 614, 24, 9],
  [658, 671, 0], [692, 704, 7], [705, 728, 24]
]
function ground(x, [, , y, center, width, rise, oneSided]) {
  if (!width) return y
  const u = (x - center) / width
  return y + rise * (oneSided ? Math.max(0, u) : u) ** 2
}

// The same front reaches the grass, flowers, branches and flying lights in turn.
function gust(x) {
  if (reduced.matches) return 0
  const t = (time - gustStart - x / 300) / 1.85
  return t > 0 && t < 1 ? sin(t * PI) ** 2 : 0
}

function wind(x, phase = 0) {
  if (reduced.matches) return .22
  const t = time - x * .005
  return .21 + .39 * sin(1.45 * t + phase) + .14 * sin(3.8 * t + phase) + .19 * sin(.63 * t) + gust(x)
}

// A tapered stroke follows a quadratic curve from the root to the tip.
function blade(x, y, dx, dy, bend, width, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x - width, y)
  ctx.quadraticCurveTo(x + bend - width * .55, y + dy * .56, x + dx, y + dy)
  ctx.quadraticCurveTo(x + bend + width * .55, y + dy * .56, x + width, y)
  ctx.fill()
}

function leaf(x, y, a, length, color) {
  const dx = cos(a) * length, dy = sin(a) * length
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x + dx * .46 - dy * .46, y + dy * .46 + dx * .46, x + dx, y + dy)
  ctx.quadraticCurveTo(x + dx * .65 + dy * .32, y + dy * .65 - dx * .32, x, y)
  ctx.fill()
}

const grass = []
for (const edge of ledges) {
  const [a, b] = edge
  const patch = .75 + random() * .45
  for (let i = 0; i < (b - a) * 1.65; i++) {
    const x = mix(a, b, random())
    grass.push({
      x, baseY: ground(x, edge) + 1.2, phase: random() * .65,
      height: (5 + 24 * random() ** 2) * patch * (edge === hyphenEdge ? .55 : 1),
      bend: 0, velocity: 0, load: 0, dew: 0,
      lean: random() - .5, shade: Math.floor(random() * 5), bud: random()
    })
  }
}

function updateGrass(dt) {
  for (const g of grass) {
    g.y = jade.surfaceY(g.x, g.baseY)
    const h = g.height * 1.13 * (unit < .65 ? 1.16 : 1)
    const air = breeze.local(g.x, g.y - h*.7)
    const sway = wind(g.x, g.phase)
    const direction = g.lean < 0 ? -1 : 1
    const pressure = air.x*.81 + air.y*direction*.48
    const goal = pressure * (.56 + h/78) + direction*(.51*g.load + g.dew)
    const bend = flex(g, goal, 16 + 7*g.phase + 52/h, dt)
    const tilt = Math.max(-1.42, Math.min(1.42, g.lean + sway*.36 + bend))
    g.px = g.x + h*sin(tilt)
    g.py = g.y - h*cos(tilt)
    g.arc = h*(g.lean*.21 + bend*.24)
  }
}

function drawGrass() {
  for (const g of grass) {
    blade(g.x, g.y, g.px-g.x, g.py-g.y, g.arc, 1.1, grassColors[g.shade])
    if (g.height > 16 && g.bud < .11) {
      const tilt = Math.atan2(g.px-g.x, g.y-g.py)
      leaf(g.px, g.py, -1 + tilt, 5.25, '#e1dbad')
      leaf(g.px, g.py, -2.2 + tilt, 4.38, '#ece4c6')
    }
  }
}

// Twig endpoints are also live perches for the fireflies.
const branches = [], leaves = []
const root = { x: 0, y: 0, w: 6.8, level: 0 }
function branch(parent, x, y, w, level) {
  const node = { parent, x, y, w, level, bend: 0, velocity: 0, arc: (random() - .5) * 8 }
  branches.push(node)
  return node
}

function fork(base, angle, length, level) {
  const x = base.x + sin(angle) * length
  const y = base.y + cos(angle) * length
  const tip = branch(base, x, y, length * .044, level)
  if (level < 4) {
    fork(tip, angle * .73 - .29 - random() * .48, length * (.55 + random() * .29), level + 1)
    fork(tip, angle * .73 + .26 + random() * .54, length * (.57 + random() * .25), level + 1)
  }
  const count = level === 4 ? 10 : 4
  for (let i = 0; i < count; i++) {
    const a = angle - PI / 2 + (random() - .5) * 4
    leaves.push({ tip, a, length: 9 + random() * 11, offset: random() * (level === 4 ? 11 : 3),
      shade: Math.floor(random() * 5), phase: random() * 6 })
  }
}

let trunk = root
for (const [x, y, w, angle, length] of [
  [-4, 42, 5, -.99, 48], [1, 62, 4.2, .98, 44], [8, 84, 3.6, -.97, 57],
  [7, 106, 3, 1.04, 52], [3, 124, 2.3, -1.16, 44], [9, 144, 1.8, .76, 36],
  [8, 161, 1.3, -.52, 30], [15, 177, .9, .31, 22]
]) {
  trunk = branch(trunk, x, y, w, 0)
  fork(trunk, angle, length, 1)
}

const bark = ['#847160', '#8c7864', '#96816c', '#9f8871', '#ae9375']
function drawBranches(dt) {
  const scale = .86
  root.px = 565
  root.py = jade.surfaceY(root.px, 24)
  root.size = root.w * scale
  const baseWind = wind(root.px)
  for (const b of branches) {
    const p = b.parent
    const dx = (b.x - p.x) * scale + baseWind * (b.y - p.y) * b.y * .00046
    const dy = -(b.y - p.y) * scale
    const air = breeze.local(p.px + dx, p.py + dy)
    b.pressure = Math.hypot(air.x, air.y)
    const torque = (dx*air.y - dy*air.x) / Math.max(1, Math.hypot(dx,dy))
    const angle = flex(b, torque * (.012 + .042*b.level), 8 + b.level*2.4, dt)
    b.px = p.px + dx*cos(angle) - dy*sin(angle)
    b.py = p.py + dx*sin(angle) + dy*cos(angle)
    b.size = Math.max(.36, b.w * scale)
    const w = b.level > p.level ? b.size * 1.28 : p.size
    const a = Math.atan2(b.py - p.py, b.px - p.px)
    const nx = -sin(a), ny = cos(a)
    const mx = (p.px + b.px) / 2 + nx * b.arc * scale
    const my = (p.py + b.py) / 2 + ny * b.arc * scale
    ctx.fillStyle = bark[b.level]
    ctx.beginPath()
    ctx.moveTo(p.px + nx * w, p.py + ny * w)
    ctx.quadraticCurveTo(mx + nx * b.size, my + ny * b.size, b.px + nx * b.size, b.py + ny * b.size)
    ctx.lineTo(b.px - nx * b.size, b.py - ny * b.size)
    ctx.quadraticCurveTo(mx - nx * w, my - ny * w, p.px - nx * w, p.py - ny * w)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(b.px, b.py, b.size, 0, 2 * PI)
    ctx.fill()
  }
}

const falling = new Map()
let nextShake = 0
function drawLeaves(dt) {
  for (const l of leaves) {
    const b = l.tip
    const a = l.a + wind(b.px, l.phase * .1) * .34 + .09 * sin(time * 3 + l.phase) + b.bend * 2
    const x = b.px + cos(a) * l.offset
    const y = b.py + sin(a) * l.offset
    l.px = x + cos(a)*l.length
    l.py = y + sin(a)*l.length
    if (falling.has(l)) continue
    const shaken = breeze.fastStroke && time >= nextShake && b.pressure > .65
    const loose = time >= nextDrop && b.y > 130
    if (!reduced.matches && b.level === 4 && falling.size < 4 &&
        (shaken || loose) && random() < .06) {
      falling.set(l, { x, y, a, vx: 12, vy: 8, start: time })
      nextShake = time + .16
      if (loose) nextDrop = time + 12 + random() * 20
      continue
    }
    const shade = Math.max(0, l.shade - Number(y > -54 && l.phase < 5))
    leaf(x, y, a, l.length, leafColors[shade])
  }

  for (const [l, f] of falling) {
    const t = time - f.start
    const air = breeze.local(f.x, f.y)
    // Drag limits the descent. A fresh upsweep can catch the same leaf again.
    const drag = 1 - Math.exp(-3.1*dt)
    f.vx = mix(f.vx, 13 + 38*cos(2.5*t) + 126*air.x + 30*gust(f.x), drag)
    f.vy = mix(f.vy, 33 + 15*sin(3*t) + 245*air.y, drag)
    f.x += f.vx*dt
    f.y += f.vy*dt
    f.a += dt*(2 + 3*air.x)
    if (f.y < topY+5) { f.y = topY+5; f.vy = Math.max(0, f.vy) }
    if (f.y >= 88) {
      lake.hit((f.x-left)*unit, lake.line+6, .62)
      falling.delete(l)
    } else if (f.x < left-24 || f.x > right+24) falling.delete(l)
    else leaf(f.x, f.y, f.a, l.length*(.74+.26*cos(t*5)), '#abc46d')
  }
}

const breeze = createBreeze()
const jade = createJade()
const flower = createFlower((hyphenEdge[0] + hyphenEdge[1]) / 2, hyphenEdge[2])
const island = createIsland()
const lake = createLake()
const dew = createDew(lake)
const localPreview = location.protocol === 'file:' ||
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const shower = createShower(lake, dew)
const collection = createCollection(localPreview)
const lightTest = localPreview ? createLightTest() : null
if (!localPreview) document.querySelector('.light-test').remove()

function createLightTest() {
  const panel = document.querySelector('.light-test')
  const range = panel.querySelector('input')
  const output = panel.querySelector('output')
  const play = panel.querySelector('.play')
  const max = Number(range.max)
  let cursor = 0
  let playing = false

  for (const n of [0, 40, 80, 120, max]) {
    const tick = document.createElement('span')
    tick.style.left = n / max * 100 + '%'
    tick.textContent = n
    panel.querySelector('.marks').append(tick)
  }
  function display(n) {
    collection.setTestCount(n)
    range.value = n
    output.value = '+' + n
    range.setAttribute('aria-valuetext', '额外 ' + n + ' 只测试萤火虫')
    range.style.setProperty('--progress', n / max * 100 + '%')
  }
  function playback(on) {
    playing = on
    play.setAttribute('aria-label', on ? '暂停增加测试萤火虫' : '自动增加测试萤火虫')
    play.querySelector('path').setAttribute('d', on ? 'M5 4H8V16H5ZM12 4H15V16H12Z' : 'M6 4L16 10 6 16Z')
  }
  function select(n) {
    playback(false)
    cursor = n
    display(n)
    if (reduced.matches) paint()
  }
  play.addEventListener('click', () => {
    if (!playing && cursor >= max) select(0)
    playback(!playing)
    if (reduced.matches) start()
  })
  range.addEventListener('input', () => select(range.valueAsNumber))
  panel.querySelector('.restore').addEventListener('click', () => select(0))
  display(0)
  panel.hidden = false

  function advance(dt) {
    if (!playing) return
    cursor = Math.min(max, cursor + dt * max / 22)
    if (range.valueAsNumber !== Math.floor(cursor)) {
      display(Math.floor(cursor))
      if (reduced.matches) paint()
    }
    if (cursor === max) playback(false)
  }
  return { advance, get playing() { return playing } }
}

// The initial landing moves the whole island. Taps act on individual glyphs.
const shore = { bend: -.055, velocity: 0 }
function paint(dt = 0) {
  ctx.clearRect(left, topY, right - left, bottomY - topY)
  breeze.advance(dt)
  island.landscape(dt)
  jade.advance()
  shower.advance(dt)
  shower.draw(0, collection.sprites)
  const stretch = flex(shore, 0, 17, dt)
  ctx.save()
  ctx.translate(0, 86)
  ctx.scale(1, 1 + stretch)
  ctx.translate(0, -86)
  drawBranches(dt)
  drawLeaves(dt)
  updateGrass(dt)
  const lights = collection.updateLights()
  if (breeze.light) lights.push(breeze.light)
  jade.draw(lights)
  drawGrass()
  flower.draw(island.support)
  island.landmarks()
  shower.runoff.draw(lights)
  dew.update(dt, lights)
  ctx.restore()
  shower.draw(1, collection.sprites)
  const fireflies = collection.paint()
  lake.reflect(dt, fireflies)
  shower.draw(2, fireflies)
}

function resize() {
  const box = word.getBoundingClientRect()
  const ratio = Math.min(devicePixelRatio, 2)
  unit = box.width / 729
  left = -box.left / unit
  topY = -box.top / unit
  right = left + canvas.clientWidth / unit
  bottomY = topY + canvas.clientHeight / unit
  canvas.width = Math.round(canvas.clientWidth * ratio)
  canvas.height = Math.round(canvas.clientHeight * ratio)
  ctx.setTransform(unit * ratio, 0, 0, unit * ratio, box.left * ratio, box.top * ratio)
  breeze.reset()
  lake.resize()
  shower.reset()
  dew.reset()
  flower.resize()
  island.resize()
  collection.resize()
  paint()
}

function tick(now) {
  const dt = Math.max(0, Math.min(.08, (now - last) / 1000))
  if (reduced.matches) {
    // A queued frame can observe the new preference before the change event.
    // Reset rain, droplets and waves before drawing the final still frame.
    if (!lightTest?.playing) {
      start()
      return
    }
    last = now
    lightTest.advance(dt)
    if (lightTest.playing) frame = requestAnimationFrame(tick)
    return
  }
  frame = requestAnimationFrame(tick)
  if (!collection.beforeFrame(now) && dt < .03) return
  last = now
  lightTest?.advance(dt)
  time += dt
  if (time > gustStart + 5) gustStart = time + 9 + random() * 17
  paint(dt)
}

function start() {
  cancelAnimationFrame(frame)
  shower.reset()
  last = performance.now()
  if (reduced.matches) {
    falling.clear()
    dew.reset()
    paint()
  }
  if (!reduced.matches || lightTest?.playing) frame = requestAnimationFrame(tick)
}

// Retire each discovery hint independently for the rest of this visit.
const tips = new Map([
  ['propsExplored', '轻点发光的物件，召集萤火虫'],
  ['lightsExplored', '捕捉萤火虫，发现我的作品']
])
if (!reduced.matches) tips.set('rainExplored', '长按并拖动，洒下细雨')
let currentTip
function nextTip() {
  if (!tips.size) return hint.remove()
  const keys = [...tips.keys()]
  currentTip = keys[(keys.indexOf(currentTip) + 1) % keys.length]
  hint.textContent = tips.get(currentTip)
}
function discovered(key) {
  if (!tips.delete(key)) return
  try { sessionStorage.setItem(key, '1') } catch {}
  if (key === currentTip) nextTip()
}
let guided = false
try {
  guided = !!sessionStorage.getItem('toolboxGuided')
  for (const key of tips.keys()) if (sessionStorage.getItem(key)) tips.delete(key)
} catch {}
if (!guided && works.tools.length && tips.has('propsExplored')) island.guide()
nextTip()
hint.addEventListener('animationiteration', e => {
  if (e.animationName === 'hint') nextTip()
})

canvas.addEventListener('click', e => {
  if (collection.close() || reduced.matches) return
  if (jade.tap(e.clientX * canvas.width / canvas.clientWidth,
    e.clientY * canvas.height / canvas.clientHeight)) {
    lake.hit(e.clientX, lake.line + 5, 1.4)
  } else lake.hit(e.clientX, e.clientY, 2.3)
})
window.addEventListener('resize', resize)
reduced.addEventListener('change', start)
resize()
// Keep the original SVG as the no-script and high-contrast fallback.
word.querySelector('svg').style.visibility = 'hidden'
start()
