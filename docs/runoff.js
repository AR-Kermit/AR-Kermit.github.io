// Surface flow lives in the SVG's 729 × 94 coordinate system. The mask
// includes the counters of A, R and e, unlike a letter's bounding rectangle.
function createRunoff() {
  const probe = document.createElement('canvas').getContext('2d')
  const { dot, glow } = drawing(ctx)
  const film = new Map()
  const beads = []
  const shapes = {
    jade: () => jade.face,
    tools: () => island.surfaces.tools,
    games: () => island.surfaces.games
  }

  function inside(type,x,y) {
    if (type === 'jade' && (y < -14 || y > 86 || x < 0 || x > 729)) return false
    return probe.isPointInPath(shapes[type](),x,y,type === 'jade' ? 'evenodd' : 'nonzero')
  }

  function contact(x,y) {
    if (Math.abs(x-148)<55 && y<20 && inside('tools',x,y)) return 'tools'
    if (Math.abs(x-420)<72 && y<43 && inside('games',x,y)) return 'games'
    return inside('jade',x,y) ? 'jade' : null
  }

  // Estimate the outward normal even at rounded corners and oblique edges.
  function normal(type,x,y) {
    let nx = 0, ny = 0
    for (let i=0; i<12; i++) {
      const u = cos(i*PI/6), v = sin(i*PI/6)
      if (inside(type,x+u*2.4,y+v*2.4)) {
        nx -= u
        ny -= v
      }
    }
    const length = Math.hypot(nx,ny)
    return length > .1 ? { x:nx/length, y:ny/length } : { x:0, y:-1 }
  }

  function wet(type,x,y) {
    // One timestamp per small patch keeps continuous rain from accumulating
    // an unbounded number of translucent layers.
    const key = type + ':' + Math.floor(x/11) + ':' + Math.floor(y/9)
    const cell = film.get(key)
    if (cell) cell.at = time
    else film.set(key,{type,x,y,at:time})
  }

  function attach(type,x,y,size,normalX) {
    wet(type,x,y)
    const neighbor = beads.find(b=>b.type===type && Math.hypot(b.x-x,b.y-y)<5)
    if (neighbor) {
      neighbor.mass += size*size
      return
    }
    if (beads.length >= 84) return
    const center = type === 'tools' ? 148 : type === 'games' ? 420 : x + sin(x*1.3)
    const direction = Math.abs(normalX) > .2 ? Math.sign(normalX) : x < center ? -1 : 1
    beads.push({type,x,y,mass:size*size,dir:direction,speed:0,age:0,face:false})
  }

  function advance(dt,drip) {
    for (const [key,cell] of film) if (time-cell.at >= 15) film.delete(key)
    for (let i=beads.length-1; i>=0; i--) {
      const b = beads[i]
      b.age += dt
      for (let j=0; j<i; j++) {
        const a = beads[j]
        if (a.type === b.type && Math.hypot(a.x-b.x,a.y-b.y) < 1.5 + Math.sqrt(a.mass)+Math.sqrt(b.mass)) {
          a.mass += b.mass
          b.mass = 0
          break
        }
      }
      if (!b.mass) {
        beads.splice(i,1)
        continue
      }
      if (b.age < .32 && b.mass < 2) continue
      const n = b.face ? {x:0} : normal(b.type,b.x,b.y)
      const goal = 17 + Math.min(3,b.mass)*7 + Math.abs(n.x)*49
      b.speed = mix(b.speed,goal,1-Math.exp(-dt*5))
      // Slide along the tangent. Search a narrow band for the next point of
      // the contour to avoid jumping across holes or adjoining letters.
      if (!b.face) {
        if (Math.abs(n.x)>.18) b.dir = Math.sign(n.x)
        const x = b.x + b.dir * Math.max(.32,-n.y) * b.speed * dt
        let y = b.y-3
        const end = b.y+3+b.speed*dt
        while (y < end && !inside(b.type,x,y)) y+=.5
        if (y<end && y>b.y-2.9 && b.age<1.25 && b.mass<6) {
          b.x=x
          b.y=y
        } else b.face=true
      }
      if (b.face) {
        b.y += b.speed*dt
        // On a controller the two grips channel water toward their tips.
        if (b.type==='games') b.x += b.dir * b.speed*dt*.24
      }
      if (!inside(b.type,b.x,b.y) || b.age>4) {
        drip(b.x,b.y,b.dir*14,Math.min(2.8,Math.sqrt(b.mass)))
        beads.splice(i,1)
      } else wet(b.type,b.x,b.y)
    }
  }

  function draw(lights) {
    if (!film.size && !beads.length) return
    for (const type of Object.keys(shapes)) {
      ctx.save()
      ctx.clip(shapes[type](),type==='jade'?'evenodd':'nonzero')
      for (const cell of film.values()) {
        if (cell.type!==type) continue
        const {x,y,at} = cell
        ctx.globalAlpha = 1 - smooth((time-at)/15)
        const gradient = ctx.createRadialGradient(x,y,0,x,y,14)
        gradient.addColorStop(0,'#338eaa45')
        gradient.addColorStop(1,'#8bfff000')
        ctx.fillStyle=gradient
        ctx.fillRect(x-14,y-14,28,28)
        // Short, irregular highlights recede with the water film.
        if (sin(x*71+y*31)>.28) dot(x,y+.8,1.8+.9*cos(x),'#ffffff85',.55)
        for (const light of lights) {
          const power = (1-Math.hypot(light.x-x,light.y-y)/light.r)*light.power
          if (power < .12) continue
          ctx.save()
          ctx.globalAlpha *= power
          glow(x,y,14,light.color+'bd')
          ctx.restore()
        }
      }
      ctx.restore()
    }
    for (const b of beads) {
      const r = Math.min(2.9,Math.sqrt(b.mass)+.4)
      dot(b.x,b.y,r,'#1a5d779e',r*1.23)
      dot(b.x,b.y+r*.22,r*.78,'#aff3ffcf',r*.85)
      dot(b.x-.27*r,b.y-.44*r,r*.36,'#ffffff')
    }
  }

  function reset() {
    film.clear()
    beads.length=0
  }
  return {contact, normal, attach, advance, draw, reset, get count() {return beads.length}}
}
