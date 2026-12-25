// The SVG is shared by the no-script wordmark and the canvas material.
// Cache the satin finish at high resolution; only the illumination changes.
function createJade() {
  const face = new Path2D()
  for (const el of word.querySelector('#letters').children) {
    if (el.localName === 'rect') {
      face.roundRect(el.x.baseVal.value, el.y.baseVal.value,
        el.width.baseVal.value, el.height.baseVal.value, el.rx.baseVal.value)
    } else {
      face.addPath(new Path2D(el.getAttribute('d')))
    }
  }

  const scale = 3, pad = 24
  const w = 729 + pad * 2, h = 94 + pad * 2
  const texture = document.createElement('canvas')
  texture.width = w * scale
  texture.height = h * scale
  const c = texture.getContext('2d')
  c.scale(scale, scale)
  c.translate(pad, pad)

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
  outside.rect(-pad, -pad, w, h)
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

  function draw(lights) {
    ctx.drawImage(texture, -pad, -pad, w, h)
    ctx.save()
    ctx.clip(face, 'evenodd')
    for (const {x, y, r, color, power} of lights) {
      if (x < -r || x > 729 + r || y < -r || y > 85 + r) continue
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
  return { draw, face }
}
