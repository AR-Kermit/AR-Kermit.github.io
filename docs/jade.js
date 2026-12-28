// The SVG is shared by the no-script wordmark and the canvas material.
// Cache each glyph with its own halo so moving one never clips its neighbours.
function jadeTexture(face, bounds) {
  const scale = 3, pad = 24
  const x = Math.floor(bounds.x) - pad
  const w = Math.ceil(bounds.x + bounds.width) + pad - x, h = 94 + pad * 2
  const texture = document.createElement('canvas')
  texture.width = w * scale
  texture.height = h * scale
  const c = texture.getContext('2d')
  c.scale(scale, scale)
  c.translate(-x, pad)

  // Faint light leaking through the edges, with a soft contact shadow below.
  function halo(color, blur, y) {
    c.save()
    c.shadowColor = color
    c.shadowBlur = blur * scale
    c.shadowOffsetY = y * scale
    c.fillStyle = '#d9ece4'
    c.fill(face, 'evenodd')
    c.restore()
  }
  halo('#000c13aa', 9, 8)
  halo('#baffeb29', 13, 0)
  halo('#d7fff221', 4, -1)

  // A shallow translucent edge transitions from sea glass to warm ivory.
  for (let i = 12; i > 0; i--) {
    const t = i / 12
    c.save()
    c.translate(1.1 * t, 3.6 * t)
    c.fillStyle = 'rgb(' + [177 - 71*t, 210 - 68*t, 205 - 65*t].join(',') + ')'
    c.fill(face, 'evenodd')
    c.restore()
  }

  const ivory = c.createLinearGradient(0,0,0,85)
  ivory.addColorStop(0, '#fffdf1')
  ivory.addColorStop(.3, '#f5f6e9')
  ivory.addColorStop(.74, '#dceae2')
  ivory.addColorStop(1, '#c6ded9')
  c.fillStyle = ivory
  c.fill(face, 'evenodd')

  // Cast the inverse silhouette inwards, including around the letter holes.
  const outside = new Path2D(face)
  outside.rect(x, -pad, w, h)
  c.save()
  c.clip(face, 'evenodd')
  function inset(x,y,blur,color) {
    c.shadowOffsetX = x * scale
    c.shadowOffsetY = y * scale
    c.shadowBlur = blur * scale
    c.shadowColor = color
    c.fillStyle = '#fff'
    c.fill(outside, 'evenodd')
  }
  inset(-1,-1.5,3.6,'#4076717a')
  inset(.8,1.5,2.1,'#ffffffed')
  inset(.3,.55,.5,'#fffffff0')
  c.restore()
  return { texture, x, y: -pad, w, h }
}

function createJade() {
  const letters = Array.from(word.querySelector('#letters').children, el => {
    const bounds = el.getBBox()
    const path = new Path2D()
    if (el.localName === 'rect') {
      path.roundRect(bounds.x, bounds.y, bounds.width, bounds.height, el.rx.baseVal.value)
    } else path.addPath(new Path2D(el.getAttribute('d')))
    return { path, shape: path, bounds, ...jadeTexture(path, bounds), scale: 1, offset: 0 }
  })
  const resting = new Path2D()
  for (const letter of letters) resting.addPath(letter.path)
  let face = resting
  const waves = []
  const delay = .085, duration = .84

  function tap(x, y) {
    const source = letters.findIndex(letter => ctx.isPointInPath(letter.shape, x, y, 'evenodd'))
    if (source < 0 || reduced.matches) return false
    waves.push({ source, start: time })
    return true
  }

  function advance() {
    if (reduced.matches) waves.length = 0
    while (waves.length && time - waves[0].start >= duration + (letters.length - 1) * delay) waves.shift()
    if (!waves.length && face === resting) return
    face = waves.length ? new Path2D() : resting
    for (const [index, letter] of letters.entries()) {
      // Evaluate travelling impulses on the scene clock. Rapid taps overlap
      // without restarting waves that are already on their way.
      let displacement = 0
      for (const wave of waves) {
        const distance = Math.abs(index - wave.source)
        const age = time - wave.start - distance * delay
        if (age < 0 || age >= duration) continue
        const strength = distance ? 12 * .82 ** (distance - 1) : 25
        displacement += strength * Math.sin(21 * age) * Math.exp(-5.6 * age) *
          smooth((duration - age) / .18)
      }
      // Compress against the waterline, then lift the foot slightly on rebound.
      const height = 86 - letter.bounds.y
      const drop = Math.max(-14, Math.min(19, height * .26, displacement))
      const lift = Math.min(0, drop * .55)
      letter.scale = 1 - (drop - lift) / height
      letter.offset = 86 * (1 - letter.scale) + lift
      letter.shape = letter.path
      if (drop) {
        letter.shape = new Path2D()
        letter.shape.addPath(letter.path, new DOMMatrix([1, 0, 0, letter.scale, 0, letter.offset]))
      }
      if (waves.length) face.addPath(letter.shape)
    }
  }

  // The objects on the ledges ride the stroke but retain their own proportions.
  function surfaceY(x, y) {
    if (face === resting) return y
    const letter = letters.find(l => x <= l.bounds.x + l.bounds.width)
    return letter ? y * letter.scale + letter.offset : y
  }

  function draw(lights) {
    for (const letter of letters) {
      const { texture, x, y, w, h, scale, offset } = letter
      ctx.drawImage(texture, x, y * scale + offset, w, h * scale)
    }
    ctx.save()
    ctx.clip(face, 'evenodd')
    for (const {x, y, r, color, power} of lights) {
      if (x < -r || x > 729 + r || y < -14 - r || y > 86 + r) continue
      // A pearly core surrounded by a wider pool of scattered colour.
      const light = ctx.createRadialGradient(x,y,0,x,y,r)
      light.addColorStop(0, '#fffef5ea')
      light.addColorStop(.16, color + 'd6')
      light.addColorStop(.42, color + '96')
      light.addColorStop(.72, color + '37')
      light.addColorStop(1, color + '00')
      ctx.globalAlpha = clamp(power)
      ctx.fillStyle = light
      ctx.fillRect(x-r, y-r, r*2, r*2)
    }
    ctx.restore()
  }
  return { draw, advance, tap, surfaceY, get face() { return face } }
}
