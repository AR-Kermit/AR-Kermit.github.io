// A damped height field in lake coordinates. Rows are foreshortened on
// screen, so a circular disturbance appears as an ellipse in perspective.
function createLake() {
  const source = document.createElement('canvas')
  const surface = document.createElement('canvas')
  const mirror = source.getContext('2d', { alpha: false, willReadFrequently: true })
  const water = surface.getContext('2d', { alpha: false })
  let lastReflection, width, height, line, w, h, cols, rows, field, old, image
  let scaleX, scaleY, depth, stepTime, activeUntil, pointer
  const rebounds = []
  const main = document.querySelector('main')
  const interval = 1 / 80
  // Independent slow currents across the lake, with no shared horizontal crests.
  const currents = Array.from({ length: 76 }, () => ({
    phase: random() * 2 * PI, speed: .42 + random() * .54, depth: .035 + random() * .063
  }))
  let drift, ripple, driftX, blendX, waterScale

  function resize() {
    width = canvas.clientWidth
    line = Math.ceil((88 - topY) * unit)
    height = Math.max(1, canvas.clientHeight - line)
    w = surface.width = source.width = Math.min(1152, canvas.width)
    h = surface.height = Math.min(192, height)
    depth = source.height = Math.min(384, line)
    image = water.createImageData(w, h)
    image.data.fill(255)
    // Keep a small island's shorter reflection in motion too.
    waterScale = Math.max(.65, Math.min(unit, 1.1))
    const spacing = 54 * waterScale
    drift = new Float32Array(Math.ceil(width / spacing) + 1)
    ripple = new Float32Array(drift.length)
    driftX = new Uint16Array(w)
    blendX = new Float32Array(w)
    for (let x = 0; x < w; x++) {
      const u = x * width / (spacing * w)
      driftX[x] = Math.floor(u)
      blendX[x] = smooth(u - driftX[x])
    }
    cols = Math.min(540, Math.ceil(width / 3)) + 4
    rows = Math.min(274, Math.ceil(height / 1.18)) + 4
    scaleX = (cols-4) / width
    scaleY = (rows-4) / height
    field = new Float32Array(cols * rows)
    old = new Float32Array(cols * rows)
    lastReflection = -Infinity
    stepTime = activeUntil = 0
    rebounds.length = 0
    pointer = null
  }

  function hit(x, y, force, depth) {
    if (reduced.matches || x < 0 || x > width || y < line || y >= line + height) return
    if (force >= 1) rebounds.push({x,y,depth,force:-force*.42,at:time+.13})
    const u = 2 + x*scaleX, v = 2 + (y-line)*scaleY
    const radius = depth == null ? (Math.abs(force) > 1.5 ? 5 : 3.5) : 2 + 3.2*depth
    const aspect = depth == null ? 1 : .58 + .58*depth
    for (let j = Math.ceil(v-radius*aspect); j <= v+radius*aspect; j++) {
      if (j < 1 || j >= rows-1) continue
      for (let i = Math.ceil(u-radius); i <= u+radius; i++) {
        if (i < 1 || i >= cols-1) continue
        const r = Math.hypot(i-u,(j-v)/aspect) / radius
        if (r < 1) field[j*cols+i] -= force * (.5 + .5*cos(PI*r))
      }
    }
    activeUntil = time + 3.6
  }

  canvas.addEventListener('pointermove', e => {
    const x = e.clientX, y = e.clientY
    if (reduced.matches || y < line || main.classList.contains('raining') || main.classList.contains('gathering')) {
      pointer = null
      return
    }
    if (pointer && e.timeStamp - pointer.stamp < 140) {
      const dx = x-pointer.x, dy = y-pointer.y
      const travel = Math.hypot(dx,dy)
      if (travel < 3) return
      const speed = travel / Math.max(8, e.timeStamp-pointer.stamp)
      const n = Math.min(36, Math.ceil(travel/9))
      for (let i=1; i<=n; i++) {
        hit(pointer.x + dx*i/n, pointer.y + dy*i/n, .12 + .36*clamp(speed))
      }
    }
    pointer = { x, y, stamp:e.timeStamp }
  })
  canvas.addEventListener('pointerleave', () => { pointer = null })

  function propagate(dt) {
    if (reduced.matches) rebounds.length = 0
    while (rebounds.length && time >= rebounds[0].at) {
      const drop = rebounds.shift()
      hit(drop.x,drop.y,drop.force,drop.depth)
    }
    if (reduced.matches || time >= activeUntil) {
      if (activeUntil) {
        field.fill(0)
        old.fill(0)
        activeUntil = stepTime = 0
      }
      return
    }
    stepTime += dt
    while (stepTime >= interval) {
      stepTime -= interval
      for (let j=1;j<rows-1;j++) {
        for (let x=1;x<cols-1;x++) {
          const k = j*cols+x
          const z = field[k]
          const laplace = field[k-1]+field[k+1]+field[k-cols]+field[k+cols]-4*z
          const damping = x < 5 || x > cols-6 || j > rows-6 ? .79 : .975
          old[k] = z + damping*(z-old[k]) + .4*laplace
        }
      }
      const swap = old
      old = field
      field = swap
    }
  }

  // Capture only the painted world, before the water itself or any DOM labels.
  // Keep readback off the main canvas and cap the sample size on HiDPI displays.
  function render(lights) {
    mirror.fillStyle = '#020607'
    mirror.fillRect(0,0,w,depth)
    mirror.drawImage(canvas, 0,0,canvas.width,line*canvas.height/canvas.clientHeight,0,0,w,depth)
    // Broaden the glints before displacement so tiny fireflies stay visible
    // when several sky pixels are compressed into one row of water.
    for (const {x,y,color,size,opacity} of lights) {
      if (opacity < .12 || y < line*.22) continue
      mirror.save()
      mirror.translate(x*w/width,y*depth/line)
      mirror.scale(w/width,2.6*depth/line)
      const r = 18*size
      const glow = mirror.createRadialGradient(0,0,0,0,0,r)
      glow.addColorStop(0,color)
      glow.addColorStop(1,color+'00')
      mirror.globalCompositeOperation = 'lighter'
      mirror.globalAlpha = opacity*.78
      mirror.fillStyle = glow
      mirror.fillRect(-r,-r,r*2,r*2)
      mirror.restore()
    }
    const src = mirror.getImageData(0,0,w,depth).data
    const out = image.data
    const t = reduced.matches ? 0 : time
    const waves = activeUntil > 0
    const xScale = (cols-4)/w, yScale = (rows-4)/h
    // Small patches of wind pass across the slower currents. Each patch
    // fades in and out independently, so crests don't span the whole lake.
    const wind = currents.map(c => .68 + .32 * sin(c.phase + t * c.speed * .65))
    for (let y=0; y<h; y++) {
      const v = y/h
      const py = y*height/h
      const fade = (1-v)**2
      const strength = .45*fade + .05*(1-v)
      const sampleY = depth*(1-v**3) - py*1.11*(1-v*v)*depth/line
      const distance = py / waterScale
      const amount = smooth(distance / 27) * (1.65 + v * 2) * waterScale
      for (let i = 0; i < drift.length; i++) {
        const k = i % currents.length
        const { phase, depth, speed } = currents[k]
        const swell = sin(phase + distance * depth - t * speed * 1.35)
        drift[i] = swell
        ripple[i] = wind[k] * sin(phase * 2.3 + distance * (.13 + depth * 1.7) +
          t * (1 + speed * 1.6) + .8 * swell)
      }
      const j = 2 + Math.floor(y*yScale)
      const fy = y*yScale-(j-2)
      const row = j*cols
      for (let x=0;x<w;x++) {
        const k = (y*w+x)*4
        let gx=0, gy=0
        if (waves) {
          const f = x*xScale
          const p = row + 2 + Math.floor(f)
          const fx = f - Math.floor(f)
          gx = mix(field[p+1]-field[p], field[p+cols+1]-field[p+cols],fy)
          gy = mix(field[p+cols]-field[p], field[p+cols+1]-field[p+1],fx)
        }
        const i = driftX[x]
        const sway = mix(drift[i], drift[i+1], blendX[x])
        const flutter = mix(ripple[i], ripple[i+1], blendX[x])
        const sx = Math.min(w-1,Math.max(0,x + (amount*(sway + .52*flutter) + 16*gx)*w/width))
        const sy = Math.min(depth-1,Math.max(0,sampleY-1 + (amount*(.68*sway - .86*flutter) + 34*gy)*depth/line))
        // Blend adjacent samples so a subpixel drift doesn't step between scanlines.
        const ix = Math.floor(sx), iy = Math.floor(sy)
        const dx = sx-ix, dy = sy-iy
        const q = (iy*w+ix)*4, right = ix < w-1 ? 4 : 0, down = iy < depth-1 ? w*4 : 0
        const a = (1-dx)*(1-dy), b = dx*(1-dy), c = (1-dx)*dy, d = dx*dy
        const r = a*src[q] + b*src[q+right] + c*src[q+down] + d*src[q+down+right]
        const g = a*src[q+1] + b*src[q+right+1] + c*src[q+down+1] + d*src[q+down+right+1]
        const blue = a*src[q+2] + b*src[q+right+2] + c*src[q+down+2] + d*src[q+down+right+2]
        const gleam = Math.min(104, Math.max(-11, gy*234 - gx*55)) * (1-.36*v)
        out[k]   = 4  + 6*fade  + .66*strength*r    + .51*gleam
        out[k+1] = 12 + 19*fade + .89*strength*g    + .87*gleam
        out[k+2] = 17 + 18*fade + .94*strength*blue + gleam
      }
    }
    water.putImageData(image,0,0)
  }

  function reflect(dt, lights) {
    propagate(dt)
    // Scroll and zoom may animate at display refresh rate. Reuse the last
    // reflection between samples to leave those interactions responsive.
    const interval = main.classList.contains('gathering') ? .075 : .029
    if (reduced.matches || time - lastReflection >= interval) {
      render(lights)
      lastReflection = time
    }
    ctx.save()
    ctx.setTransform(canvas.width/width,0,0,canvas.height/(line+height),0,0)
    ctx.drawImage(surface,0,line,width,height)
    ctx.restore()
  }

  return { resize, reflect, hit, get line() { return line } }
}

// Dew shares the same moving tips as the grass and the tree. Drops are
// simulated in wordmark coordinates and only enter screen space on impact.
function createDew(lake) {
  const { dot, glow } = drawing(ctx)
  const maxFalling = 6, maxSpray = 30
  const beads = []
  const rain = []
  const spray = []
  const targets = [50,120,182,231,300,374,449,506,539,610,664,715]
  for (const x of targets) {
    const tip = grass.filter(g=>Math.abs(g.x-x)<8).sort((a,b)=>b.height-a.height)[0]
    if (tip) beads.push({tip, size:1.12 + random()*.6})
  }
  const twigs = leaves.filter(l=>l.tip.level===4 && l.a < -.3)
  for (const x of [-116, -69, 84, 123]) {
    const score = l => Math.abs(l.tip.x-x) + l.tip.y*.45
    const tip = twigs.reduce((a,b) => score(b) < score(a) ? b : a)
    twigs.splice(twigs.indexOf(tip),1)
    beads.push({tip, size:1.55+random()*.55})
  }
  for (const [i,bead] of beads.entries()) {
    bead.due = 3.6 + ((i*7+5)%beads.length)*4.2
    bead.born = -10
  }

  const permanent = beads.length
  function collect(tip,size) {
    let bead = beads.find(b=>b.tip===tip || Math.hypot(b.tip.px-tip.px,b.tip.py-tip.py)<6)
    if (!bead) {
      if (beads.length>=42) return
      bead = {tip,size:.8,born:time-4,due:time+1+size*2,temporary:true}
      beads.push(bead)
    }
    bead.water = Math.min(6,(bead.water || 0)+size*size*1.6)
    bead.born = Math.min(bead.born,time-4)
    bead.due = Math.min(bead.due,time+(bead.water>2 ? .23 : 2.5))
  }

  function splash(x,y,count=4) {
    for (let i=0;i<count && spray.length<maxSpray;i++) {
      spray.push({x,y,vx:(i-(count-1)/2)*(18+random()*20),vy:-32-random()*43,life:.24})
    }
  }

  function beadAt(x,y,r,lights,stretch=1) {
    let tint = '#b1efff', best = .05
    for (const light of lights) {
      const intensity = (1-Math.hypot(light.x-x,light.y-y)/light.r)*light.power
      if (intensity>best) {
        tint = light.color
        best = intensity
      }
    }
    glow(x,y,r*(3+best*3),tint+'48')
    dot(x,y,r,'#174452ce',r*stretch)
    dot(x+.12*r,y+.23*r,r*.78,tint+'d5',r*.71*stretch)
    dot(x-.3*r,y-.42*r,r*.37,'#f9ffff')
  }

  function update(dt, lights) {
    const factor = Math.min(1.55, 1/unit)
    for (let i=beads.length-1;i>=0;i--) {
      const bead = beads[i]
      const tip = bead.tip
      const scale = smooth((time-bead.born)/6)
      const r = Math.sqrt(bead.size**2 + (bead.water || 0)) * factor * scale
      const grassy = !!tip.height
      const shaken = grassy ? Math.abs(tip.bend) > .54 : tip.tip.pressure > .66
      if (!grassy && falling.has(tip) && scale < .72) continue
      const release = time >= bead.due || falling.has(tip) || (scale > .72 && shaken && breeze.fastStroke)
      const x = tip.px, y = tip.py + r*.45
      if (!reduced.matches && release && r > .6 && rain.length < maxFalling && Number.isFinite(x+y)) {
        rain.push({x,y,r,vx:wind(x)*11,vy:5})
        if (grassy) tip.dew = 0
        if (bead.temporary) beads.splice(i,1)
        else {
          bead.water = 0
          bead.born = time
          bead.due = time + 48 + random()*56
        }
      } else {
        if (grassy) tip.dew = scale*(.09+.025*(bead.water || 0))
        if (r>.2 && Number.isFinite(x+y)) beadAt(x,y,r,lights)
      }
    }
    if (reduced.matches) return

    for (let i=rain.length-1;i>=0;i--) {
      const d=rain[i], before=d.y
      const air = breeze.local(d.x,d.y)
      if (d.edge) {
        d.x += d.vx*dt
        d.y = jade.surfaceY(d.x,ground(d.x,d.edge))-d.r
        if (d.x < d.edge[0] || d.x > d.edge[1]) {
          d.edge = null
          d.vx *= .35
        }
      } else {
        d.vx += (210*air.x - d.vx*.9)*dt
        d.vy += (540+120*air.y)*dt
        d.x += d.vx*dt
        d.y += d.vy*dt
      }
      if (!d.bounced) {
        const edge = ledges.find(([a,b])=>d.x>=a && d.x<=b)
        if (edge) {
          const top = jade.surfaceY(d.x,ground(d.x,edge))
          if (before<=top && d.y>=top) {
            splash(d.x,top)
            d.y=top-d.r
            d.bounced=true
            d.edge=edge
            d.vy=0
            d.vx=d.x<(edge[0]+edge[1])/2 ? -46 : 46
          }
        }
      }
      if (d.y>=88) {
        const px = (d.x-left)*unit
        lake.hit(px,lake.line + 6,1.35)
        splash(d.x,88)
        rain.splice(i,1)
      } else beadAt(d.x,d.y,d.r,lights,1+clamp(d.vy/300))
    }
    for (let i=spray.length-1;i>=0;i--) {
      const s=spray[i]
      s.life-=dt
      s.vy+=430*dt
      s.x+=s.vx*dt
      s.y+=s.vy*dt
      if (s.life<=0 || s.y>88) spray.splice(i,1)
      else dot(s.x,s.y,Math.min(1,s.life*6)*factor,'#bbedeed9')
    }
  }

  function reset() {
    rain.length = spray.length = 0
    for (const {tip} of beads.splice(permanent)) if (tip.height) tip.dew = 0
    for (const bead of beads) {
      bead.water = 0
      bead.born = time-10
      if (bead.due < time) bead.due = time+3+random()*50
    }
  }
  return {update, reset, collect, capacity: maxFalling + maxSpray}
}
