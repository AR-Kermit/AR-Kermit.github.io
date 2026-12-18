const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const word = document.querySelector('h1')
const button = document.querySelector('.season')
const hint = button.querySelector('.season-hint')
const project = document.querySelector('.project')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const names = ['春天', '夏天', '秋天', '冬天']
const seasons = ['spring', 'summer', 'autumn', 'winter']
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
let season = 0, weights = [1, 0, 0, 0], from = weights
let time = 0, elapsed = 0, snow = 0, frame, last
let growth = 0, initialGrowth = 0, gold, winter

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

function wind(x, phase = 0) {
  if (reduced.matches) return .22
  const t = time - x * .005
  return .26 + .51 * sin(1.65 * t + phase) + .21 * sin(3.8 * t + phase) + .21 * sin(.63 * t)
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
      x, y: ground(x, edge) + 1.2, phase: random() * .65,
      height: (5 + 24 * random() ** 2) * patch * (edge === hyphenEdge ? .55 : 1),
      lean: random() - .5, shade: Math.floor(random() * 5), bud: random()
    })
  }
}

function drawGrass(palette) {
  const cover = smooth((1 - winter) * 1.5) * (1 - snow)
  if (!cover) return
  for (const g of grass) {
    const h = g.height * (.76 + .62 * growth) * cover * (unit < .65 ? 1.16 : 1)
    const sway = wind(g.x, g.phase)
    const dx = h * (g.lean + sway * .38)
    const dy = -h * (1 - .23 * Math.abs(dx / h))
    blade(g.x, g.y, dx, dy, g.lean * h * .21, 1.16 * cover, palette[g.shade])
    if (g.height > 16 && g.bud < .11) {
      const x = g.x + dx, y = g.y + dy
      const size = cover * (1 - gold * .8) * 1.35
      leaf(x, y, -1 + sway * .4, 4.2 * size, '#e1dbad')
      leaf(x, y, -2.2 + sway * .4, 3.5 * size, '#ece4c6')
    }
  }
}

// The spring sapling already contains the first forks of the mature crown.
const branches = [], leaves = []
const root = { x: 0, y: 0, w: 6.8, level: 0 }
function branch(parent, x, y, w, level) {
  const node = { parent, x, y, w, level, arc: (random() - .5) * 8 }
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
      shade: Math.floor(random() * 5), phase: random() * 6, drop: random() })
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
function drawBranches() {
  const scale = .51 + .49 * growth
  const thickness = .44 + .56 * growth
  root.px = 565
  root.py = 24
  root.size = root.w * thickness
  const breeze = wind(root.px)
  for (const b of branches) {
    const p = b.parent
    const progress = b.level < 2 ? 1 : smooth(growth * 2 - (b.level - 2) * .5)
    b.px = p.px + ((b.x - p.x) * scale + breeze * (b.y - p.y) * b.y * .00046) * progress
    b.py = p.py - (b.y - p.y) * scale * progress
    b.size = Math.max(.36, b.w * thickness) * progress
    if (!progress) continue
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
    if (snow > .03 && Math.abs(ny) > .48 && b.level < 4) {
      ctx.strokeStyle = '#dce3e6'
      ctx.lineWidth = snow * (b.size + 1) * Math.abs(ny)
      ctx.beginPath()
      ctx.moveTo(p.px, p.py - w * Math.abs(ny))
      ctx.quadraticCurveTo(mx, my - b.size, b.px, b.py - b.size * Math.abs(ny))
      ctx.stroke()
    }
  }
}

// Only a handful detach at a time. Their paths are independent of the
// shrinking canopy when autumn turns to winter.
const falling = []
let nextDrop = 0
function drawLeaves(palette) {
  const density = (1 - .39 * gold - winter) * (1 - snow)
  const candidates = []
  for (const l of leaves) {
    const b = l.tip
    const opened = b.level === 1 ? 1 : smooth(growth * 2 - (b.level - 2) * .5)
    const visibility = smooth((density - l.drop * .8) * 5)
    if (!opened || !visibility) continue
    const sway = wind(b.px, l.phase * .1)
    const a = l.a + sway * .34 + .09 * sin(time * 3 + l.phase)
    const x = b.px + cos(a) * l.offset * growth
    const y = b.py + sin(a) * l.offset * growth
    const size = opened * visibility * l.length * (.84 + growth * .16)
    if (gold > .46 && time >= nextDrop && size > 10 && !reduced.matches) {
      candidates.push({ x, y, a, size, start: time, color: palette[l.shade], phase: l.phase })
    }
    leaf(x, y, a, size, palette[l.shade])
  }
  if (candidates.length) {
    falling.push(candidates[Math.floor(random() * candidates.length)])
    nextDrop = time + .48 + random() * .78
  }
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i]
    const t = time - f.start
    const x = f.x + 20 * t + 16 * (sin(t * 2.8 + f.phase) - sin(f.phase))
    const y = f.y + t * (40 + f.phase * 3) + 8 * (1 - cos(t * 3))
    const size = f.size * (1 - smooth((y - 15) / 54)) * (1 - smooth(winter))
    if (size < .1 || reduced.matches) falling.splice(i, 1)
    else leaf(x, y, f.a + t * 2, size * (.74 + .26 * cos(t * 5)), f.color)
  }
}

const flakes = Array.from({ length: 420 }, () => ({
  x: random(), y: random(), speed: 25 + random() * 35, r: .45 + random() * 1.35,
  phase: random() * 6, opacity: .24 + random() * .62
}))

function depth(x) {
  return snow * (13 + 3 * sin(x * .11) + 1.6 * sin(x * .23 + .2) + .6 * sin(x * .72))
}

function drawSnow() {
  if (!winter && !snow) return
  ctx.fillStyle = '#ebf1f4'
  const span = right - left, height = bottomY - topY
  const amount = Math.min(flakes.length, Math.ceil(span * height * unit ** 2 / 4100) + 48)
  for (let i = 0; i < amount; i++) {
    const f = flakes[i]
    const y = topY + (f.y * height + time * f.speed / unit) % height
    const x = left + (f.x * span + time * 9 / unit) % span + 12 * sin(time * 1.2 + f.phase)
    const edge = ledges.find(([a, b]) => x >= a && x <= b)
    if (edge && y >= ground(x, edge) - depth(x)) continue
    ctx.globalAlpha = f.opacity * smooth(winter) * (1 - smooth((y - 20) / 85))
    ctx.beginPath()
    ctx.arc(x, y, f.r / unit, 0, 2 * PI)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  if (snow <= 0) return
  ctx.fillStyle = '#e3e9ec'
  for (const edge of ledges) {
    const [a, b] = edge
    ctx.beginPath()
    ctx.moveTo(a - 1, ground(a, edge) + .6)
    for (let x = a; x <= b; x++) {
      const taper = Math.min(1, (x - a + 1) / 6, (b - x + 1) / 6)
      ctx.lineTo(x, ground(x, edge) - depth(x) * Math.sqrt(taper))
    }
    ctx.lineTo(b + 1, ground(b, edge) + .6)
    for (let x = b; x >= a; x--) ctx.lineTo(x, ground(x, edge) + 1 + sin(x * .4) * snow)
    ctx.fill()
  }
}

const colors = [
  ['#526d40', '#789558', '#91ac63', '#adc778', '#cbda8e'],
  ['#264e39', '#336346', '#487d4d', '#659455', '#8dae63'],
  ['#895223', '#ae6928', '#c58a30', '#d9a444', '#efc66a']
].map(row => row.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))))

// Follow the outer twig even as the younger tree folds its branches in.
const perch = branches.filter(b => b.y > 120).reduce((a, b) => a.x < b.x ? a : b)
const flower = createFlower((hyphenEdge[0] + hyphenEdge[1]) / 2, hyphenEdge[2])
let flight = 0, landing = 0, fireflyX = 382, fireflyY = -79

function fly() {
  const t = flight % 24
  landing = smooth((t - 6) / 6) * (1 - smooth((t - 15) / 6))
  const phase = t * PI / 12
  const x = 382 - 68 * sin(phase) + 7 * sin(phase * 5)
  const y = -79 + 32 * sin(phase * 2) + 7 * sin(phase * 7)
  fireflyX = mix(x, perch.px - 5 / unit, landing)
  fireflyY = mix(y, perch.py - 5 / unit, landing)
  if (flower.visit) {
    fireflyX = mix(fireflyX, flower.x + 20 / unit, flower.visit)
    fireflyY = mix(fireflyY, flower.y - 54 / unit, flower.visit) - 36 * sin(PI * flower.visit)
  }
}

function drawFirefly() {
  if (!project.classList.contains('open')) fly()
  const x = Math.max(136, (fireflyX - left) * unit)
  const y = (fireflyY - topY) * unit
  project.style.setProperty('--flight', `translate(${x}px, ${y}px)`)

  // Keep the light and its touch target legible on small screens.
  ctx.save()
  ctx.translate(left + x / unit, topY + y / unit)
  ctx.scale(1 / unit, 1 / unit)
  const pulse = .5 + .5 * sin(time * 2.6 + sin(time * 1.3))
  const [spring, summer, autumn, frost] = weights
  const red = 220 * spring + 184 * summer + 255 * autumn + 174 * frost
  const green = 249 - 68 * autumn - 22 * frost
  const blue = 100 + 38 * summer - 28 * autumn + 155 * frost
  const tint = alpha => `rgba(${red}, ${green}, ${blue}, ${alpha})`
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 24 + pulse * 10)
  halo.addColorStop(0, tint(1))
  halo.addColorStop(.22, tint(.36))
  halo.addColorStop(.58, tint(.09))
  halo.addColorStop(1, tint(0))
  ctx.globalAlpha = .48 + .38 * pulse
  ctx.fillStyle = halo
  ctx.fillRect(-35, -35, 70, 70)

  ctx.globalAlpha = spring + summer
  const flutter = .35 * sin(time * 28) * (1 - landing)
  leaf(1, -1, -2.4 + flutter, 8, '#edf6cfaa')
  leaf(1, -1, -1.4 - flutter, 7, '#f6ffe2aa')
  ctx.globalAlpha = frost
  ctx.strokeStyle = '#daf5ff'
  ctx.lineWidth = 1.15
  ctx.rotate(.2 * time)
  for (let i = 0; i < 6; i++) {
    ctx.rotate(PI / 3)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, 8)
    ctx.moveTo(-2, 6)
    ctx.lineTo(0, 4)
    ctx.lineTo(2, 6)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = '#ffffed'
  ctx.shadowColor = tint(1)
  ctx.shadowBlur = 6
  ctx.beginPath()
  ctx.arc(0, 0, 2.6 + .7 * pulse - frost, 0, 2 * PI)
  ctx.fill()
  ctx.restore()
}

const rippleColors = ['#c6e697', '#87cfac', '#f1bd71', '#c5e5ff']
const ripples = []

function drawRipples() {
  if (!ripples.length) return
  ctx.save()
  ctx.lineWidth = 1 / unit
  for (let i = ripples.length - 1; i >= 0; i--) {
    const { x, y, start, color } = ripples[i]
    const t = (time - start) / 1.25
    if (t >= 1) {
      ripples.splice(i, 1)
      continue
    }
    ctx.strokeStyle = color
    ctx.globalAlpha = .55 * (1 - t) ** 2
    const radius = 5 + 78 * (1 - (1 - t) ** 2)
    ctx.beginPath()
    ctx.arc(left + x / unit, topY + y / unit, radius / unit, 0, 2 * PI)
    ctx.stroke()
  }
  ctx.restore()
}

function paint() {
  ctx.clearRect(left, topY, right - left, bottomY - topY)
  const [spring, summer, autumn, frost] = weights
  winter = frost
  gold = autumn
  const palette = colors[0].map((rgb, i) => {
    const warm = autumn + frost * (1 - smooth(spring * 3))
    const values = rgb.map((v, j) => Math.round(v * (1 - summer - warm) + colors[1][i][j] * summer + colors[2][i][j] * warm))
    return 'rgb(' + values.join(',') + ')'
  })
  drawBranches()
  drawLeaves(palette)
  drawGrass(palette)
  flower.draw()
  drawSnow()
  drawRipples()
  drawFirefly()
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
  flower.resize()
  paint()
}

function tick(now) {
  frame = requestAnimationFrame(tick)
  const dt = Math.min(.08, (now - last) / 1000)
  if (dt < .03) return
  last = now
  time += dt
  if (!project.classList.contains('open')) flight += dt
  elapsed += dt
  const progress = smooth(elapsed / (season === 3 ? 3.8 : 2.8))
  weights = from.map((v, i) => mix(v, Number(i === season), progress))
  // Retract bare branches during the thaw, before the first buds open.
  growth = season === 0 ? initialGrowth * (1 - smooth(elapsed / 1.8)) : mix(initialGrowth, 1, progress)
  if (season === 3) {
    snow = Math.min(1, snow + weights[3] * dt * (.028 + .1 * (1 - snow) ** 5))
  } else {
    snow = Math.max(0, snow - dt * .62)
  }
  paint()
}

function start() {
  cancelAnimationFrame(frame)
  if (reduced.matches) {
    ripples.length = 0
    weights = names.map((_, i) => Number(i === season))
    growth = Number(season !== 0)
    snow = season === 3 ? .85 : 0
    elapsed = 4
    paint()
  } else {
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
}

const reveal = () => project.classList.add('open')
const hide = () => project.classList.remove('open')
// Flying past an idle cursor should not reveal the label.
project.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') reveal()
})
project.addEventListener('pointerleave', e => {
  if (e.pointerType === 'mouse' && !project.matches(':focus-visible')) hide()
})
project.addEventListener('focus', () => {
  if (project.matches(':focus-visible')) reveal()
})
project.addEventListener('blur', hide)
project.addEventListener('click', e => {
  if (e.detail && !project.classList.contains('open')) {
    e.preventDefault()
    reveal()
  }
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') hide()
})

function updateSeasonButton() {
  const next = (season + 1) % names.length
  button.parentElement.dataset.season = seasons[season]
  button.dataset.next = seasons[next]
  button.setAttribute('aria-label', '切换到' + names[next])
}

// Storage can be unavailable, including when previewing the page locally.
try {
  if (sessionStorage.getItem('seasonsExplored')) hint.remove()
} catch {}

button.addEventListener('click', e => {
  hide()
  season = (season + 1) % names.length
  if (hint.isConnected) {
    if (reduced.matches) hint.remove()
    else {
      const opacity = getComputedStyle(hint).opacity
      hint.animate([{ opacity }, { opacity: 0 }], 450).onfinish = () => hint.remove()
    }
    try { sessionStorage.setItem('seasonsExplored', '1') } catch {}
  }
  if (!reduced.matches) {
    const x = e.detail ? e.clientX : canvas.clientWidth / 2
    const y = e.detail ? e.clientY : canvas.clientHeight * .88
    ripples.push({ x, y, start: time, color: rippleColors[season] })
  }
  updateSeasonButton()
  from = weights
  initialGrowth = growth
  elapsed = 0
  start()
})
window.addEventListener('resize', resize)
reduced.addEventListener('change', start)
resize()
start()
project.classList.add('firefly')
updateSeasonButton()
button.hidden = false
