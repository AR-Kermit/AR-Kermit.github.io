// Press and hold on the scene. Short taps still belong to the original
// target. Capture only after the hold wins, including over a landmark.
function createShower(lake, dew) {
  const main = document.querySelector('main')
  const runoff = createRunoff()
  const drops = [], spray = []
  const limit = 500 - dew.capacity
  let press = null, suppressClick = false, carry = 0
  let width, height, mist = 0, cx, cy
  const full = () => drops.length + spray.length + runoff.count >= limit

  // Do not consume the random stream used by firefly navigation.
  let seed = 4093
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  function stop() {
    if (!press) return
    const { id, timer, active } = press
    press = null
    clearTimeout(timer)
    suppressClick = active
    main.classList.remove('raining')
    if (main.hasPointerCapture(id)) main.releasePointerCapture(id)
  }

  main.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || press) return
    suppressClick = false
    if (reduced.matches || main.classList.contains('gathering') ||
        !e.target.closest('canvas, .landmark, .flower, .firefly')) return
    const p = press = { id:e.pointerId, x:e.clientX, y:e.clientY, active:false }
    p.timer = setTimeout(() => {
      if (press !== p) return
      if (reduced.matches || main.classList.contains('gathering')) return stop()
      p.active = true
      p.start = time
      cx = p.x
      cy = p.y
      carry = 1
      if (e.isTrusted) main.setPointerCapture(p.id)
      main.classList.add('raining')
      discovered('rainExplored')
    }, 200)
  })
  window.addEventListener('pointermove', e => {
    if (e.pointerId !== press?.id) return
    if (!(e.buttons & 1) || e.clientX < 0 || e.clientX > width ||
        e.clientY < 0 || e.clientY > height) return stop()
    press.x = e.clientX
    press.y = e.clientY
  }, true)
  for (const event of ['pointerup', 'pointercancel']) {
    window.addEventListener(event, e => {
      if (e.pointerId === press?.id) stop()
    }, true)
  }
  main.addEventListener('lostpointercapture', e => {
    if (e.target === main && e.pointerId === press?.id) stop()
  })
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  main.addEventListener('dragstart', e => { if (press) e.preventDefault() })
  main.addEventListener('contextmenu', e => { if (press?.active) e.preventDefault() })
  main.addEventListener('click', e => {
    if (!suppressClick || !e.detail) return
    suppressClick = false
    e.preventDefault()
    e.stopImmediatePropagation()
  }, true)

  function reset() {
    stop()
    width = canvas.clientWidth
    height = canvas.clientHeight
    drops.length = spray.length = 0
    runoff.reset()
    carry = mist = 0
  }

  // X and Y are measured in the drop's depth plane, with Y=0 at the lake.
  // Project near the camera with a longer screen-space fall and larger glints.
  function spawn(x, y, z, velocity, size, drip=false) {
    if (full()) return
    const scale = 1 / (1.4 - .84*z)
    const distance = (scale - 1/1.4) / (1/.56 - 1/1.4)
    const floor = drip ? lake.line + 7 : lake.line + 2 + (height-lake.line-4)*distance**2
    drops.push({
      x:(x-width/2)/scale, y:(Math.min(y,floor-5)-floor)/scale, z,
      scale, floor, size, drip, vx:velocity, vy:drip ? 30 : 125+rand()*95
    })
  }

  function emit(dt) {
    const active = press?.active
    mist = mix(mist, active ? 1 : 0, 1-Math.exp(-dt*10))
    if (!active) return
    const ramp = smooth((time-press.start)/1.5)
    const vx = Math.max(-165, Math.min(165,(press.x-cx)*2.4))
    const follow = 1-Math.exp(-dt*18)
    cx = mix(cx,press.x,follow)
    cy = mix(cy,press.y,follow)
    const radius = Math.min(width*.32,50+60*ramp)
    carry += (42+138*ramp)*dt
    while (carry>=1) {
      carry--
      const z = rand()
      const reach = (rand()+rand()-1)*radius
      const x = cx+reach
      const y = Math.max(1,cy-25+(rand()-.5)*32 + 10*Math.abs(reach/radius))
      if (cy>lake.line) {
        // Over water, constrain the depth to the patch under the cursor.
        const v = clamp((cy-lake.line+(rand()-.5)*72)/(height-lake.line))
        const scale = 1/1.4 + Math.sqrt(v)*(1/.56-1/1.4)
        spawn(x, y-12, (1.4-1/scale)/.84, vx, .55+rand()*.44, false)
      } else {
        spawn(x, y, z, vx+12*(rand()-.35), .57+rand()*.48)
      }
    }
  }

  function drip(x,y,vx,size) {
    spawn((x-left)*unit,(y-topY)*unit,.61,vx*unit,size,true)
  }

  function splash(x,y,n,size,water) {
    const amount = water ? 2 : 3
    for (let i=0; i<amount && !full(); i++) {
      const impulse = (40 + rand()*63)*size
      const tangent = (rand()-.5)*140
      spray.push({x,y,vx:n.x*impulse+n.y*tangent,vy:n.y*impulse-n.x*tangent,
        life:.15+rand()*.16,size:(.42+rand()*.54)*size,water})
    }
  }

  function strike(down, x,y,n,kind) {
    splash((x-left)*unit,(y-topY)*unit,n,down.size,false)
    if (kind && !full()) runoff.attach(kind,x,y,down.size*1.2,n.x)
  }

  // Only the middle depth band can touch the island. Check the segment
  // travelled since the previous frame, not just the final point.
  function intercept(d,x0,y0,x1,y1) {
    if (d.drip || d.z < .35 || d.z >= .8) return false
    const ax = x0/unit+left, ay = y0/unit+topY
    const bx = x1/unit+left, by = y1/unit+topY
    if (by < -232 || ay > 88 || Math.max(ax,bx)<0 || Math.min(ax,bx)>729) return false
    const along = y => mix(ax,bx,clamp((y-ay)/Math.max(.01,by-ay)))
    let leafHit, hitY = Infinity
    if (Math.max(ax,bx)>400 && Math.min(ax,bx)<730 && ay<24) {
      // Gaps in the canopy let some drops reach lower branches.
      for (const l of leaves) {
        if (l.py < ay || l.py > by || l.py >= hitY || falling.has(l)) continue
        if (Math.abs(along(l.py)-l.px)<4 && rand()<.58) {
          leafHit=l
          hitY=l.py
        }
      }
      if (leafHit) {
        leafHit.tip.velocity += Math.sign(leafHit.tip.x-leafHit.tip.parent.x)*1.7
        dew.collect(leafHit,d.size)
        strike(d,leafHit.px,hitY,{x:0,y:-1})
        return true
      }
      for (const b of branches) {
        const p=b.parent
        if (Math.max(p.py,b.py)<ay || Math.min(p.py,b.py)>by || b.size<1.1) continue
        const a=along(p.py)-p.px, c=along(b.py)-b.px
        const u=clamp(a/(a-c || .001))
        const x=mix(p.px,b.px,u), y=mix(p.py,b.py,u)
        if (y<ay || y>by || Math.abs(along(y)-x)>b.size+1) continue
        b.velocity += .42
        d.branch={b,u}
        return false
      }
    }
    const flowerScale=Math.max(1,.62/unit)
    const dist=Math.hypot(along(flower.y)-flower.x,Math.max(ay-flower.y,flower.y-by,0))
    if (dist < 11*flowerScale) {
      flower.catchRain(d.size)
      strike(d,flower.x,flower.y-6*flowerScale,{x:0,y:-1})
      return true
    }
    if (by < -76 && by < -28/unit) return false
    let stem
    for (const g of grass) {
      if (g.py>=ay && g.py<=by && g.py<hitY && Math.abs(along(g.py)-g.px)<1.2 && rand()<.38) {
        stem=g
        hitY=g.py
      }
    }
    const steps=Math.ceil(Math.max(Math.abs(bx-ax),by-ay,1))
    for (let i=0;i<=steps;i++) {
      const x=mix(ax,bx,i/steps), y=mix(ay,by,i/steps)
      if (stem && y>=hitY) {
        stem.velocity += (stem.lean<0?-1:1)*5.4*d.size
        dew.collect(stem,d.size)
        strike(d,stem.px,stem.py,{x:0,y:-1})
        return true
      }
      const surface=runoff.contact(x,y)
      if (surface) {
        strike(d,x,y,runoff.normal(surface,x,y),surface)
        return true
      }
    }
    return false
  }

  function advance(dt) {
    if (!dt || reduced.matches) return
    if (press && main.classList.contains('gathering')) stop()
    emit(dt)
    runoff.advance(dt,drip)
    for (let i=drops.length-1;i>=0;i--) {
      const d=drops[i]
      if (d.branch) {
        const {b}=d.branch
        // Run downhill toward the lower end before detaching.
        const downhill = b.py > b.parent.py ? 1 : -1
        d.branch.u += downhill*dt*1.35
        if (d.branch.u<=0 || d.branch.u>=1) {
          const end = downhill>0 ? b : b.parent
          drip(end.px,end.py,0,1.65)
          drops.splice(i,1)
        }
        continue
      }
      const x0=width/2+d.x*d.scale, y0=d.floor+d.y*d.scale
      d.vy = Math.min(670,d.vy+890*dt)
      d.vx += (12*wind(x0/unit+left)-d.vx)*dt*2.6
      d.x += d.vx*dt
      d.y += d.vy*dt
      const x=width/2+d.x*d.scale, y=d.floor+d.y*d.scale
      if (x < -25 || x > width+25 || intercept(d,x0,y0,x,y)) {
        drops.splice(i,1)
      } else if (d.y>=0) {
        const strength = d.drip ? 1.2 : (.2+.68*d.z)*d.size
        lake.hit(x,d.floor,strength,d.z)
        if (d.drip || (d.z>.55 && rand()<.24)) {
          splash(x,d.floor,{x:0,y:-1},Math.min(1.2,d.size*d.scale*.76),true)
        }
        drops.splice(i,1)
      }
    }
    for (let i=spray.length-1;i>=0;i--) {
      const s=spray[i]
      s.vy+=630*dt
      s.x+=s.vx*dt
      s.y+=s.vy*dt
      s.life-=dt
      if (s.life<=0 || (!s.water && s.y>=lake.line)) spray.splice(i,1)
    }
  }

  function tint(x,y,lights) {
    let color='#c7ebff', best=.08
    for (const l of lights) {
      const dx=x-l.x, dy=y-l.y
      const r=22+42*l.size
      if (Math.abs(dx)>r || Math.abs(dy)>r) continue
      const illumination=l.opacity*(1-Math.sqrt(dx*dx+dy*dy)/r)
      if (illumination>best) {
        best=illumination
        color=l.color
      }
    }
    return color
  }

  function draw(layer,lights) {
    if (!drops.length && !spray.length && mist<.01) return
    ctx.save()
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
    ctx.lineCap='round'
    if (layer===2 && mist>.01) {
      ctx.save()
      ctx.translate(cx,cy-13)
      ctx.scale(1,.24)
      const haze=ctx.createRadialGradient(0,0,0,0,0,94)
      haze.addColorStop(0,'#bbebff21')
      haze.addColorStop(1,'#c1dfff00')
      ctx.globalAlpha=mist
      ctx.fillStyle=haze
      ctx.fillRect(-94,-94,188,188)
      ctx.restore()
    }
    for (const d of drops) {
      const x=width/2+d.x*d.scale, y=d.floor+d.y*d.scale
      const band=d.z<.35?0:d.z<.8?1:2
      if (d.branch) {
        if (layer!==1) continue
        const {b,u}=d.branch
        const px=(mix(b.parent.px,b.px,u)-left)*unit
        const py=(mix(b.parent.py,b.py,u)-topY)*unit
        ctx.globalAlpha=.87
        ctx.fillStyle=tint(px,py,lights)
        ctx.beginPath()
        ctx.arc(px,py,1.5,0,2*PI)
        ctx.fill()
        continue
      }
      if ((y>=lake.line?2:band)!==layer) continue
      const r=d.size*d.scale
      const tail = d.drip ? .009 : .024
      const color=tint(x,y,lights)
      ctx.strokeStyle=color
      ctx.beginPath()
      const dx=d.vx*d.scale*tail, dy=d.vy*d.scale*tail
      ctx.moveTo(x,y)
      ctx.lineTo(x-dx,y-dy)
      const alpha=(.13+.38*d.z)*(color==='#c7ebff'?1:1.6)
      if (band===2 || band===0) {
        // A cool rim keeps a foreground streak visible against ivory strokes.
        const overWord = band===2 && y>=-topY*unit && y-dy<lake.line
        if (overWord) ctx.strokeStyle='#23617d'
        ctx.globalAlpha=(overWord ? .55 : .19)*alpha
        ctx.lineWidth=r*2.7
        ctx.stroke()
        ctx.strokeStyle=color
      }
      ctx.globalAlpha=alpha*.58
      ctx.lineWidth=r*.8
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x-dx*.51,y-dy*.51)
      ctx.globalAlpha=alpha
      ctx.lineWidth=r*1.14
      ctx.stroke()
    }
    for (const s of spray) {
      if (layer!==(s.water?2:1)) continue
      ctx.globalAlpha=clamp(s.life*6)*.86
      ctx.fillStyle=tint(s.x,s.y,lights)
      ctx.beginPath()
      ctx.arc(s.x,s.y,s.size,0,2*PI)
      ctx.fill()
    }
    ctx.restore()
  }

  return { reset, advance, draw, runoff, get active() { return !!press?.active } }
}
