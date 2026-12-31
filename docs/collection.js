// Add one entry per published work. Each link and its light share a position.
const works = {
  tools: [
    {
      name: 'UE Toolkit', url: 'https://github.com/AR-Kermit/Jetbrains-UEToolkit',
      description: '在 Rider 里跟踪 UE 构建进度和日志',
      image: 'ue-toolkit.png', imageAlt: 'Rider 中的 UE Toolkit 构建进度窗口'
    }
  ],
  games: [
    {
      order: 3, name: '猫猫夜班队', url: 'https://www.taptap.cn/app/1238242',
      description: '点中领头鼠，让猫猫一扑撞翻一整排',
      image: 'cat-night-shift.jpg', imageAlt: '第 27 关「失控双车道」中，芋圆扑向老鼠列车'
    },
    {
      order: 2, name: '怪物挤电梯', url: 'https://www.taptap.cn/app/1222491',
      description: '拖动同级小怪合体，别让电梯超重',
      image: 'monster-elevator.jpg', imageAlt: '电梯里的小怪、楼层倒计时和载重条'
    },
    {
      order: 1, name: '小芽冒险岛', url: 'https://www.taptap.cn/app/943396',
      description: '带小芽收集自然元素，唤醒四季小岛',
      image: 'sprout-island.jpg', imageAlt: '小芽冒险岛的春之岛和夏之岛选关界面'
    }
  ],
  experiments: [],
  other: []
}

works.games.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))

const support = [
  { name: '爱发电', url: 'https://ifdian.net/a/ar_kermit' },
  { name: 'Liberapay', url: 'https://liberapay.com/AR_Kermit/donate' },
  { name: '支付宝', code: 'support/alipay.png' },
  { name: '微信支付', code: 'support/wechat.png' }
]

function createCollection(localPreview) {
  const qr = document.querySelector('.qr')
  const image = qr.querySelector('img')
  let code = null, height, zoneKey
  const types = {
    tools: ['开源项目', '#86dcff'],
    games: ['小游戏', '#ffdb65'],
    experiments: ['实验作品', '#c89aff'],
    other: ['其他', '#a2ef94'],
    support: ['给小花浇点水', '#ffa7be']
  }
  const main = document.querySelector('main')
  const swarm = document.querySelector('#swarm')
  const controls = document.querySelector('.controls')
  const search = controls.querySelector('input')
  const status = controls.querySelector('span')
  const scope = controls.querySelector('.scope')
  const triggers = document.querySelectorAll('[data-group]')
  let group = null, list = null, savedOffset = 0, held = null
  let width, baseline, owner, lastPaint = 0
  const insects = []
  function appendItems(type, items) {
    const [label, color] = types[type]
    // Blend warm distant lights into the category colour as they approach.
    const tints = Array.from({ length: 33 }, (_, step) => '#' +
      [255, 241, 194].map((v, i) => Math.round(
        mix(v, parseInt(color.slice(1 + i * 2, 3 + i * 2), 16), step / 32)
      ).toString(16).padStart(2, '0')).join(''))
    for (const item of items) {
      const link = document.createElement(item.url ? 'a' : 'button')
      if (item.url) {
        link.href = item.url
        link.target = '_blank'
        link.rel = 'noopener'
      } else {
        link.type = 'button'
      }
      link.className = item.test ? 'firefly test-item' : 'firefly'
      link.style.setProperty('--color', color)
      link.setAttribute('aria-label', label + ' · ' + item.name + (item.code ? '二维码' : item.url ? '（在新标签页打开）' : ''))
      const title = document.createElement('span')
      const name = document.createElement('strong')
      name.textContent = item.name + (item.url ? ' ↗' : item.code ? ' · 二维码' : '')
      title.append(name)
      if (item.description?.trim()) {
        const note = document.createElement('small')
        note.id = 'work-note-' + insects.length
        note.textContent = item.description
        title.append(note)
        link.setAttribute('aria-describedby', note.id)
      }
      link.append(title)
      swarm.append(link)
      const bug = {
        link, title, item, type, tints, name: item.name, index: insects.length, wake: 0,
        phase: random() * PI * 2, depth: random(), popped: -Infinity
      }
      insects.push(bug)

      // Reveal on deliberate movement, not when a light drifts past an idle pointer.
      link.addEventListener('pointerenter', e => {
        if (group && e.pointerType === 'mouse') hold(bug)
      })
      link.addEventListener('pointermove', e => {
        if (e.pointerType === 'mouse') hold(bug)
      })
      link.addEventListener('pointerleave', e => {
        if (e.pointerType === 'mouse' && held === bug && !link.matches(':focus-visible')) hold(null)
      })
      link.addEventListener('focus', () => {
        if (link.matches(':focus-visible')) hold(bug)
      })
      link.addEventListener('blur', e => {
        // A background tap moves focus before its click can dismiss the label.
        if (held === bug && e.relatedTarget) hold(null)
      })
      link.addEventListener('click', e => {
        if (!group) discovered('lightsExplored')
        if (!group && e.detail && held !== bug && e.pointerType !== 'mouse') {
          e.preventDefault()
          hold(bug)
        } else if (item.code) {
          openCode(bug)
        } else if (item.test) {
          hold(bug)
        }
      })
    }
  }

  for (const [type, items] of Object.entries({ ...works, support })) appendItems(type, items)
  const realCount = insects.length
  const petals = insects.filter(b => b.type === 'support')
  const visitor = island.support.el.querySelector('.flower-visitor')
  let visitorHeld = false
  // Like a roaming work, stop only when the mouse moves onto the light.
  visitor.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') visitorHeld = true
  })
  function releaseVisitor() { visitorHeld = false }
  visitor.addEventListener('pointerleave', releaseVisitor)
  visitor.addEventListener('pointercancel', releaseVisitor)
  window.addEventListener('blur', releaseVisitor)
  island.games.empty = !works.games.length
  for (const [i, b] of petals.entries()) {
    b.petal = i
    b.presence = b.rest = 0
    b.depth = 1
    b.link.hidden = true
  }
  const flight = createFlight(insects)

  function setTestCount(count) {
    const limit = realCount + count
    if (limit === insects.length) return
    if (held && held.index >= limit) hold(null)
    while (insects.length > limit) insects.pop().link.remove()

    const first = insects.length
    const categories = ['games', 'tools', 'games', 'experiments', 'other']
    while (insects.length < limit) {
      const i = insects.length - realCount
      const type = categories[i % categories.length]
      appendItems(type, [{
        test: true,
        name: types[type][0] + ' · 测试 ' + String(i + 1).padStart(3, '0'),
        description: '仅用于测试萤火虫效果'
      }])
    }

    // Add or remove only the changed lights, preserving the positions of the rest.
    const added = insects.slice(first)
    flight.sync(added)
    scatter(added)
    for (const b of added) {
      b.row = -1
      b.anchor = b.pos
      b.link.hidden = true
    }
    if (panelZone) makeRoom(panelZone, added)
    swarm.classList.toggle('dense', insects.length > 24)
    island.games.empty = !insects.some(b => b.type === 'games')
    if (group && !code) {
      savedOffset = swarm.scrollTop
      arrange()
    }
  }

  let zoom, zoomOrigin, afterZoom

  // Transform the same square between its thumbnail and its full-size bounds.
  // Reversing during the opening starts from the currently rendered rectangle.
  function zoomFrame(box, full, opacity) {
    const dx = box.left + box.width / 2 - full.left - full.width / 2
    const dy = box.top + box.height / 2 - full.top - full.height / 2
    return {
      transform: 'translate(-50%, -50%) translate(' + dx + 'px,' + dy + 'px) scale(' + box.width / full.width + ')',
      opacity
    }
  }

  function openCode(bug) {
    const thumbnail = held === bug && preview?.isConnected && !preview.hidden
    const box = thumbnail ? preview.getBoundingClientRect() : bug.link.getBoundingClientRect()
    zoomOrigin = thumbnail ? box : {
      left: box.left + (list ? 30 : box.width / 2) - 8,
      top: box.top + box.height / 2 - 8, width: 16, height: 16
    }
    const opacity = thumbnail ? Number(getComputedStyle(preview).opacity) : 0
    if (thumbnail) {
      preview.remove()
      preview = null
    }
    savedOffset = swarm.scrollTop
    code = bug
    image.src = bug.item.code
    image.alt = bug.item.name + '赞助二维码'
    arrange()
    if (!reduced.matches) {
      const full = qr.getBoundingClientRect()
      zoom = qr.animate([zoomFrame(zoomOrigin, full, opacity), zoomFrame(full, full, 1)], {
        duration: 460, easing: 'cubic-bezier(.22,.94,.32,1.14)'
      })
    }
    qr.focus({ preventScroll: true })
  }

  function dismissCode(then) {
    if (!code) return
    if (then) afterZoom = then
    if (qr.inert) return
    const source = code
    const current = qr.getBoundingClientRect()
    const opacity = Number(getComputedStyle(qr).opacity)
    zoom?.cancel()
    const full = qr.getBoundingClientRect()
    const finish = () => {
      code = null
      const select = afterZoom
      afterZoom = null
      if (select) return select()
      arrange()
      source.link.focus({ preventScroll: true })
    }
    if (reduced.matches) return finish()
    qr.inert = true
    zoom = qr.animate([
      zoomFrame(current, full, opacity),
      zoomFrame(zoomOrigin, full, 0)
    ], { duration: 310, easing: 'cubic-bezier(.42,0,.2,1)', fill: 'forwards' })
    zoom.onfinish = finish
  }
  qr.addEventListener('click', () => dismissCode())

  swarm.classList.toggle('dense', insects.length > 24)

  // Keep the picture outside the masked, scrollable list so it can extend
  // past the row without changing its height or capturing the pointer.
  let preview = null, panelZone = null
  const hoverZones = []
  function union(a, b) {
    return {
      left: Math.min(a.left, b.left), right: Math.max(a.right, b.right),
      top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom)
    }
  }

  function reservePreview(box) {
    const gap = 12
    const zone = {
      left: box.left - gap, right: box.right + gap,
      top: box.top - gap, bottom: box.bottom + gap
    }
    const first = hoverZones[0]
    // Join adjacent previews, but leave the gap open for stacked mobile layouts.
    if (first && zone.top <= first.bottom && zone.bottom >= first.top) {
      hoverZones[0] = union(first, zone)
    } else hoverZones.push(zone)
  }

  function positionPreview() {
    hoverZones.length = 0
    if (!held || code) return
    const { title, item } = held
    const box = title.getBoundingClientRect()
    const point = list ? { x: list.x, y: box.top + box.height / 2 } : held
    let row
    if (list) {
      const view = swarm.getBoundingClientRect()
      if (point.y < view.top || point.y > view.bottom) {
        if (preview) preview.hidden = true
        return
      }
      if (!preview?.isConnected) return reservePreview(box)
      row = { left: view.left, right: box.right, bottom: view.bottom,
        top: controls.hidden ? view.top : controls.getBoundingClientRect().top, qr: !!item.code }
    }

    const scene = (x1, y1, x2, y2, weight) => ({
      left: (x1 - left) * unit, top: baseline + y1 * unit,
      right: (x2 - left) * unit, bottom: baseline + y2 * unit, weight
    })
    const avoid = [
      scene(-16, -35, 745, 100, 900), scene(425, -235, 720, 20, 580),
      { left: 0, right: width, top: baseline + 85 * unit, bottom: height, weight: 245 },
      { left: width - 88, right: width, top: 0, bottom: 78, weight: 1200 }
    ]
    for (const { x, y } of [island.tools, island.games, island.support]) {
      avoid.push({ left: x - 44, right: x + 44, top: y - 44, bottom: y + 44, weight: 1300 })
    }
    // Reserve space before the preview loads so the label doesn't jump.
    const ratio = preview?.naturalWidth ? preview.naturalWidth / preview.naturalHeight :
      item.code ? 1 : item.image ? 1.6 : 0
    const { text, picture } = placeCallout(width, height, point, box, ratio, row, avoid)
    if (!list) {
      const dx = text.left - point.x, dy = text.top - point.y
      // Intersect the ray to the caption centre with its near edge. Moving
      // straight from light to text stays inside the link the whole way.
      const cx = dx + text.width / 2, cy = dy + text.height / 2
      const edge = 1 - 1 / Math.max(1, 2 * Math.abs(cx) / text.width, 2 * Math.abs(cy) / text.height)
      title.style.setProperty('--dx', dx + 'px')
      title.style.setProperty('--dy', dy + 'px')
      title.style.setProperty('--length', (Math.hypot(cx, cy) * edge) + 'px')
      title.style.setProperty('--angle', Math.atan2(cy, cx) + 'rad')
      title.style.textAlign = dx >= 0 ? 'left' : dx + text.width <= 0 ? 'right' : 'center'
    }
    reservePreview(text)
    if (!preview?.isConnected) return
    preview.hidden = !picture
    if (!picture) return
    preview.style.width = picture.width + 'px'
    preview.style.left = picture.left + 'px'
    preview.style.top = picture.top + 'px'
    reservePreview(picture)
  }

  function fadePreview() {
    const picture = preview
    preview = null
    if (!picture) return
    picture.onload = null
    if (reduced.matches || picture.hidden || !picture.isConnected) {
      picture.remove()
      return
    }
    // Leaving midway through a fade should never flash the full image.
    const opacity = Number(getComputedStyle(picture).opacity)
    picture.setAttribute('aria-hidden', 'true')
    const fade = picture.animate([{ opacity }, { opacity: 0 }], {
      duration: 200 * opacity, easing: 'ease-out', fill: 'forwards'
    })
    fade.onfinish = () => picture.remove()
  }

  function hold(bug) {
    if (held === bug) return
    fadePreview()
    held?.link.classList.remove('held')
    held = bug
    held?.link.classList.add('held')
    if (held) held.popped = time
    positionPreview()
    requestAnimationFrame(refreshMotion)
    const src = bug?.item.image?.trim() || bug?.item.code
    if (!src) return
    const picture = new Image()
    preview = picture
    picture.className = 'item-preview'
    picture.alt = bug.item.imageAlt || bug.name + (bug.item.code ? '赞助二维码' : '预览')
    picture.hidden = true
    picture.onload = () => {
      if (picture !== preview) return
      if (list) picture.style.opacity = bug.opacity
      main.append(picture)
      positionPreview()
      refreshMotion()
    }
    picture.src = src
  }

  function setLabel(b, opacity, shift = 0) {
    if (b.opacity === opacity && b.shift === shift) return
    b.opacity = opacity
    b.shift = shift
    b.link.style.setProperty('--label-opacity', opacity)
    b.link.style.setProperty('--label-offset', shift + 'px')
    if (held === b && preview) preview.style.opacity = opacity
  }

  function arrange() {
    stopScroll()
    hold(null)
    main.classList.toggle('gathering', !!group || !!code)
    if (zoom) {
      zoom.onfinish = null
      zoom.cancel()
      zoom = null
    }
    qr.inert = false
    qr.hidden = !code
    const projects = insects.filter(b => b.type !== 'support')
    const categories = new Set(projects.map(b => b.type))
    const hasOtherWorks = categories.size > 1 || categories.has('experiments') || categories.has('other')
    if (group === 'all' && !hasOtherWorks) group = owner.dataset.group
    const active = group === 'all' ? owner.dataset.group : group
    for (const el of triggers) {
      el.setAttribute('aria-pressed', el.dataset.group === active)
      el.setAttribute('aria-controls', 'swarm')
    }
    const pool = group === 'all' ? projects : insects.filter(b => b.type === group)
    if (pool.length < 6) search.value = ''
    const query = search.value.trim().toLowerCase()
    const matches = pool.filter(b => b.name.toLowerCase().includes(query))
    // On small islands the caption extends over the tree. Leave room for its crown.
    const clearance = active === 'games' ? 239 : mix(239, 161, smooth((unit - .72) / .18))
    const bottom = Math.max(104, baseline - Math.min(baseline * .52, Math.max(128, clearance * unit)))
    // The flower has no header. Use that space before resorting to scrolling.
    const available = bottom - (active === 'support' ? 44 : 82)
    const spacing = active === 'support' ? Math.max(44, Math.min(56, Math.floor(available / 3))) :
      baseline < 320 ? 44 : 56
    const count = Math.max(1, Math.min(6, Math.floor(available / spacing) + 1))
    const origin = { tools: 148, support: 247, games: 420 }[active] ?? 365
    const x = Math.max(30, Math.min((origin - left) * unit, width - 266))
    // Keep the search field stationary while the number of results changes.
    const first = bottom - (Math.min(pool.length, count) - 1) * spacing
    search.hidden = pool.length < 6
    scope.hidden = !hasOtherWorks || active === 'support'
    scope.textContent = group === 'all' ? '返回' + types[active][0] : '全部作品'
    controls.hidden = !!code || !group || active === 'support'
    if (!controls.hidden) {
      const caption = group === 'all' ? '全部作品' : types[group][0]
      const empty = group === 'games' ? '手柄在打盹，游戏还没上线' : '暂无作品'
      status.textContent = !pool.length ? empty : !matches.length ? '没有找到作品' :
        search.hidden ? caption : matches.length + ' 项'
      status.style.color = search.hidden ? types[active][1] : ''
      const solo = scope.hidden && search.hidden
      const w = solo ? controls.offsetWidth : 286
      const anchor = !pool.length ? island[active].x : x
      controls.style.left = Math.max(12, Math.min(anchor - (solo ? w / 2 : 16), width - w - 12)) + 'px'
      controls.style.top = (pool.length ? first - 66 : bottom - 38) + 'px'
    }
    let zone = null
    if (code) {
      const size = Math.min(236, width - 44, baseline - 44)
      const cx = width / 2, cy = Math.max(size / 2 + 12, (baseline - 56) / 2)
      qr.style.width = size + 'px'
      qr.style.left = cx + 'px'
      qr.style.top = cy + 'px'
      const gap = size / 2 + 12
      zone = { left: cx - gap, right: cx + gap, top: cy - gap, bottom: cy + gap }
    } else if (group) {
      const gap = 24
      zone = {
        left: Math.min(x, controls.hidden ? x : parseFloat(controls.style.left)) - gap,
        right: x + 315 + gap, top: first - gap - (controls.hidden ? 0 : 66), bottom: bottom + gap
      }
    }
    const key = zone && JSON.stringify(zone)
    if (zone && key !== zoneKey) makeRoom(zone)
    panelZone = zone
    zoneKey = key
    const showList = !!group && !code
    const rows = Math.min(matches.length, count)
    const previousList = list
    list = showList && rows ? { x, first, spacing, rows } : null
    const moved = list && (previousList?.x !== x || previousList?.first !== first || swarm.scrollTop !== savedOffset)
    swarm.classList.toggle('browsing', showList)
    swarm.classList.toggle('compact', showList && group !== 'support' && search.hidden)
    swarm.classList.toggle('scrollable', !!list && matches.length > rows)
    if (list) {
      swarm.style.left = x - 30 + 'px'
      swarm.style.top = first - spacing / 2 + 'px'
      swarm.style.width = Math.min(356, width - x + 22) + 'px'
      swarm.style.height = rows * spacing + 'px'
      swarm.style.setProperty('--row', spacing + 'px')
      const fog = swarm.parentElement.style
      fog.setProperty('--fog-x', x + 'px')
      fog.setProperty('--fog-y', first - spacing / 2 + 'px')
      fog.setProperty('--fog-w', Math.min(width - x, group === 'support' ? 204 : 295) + 'px')
      fog.setProperty('--fog-h', rows * spacing + 'px')
    }
    let row = 0
    for (const b of insects) {
      const listed = !!list && b === matches[row]
      const nextRow = listed ? row++ : -1
      b.reordered = listed && (moved || b.row !== nextRow)
      b.row = nextRow
      b.link.classList.toggle('listed', listed)
      b.link.inert = !!code || (!listed && (!!group || b.type === 'support'))
      if (b.type === 'support') b.link.hidden = !listed
      if (listed) {
        b.link.hidden = false
        if (b.reordered) setLabel(b, 0)
        b.link.style.removeProperty('transform')
        b.title.style.removeProperty('text-align')
      }
    }
    if (list) {
      swarm.scrollTop = savedOffset
      list.offset = swarm.scrollTop
      list.speed = 0
    }
    refreshMotion()
  }

  function close() {
    if (code) { dismissCode(); return true }
    if (!group && !held) return false
    group = null
    search.value = ''
    arrange()
    return true
  }

  scope.addEventListener('click', () => {
    group = group === 'all' ? owner.dataset.group : 'all'
    savedOffset = 0
    search.value = ''
    arrange()
  })
  for (const el of triggers) {
    el.addEventListener('click', () => {
      discovered('propsExplored')
      const closing = el.getAttribute('aria-pressed') === 'true'
      function select() {
        owner = el
        group = closing ? null : el.dataset.group
        savedOffset = 0
        search.value = ''
        arrange()
      }
      if (code) dismissCode(select)
      else select()
    })
  }
  // Sample the native scroll position and draw the canvas in the same frame.
  let scroll = null, animateUntil = 0
  function refreshMotion() {
    if (reduced.matches) paint()
    else animateUntil = performance.now() + 850
  }
  function stopScroll() {
    scroll = null
  }
  function scrollByAmount(delta) {
    const limit = swarm.scrollHeight - swarm.clientHeight
    const current = scroll ? scroll.destination : swarm.scrollTop
    const destination = Math.max(0, Math.min(limit, current + delta))
    if (reduced.matches) {
      swarm.scrollTop = destination
      return
    }
    if (!scroll) scroll = { previous: performance.now(), position: swarm.scrollTop }
    scroll.destination = destination
  }

  function beforeFrame(now) {
    if (scroll) {
      const dt = Math.max(0, now - scroll.previous)
      scroll.previous = now
      const remaining = scroll.destination - scroll.position
      if (Math.abs(remaining) < .5) {
        swarm.scrollTop = scroll.destination
        stopScroll()
      } else {
        scroll.position += remaining * (1 - Math.exp(-dt / 72))
        swarm.scrollTop = scroll.position
      }
    }
    return !!scroll || now < animateUntil
  }

  swarm.addEventListener('scroll', () => {
    positionPreview()
    refreshMotion()
  }, { passive: true })
  swarm.addEventListener('pointerdown', stopScroll)
  swarm.addEventListener('focusin', stopScroll)
  search.addEventListener('input', () => {
    savedOffset = 0
    arrange()
  })
  main.addEventListener('wheel', e => {
    if (!list || e.ctrlKey || !e.deltaY || swarm.scrollHeight <= swarm.clientHeight) return
    e.preventDefault()
    const scale = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? swarm.clientHeight : 1
    scrollByAmount(e.deltaY * scale)
  }, { passive: false })
  document.addEventListener('keydown', e => {
    if (code) {
      if (e.key === 'Escape') dismissCode()
      return
    }
    if (e.key === 'Escape') {
      if (group) owner.focus()
      close()
    } else if (list && !e.target.closest('.light-test') && e.target !== search && !e.altKey && !e.metaKey && !e.ctrlKey) {
      const distances = {
        ArrowDown: list.spacing, ArrowUp: -list.spacing,
        PageDown: swarm.clientHeight, PageUp: -swarm.clientHeight,
        Home: -swarm.scrollHeight, End: swarm.scrollHeight
      }
      if (Object.hasOwn(distances, e.key)) {
        e.preventDefault()
        scrollByAmount(distances[e.key])
      }
    }
  })

  // Seed the active lights in open pockets above the grass. The rest
  // still need an origin for when a search summons them from the dark.
  function scatter(added) {
    let state = 619 + (added ? insects.length * 137 : 0)
    function sample() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 4294967296
    }
    const placed = added ? insects.slice(0, insects.length - added.length).map(b => b.pos) : []
    for (const b of added || flight.order) {
      const spread = placed.length < 180
      let best, bestScore = -1
      for (let i = 0; i < (spread ? 24 : 8); i++) {
        const x = 22 + sample() * (width - 44)
        const side = Math.abs(x - width / 2) > unit * 365 + 30
        const floor = baseline + (side ? 56 * unit : -42)
        const y = 22 + sample() * Math.max(0, floor - 22)
        if (x > width - 91 && y < 90) continue
        if (!spread) {
          best = { x, y }
          break
        }
        let score = Infinity
        for (const p of placed) {
          score = Math.min(score, (x - p.x) ** 2 + (y - p.y) ** 2)
          if (score <= bestScore) break
        }
        if (score > bestScore) {
          best = { x, y }
          bestScore = score
        }
      }
      const point = best || { x: width / 2, y: 22 + sample() * Math.max(0, baseline - 64) }
      if (spread) placed.push(point)
      b.pos = point
    }
  }

  // Displace only lights within reach of the opening. A point inside the
  // rectangle exits by its nearest usable edge, never across the screen.
  function pushAside(x, y, zone, phase) {
    const { left, right, top, bottom } = zone
    const dx = x - Math.max(left, Math.min(x, right))
    const dy = y - Math.max(top, Math.min(y, bottom))
    const distance = Math.hypot(dx, dy)
    const reach = Math.min(135, width * .24)
    const pad = 36 + 8 * sin(phase)
    let tx = x, ty = y
    if (distance > 0) {
      const push = pad * (1 - smooth(distance / reach))
      tx += dx / distance * push
      ty += dy / distance * push
    }
    // At a narrow screen boundary there may be no space on that side.
    const clear = tx < left && left > 28 || tx > right && right < width - 28 ||
      ty < top && top > 30 || ty > bottom && bottom < height - 30
    if (!clear) {
      const edges = [
        [x - left, left, -1, 0], [right - x, width - right, 1, 0],
        [y - top, top, 0, -1], [bottom - y, height - bottom, 0, 1]
      ]
      const exit = edges.filter(([, space]) => space > 30).sort((a, b) => a[0] - b[0])[0]
      if (exit) {
        const [depth, , nx, ny] = exit
        const push = depth + pad + Math.min(32, Math.max(0, depth) * .24)
        const spread = Math.min(36, Math.max(0, depth) * .42) * cos(phase)
        tx = x + nx * push - ny * spread
        ty = y + ny * push + nx * spread
      }
    }
    return {
      x: Math.max(14, Math.min(width - 14, tx)),
      y: Math.max(18, Math.min(height - 18, ty))
    }
  }

  // Offset the current flight target, never its resting point or list slot.
  // Only combine rectangles if the nearest exit would enter another one.
  function avoidPreview(b, target) {
    let zone, nearest = Math.min(135, width * .24)
    for (const area of hoverZones) {
      const distance = Math.hypot(
        Math.max(area.left - target.x, 0, target.x - area.right),
        Math.max(area.top - target.y, 0, target.y - area.bottom)
      )
      if (distance < nearest) {
        nearest = distance
        zone = area
      }
    }
    if (!zone) return target
    let point = pushAside(target.x, target.y, zone, b.phase)
    for (const area of [...hoverZones, panelZone]) {
      if (!area || point.x < area.left || point.x > area.right ||
          point.y < area.top || point.y > area.bottom) continue
      zone = union(zone, area)
      point = pushAside(target.x, target.y, zone, b.phase)
    }
    return point
  }

  // A roaming destination can cross to the opposite side during a long
  // hover. Slide along the edge instead of taking a shortcut through it.
  function skirtPreview(b, x, y, target, dt) {
    const step = 115 * dt
    function along(value, goal, min, max, limit) {
      const towardEnd = min < 20 || (max < limit - 20 &&
        (goal >= max || (goal > min && value > (min + max) / 2)))
      return value + (towardEnd ? step : -step)
    }
    for (const { left, right, top, bottom } of hoverZones) {
      if (b.x <= left || b.x >= right || b.y <= top || b.y >= bottom) continue
      if (y < top || y > bottom || ((y === top || y === bottom) && x > left && x < right)) {
        b.y = y <= top ? top : bottom
        b.x = along(x, target.x, left, right, width)
      } else if (x <= left || x >= right) {
        b.x = x <= left ? left : right
        b.y = along(y, target.y, top, bottom, height)
      }
    }
  }

  function makeRoom(zone, lights = insects) {
    for (const b of lights) {
      if (b.type === 'support') continue
      const x = b.x ?? b.pos.x, y = b.y ?? b.pos.y
      // Reopening the same list must not add another push to the last one.
      if (!zoneKey || (!code && b.atRow)) b.anchor = { x, y }
      const rest = code ? { x, y } : b.anchor
      const to = pushAside(rest.x, rest.y, zone, b.phase)
      b.retreat = { ...to, start: time, x0: x, y0: y }
      // Interrupt any previous trip at its current position. Visible rows
      // will start a fresh transfer; all other lights yield to this opening.
      b.transfer = null
      b.atRow = false
    }
  }

  function resize() {
    releaseVisitor()
    if (code && qr.inert) zoom.onfinish()
    if (code && width && height) {
      const x = (zoomOrigin.left + zoomOrigin.width / 2) / width * canvas.clientWidth
      const y = (zoomOrigin.top + zoomOrigin.height / 2) / height * canvas.clientHeight
      zoomOrigin = { left: x - 8, top: y - 8, width: 16, height: 16 }
    }
    if (list) savedOffset = swarm.scrollTop
    width = canvas.clientWidth
    height = canvas.clientHeight
    baseline = -topY * unit
    zoneKey = null
    scatter()
    flight.reset(width, height)
    for (const b of insects) b.x = undefined
    arrange()
  }

  function flowerCenter() {
    return { x: (flower.x - left) * unit, y: (flower.y - topY) * unit }
  }

  function roam(b) {
    if (b.type === 'support') return b.pos
    if (group || code) {
      const p = b.retreat
      const age = time - p.start
      const progress = reduced.matches ? 1 : smooth(age / .36)
      // A small, continuous drift around the displaced position.
      const drift = reduced.matches ? 0 : 4 * smooth(age / .9)
      return {
        x: mix(p.x0, p.x, progress) + drift * sin(age + b.phase),
        y: mix(p.y0, p.y, progress) + drift * cos(age * .8 + b.phase)
      }
    }
    return b.pos
  }

  // Measure actual travel in list heights, so touch inertia, wheel input
  // and keyboard scrolling share the same timing even on short screens.
  function sampleScroll(dt) {
    const offset = swarm.scrollTop
    list.travel = (offset - list.offset) / (list.rows * list.spacing)
    list.offset = offset
    const speed = dt > 0 ? Math.abs(list.travel) / dt : 0
    // React immediately to a fling, then ease out between scroll events.
    list.speed = Math.min(24, Math.max(speed, list.speed * Math.exp(-dt / .07)))
  }

  // A row and its roaming light share one canvas sprite. Follow the live
  // destination throughout the curve, including when scrolling reverses.
  function startTransfer(b, target, entering) {
    const distance = Math.hypot(target.x - b.x, target.y - b.y)
    const duration = Math.min(entering ? .54 : .78, .21 + distance / (entering ? 1850 : 1250))
    const bend = Math.min(105, distance * .23)
    // Carry some of the current velocity into a reversal without overshooting
    // the viewport after a fast fling.
    const momentum = Math.min(duration / 3, bend / Math.max(1, Math.hypot(b.vx, b.vy)))
    const inside = (n, limit) => Math.max(6, Math.min(limit - 6, n))
    b.transfer = {
      duration, progress: 0, rate: 1 / duration,
      x: b.x, y: b.y, fade: b.fade, dock: b.dock,
      opacity: b.opacity || 0, distance,
      cx: inside(b.x + b.vx * momentum - (entering ? 0 : bend * .65), width),
      cy: inside(b.y + b.vy * momentum, height),
      arcX: entering ? -bend : bend * sin(b.phase),
      arcY: bend * .65 * cos(b.phase)
    }
    if (b.type === 'support') {
      // Fan out from the blossom, reversing from the current point on a quick toggle.
      const spread = (b.petal - (petals.length - 1) / 2) * Math.min(32, distance * .16)
      if (entering) b.transfer.cx = inside(b.transfer.cx + spread, width)
      b.transfer.arcX = spread
    }
  }

  function moveLight(b, target, visible, dt) {
    const dim = Number(!!(group || code) && !visible)
    const x = b.x, y = b.y
    if (reduced.matches || x === undefined) {
      b.x = target.x
      b.y = target.y
      b.fade = dim
      b.dock = Number(visible)
      b.vx = b.vy = 0
      b.transfer = null
      b.atRow = visible
      b.reordered = false
      return
    }
    if (!group && !code && held === b) return
    const starting = visible !== b.atRow || (visible && b.reordered)
    if (starting) {
      startTransfer(b, target, visible)
      b.atRow = visible
    }
    b.reordered = false
    const path = b.transfer
    if (path) {
      // Aim to dock within the first 40% of a row's time on screen.
      // Integrate progress instead of rescaling elapsed time mid-curve.
      const speed = b.row >= 0 ? list.speed : 0
      const pace = Math.hypot(1 / path.duration, speed * (visible ? 2.5 : 1.5))
      path.rate = Math.max(path.rate, pace)
      let elapsed = starting ? 0 : dt
      if (starting && visible && list.travel) {
        // During a fast swipe the row may already be partway into view.
        const position = (b.row + .5 - list.offset / list.spacing) / list.rows
        const inside = list.travel > 0 ? 1 - position : position
        elapsed = dt * clamp(inside / Math.abs(list.travel))
      }
      path.progress = clamp(path.progress + elapsed * path.rate)
      const t = path.progress
      const u = 1 - t
      const curve = (start, control, end, arc, limit) =>
        u ** 3 * start + 3 * u * u * t * control +
        3 * u * t * t * Math.max(6, Math.min(limit - 6, end + arc)) + t ** 3 * end
      b.x = curve(path.x, path.cx, target.x, path.arcX, width)
      b.y = curve(path.y, path.cy, target.y, path.arcY, height)
      b.fade = mix(path.fade, dim, smooth(t))
      b.dock = mix(path.dock, Number(visible), smooth(t))
      if (t === 1) {
        if (visible && !list.speed) b.popped = time
        b.transfer = null
      }
    } else if (visible) {
      b.x = target.x
      b.y = target.y
    } else {
      const rate = dim ? 17 : b.rest ? 24 : 6
      const step = 1 - Math.exp(-rate * dt)
      b.fade = mix(b.fade, dim, 1 - Math.exp(-6 * dt))
      if (dim && b.dock) b.dock = b.dock < .01 ? 0 : b.dock * Math.exp(-10 * dt)
      if (b !== held || group || code) {
        const bend = dim ? 0 : .32 * sin(b.phase) * step
        b.x += (target.x - x) * step - (target.y - y) * bend
        b.y += (target.y - y) * step + (target.x - x) * bend
        if (!dim && hoverZones.length) skirtPreview(b, x, y, target, dt)
      }
    }
    if (dt > 0) {
      b.vx = (b.x - x) / dt
      b.vy = (b.y - y) / dt
    }
  }

  // Only one departing caption per edge can linger in the scrollport.
  function updateLabel(b, rowY, anchorY, visible) {
    const path = b.transfer
    if (visible) {
      let alpha = 1
      if (path) {
        const remaining = Math.hypot(b.x - list.x, b.y - anchorY)
        const rush = 1 - 1 / (path.rate * path.duration)
        const radius = Math.max(44, mix(Math.min(240, path.distance * .75), path.distance, rush))
        const proximity = smooth(1 - remaining / radius)
        alpha = mix(path.opacity, 1, proximity * mix(smooth(b.dock), 1, rush))
      }
      setLabel(b, alpha, anchorY - rowY)
      return
    }
    const edge = rowY < list.first ? 'above' : 'below'
    if (path && path.opacity && list[edge] === b) {
      const distance = Math.hypot(b.x - path.x, b.y - path.y)
      const fade = smooth(Math.max(distance / 110, path.progress * 2))
      if (fade < 1) {
        setLabel(b, path.opacity * (1 - fade), anchorY - rowY)
        return
      }
    }
    setLabel(b, 0)
  }

  // Prepare the lights and sprites together so their reflections stay in sync.
  const sprites = []
  function updateVisitor(free, dt) {
    const { support, tools } = island
    if (visitorHeld && free) {
      // Pause just this orbit and its timeout, not the flower or other lights.
      support.visitStart += dt
      support.next += dt
    }
    const age = time - support.visitStart
    if (!free || age >= support.visitDuration || petals.some(b => b.dock)) {
      releaseVisitor()
      if (!visitor.hidden) visitor.hidden = true
      return
    }
    const fade = smooth(age / .65) * smooth((support.visitDuration - age) / .9)
    const angle = 6 * PI * age / support.visitDuration + .2 * sin(age * 2)
    const pulse = .68 + .32 * sin((visitorHeld ? time : age) * 3.5)
    // Orbit the fixed stem so bending toward the pointer cannot move the target.
    const radius = Math.min(56 + 6 * sin(age * 1.3), (support.x - tools.x) * .62)
    const dx = fade * radius * sin(angle)
    const dy = -6 + fade * Math.max(22 - support.y, 33 * cos(angle) - 53 + 4 * sin(age * 2.1))
    const opacity = visitorHeld ? .95 : fade * (.65 + .27 * pulse)
    sprites.push({ x: support.x + dx, y: support.y + dy, size: visitorHeld ? 1 : .74,
      color: types.support[1], opacity, pulse, depth: 1, phase: 0, settled: 0 })
    visitor.hidden = opacity < .095
    if (!visitor.hidden) {
      visitor.style.transform = 'translate(-50%, -50%) translate(' + dx + 'px,' + dy + 'px)'
    }
  }

  function updateLights() {
    sprites.length = 0
    const lights = [
      { x: 148, y: -5, r: 55, color: '#78dafa', power: .76 * island.tools.intensity },
      { x: 420, y: 17, r: 55, color: '#ffd070', power: .73 * island.games.intensity },
      { x: 247, y: 31, r: 42, color: '#ffa2c9', power: .63 * island.support.intensity }
    ]
    const dt = Math.min(.08, time - lastPaint)
    lastPaint = time
    const free = !group && !code
    const center = flowerCenter()
    updateVisitor(free, dt)
    flight.advance(dt, free ? held : null, !free)
    if (list) sampleScroll(dt)
    const edgeRoom = list ? list.spacing * .2 : 0
    for (const b of insects) {
      if (b.type === 'support') b.pos = center
      const listed = b.row >= 0
      const row = listed ? b.row - list.offset / list.spacing : -1
      const visible = listed && row > -.5 && row < list.rows - .5
      if (!b.presence && !visible && !b.atRow && !b.transfer && !b.dock && b !== held) {
        // Dormant works remain searchable, but have no invisible hit target.
        if (free && !b.link.hidden) b.link.hidden = true
        const origin = free || b.type === 'support' ? b.pos : b.retreat
        b.x = origin.x
        b.y = origin.y
        b.vx = b.vy = b.wake = b.dock = 0
        b.fade = Number(!free)
        if (listed) setLabel(b, 0)
        continue
      }
      const rowY = listed ? list.first + row * list.spacing : 0
      // Keep the caption and light just inside the mask while they part.
      const anchorY = listed ? Math.max(list.first - edgeRoom,
        Math.min(list.first + (list.rows - 1) * list.spacing + edgeRoom, rowY)) : 0
      if (listed && b.atRow && !visible && !b.reordered) {
        list[row < 0 ? 'above' : 'below'] = b
      }
      let target = visible ? { x: list.x, y: anchorY } : roam(b)
      if (!visible && b.type !== 'support' && b !== held && hoverZones.length) target = avoidPreview(b, target)
      moveLight(b, target, visible, dt)
      if (listed) updateLabel(b, rowY, anchorY, visible)
      const { link, x, y } = b
      const focus = free && held === b
      const attention = free && b.landing?.beacon ? .85 : 0
      b.wake = mix(b.wake, attention, reduced.matches ? 1 : 1 - Math.exp(-dt * 7))
      const close = b.type === 'support' ? smooth(b.dock * 2) :
        Math.max(b.dock, focus ? 1 : b.wake * b.presence)
      const depth = mix(b.depth, 1, close)
      const clock = time * (.95 + .19 * sin(b.phase))
      const wave = .5 + .5 * sin(clock + b.phase + .36 * sin(clock * .43 + b.phase))
      const pulse = reduced.matches ? .72 : wave * wave
      const ambient = (.23 + .77 * depth) * (.29 + .71 * pulse)
      const emission = mix(ambient * b.presence * (1 - .74 * b.fade), .84 + .16 * pulse, close)
      let opacity = emission
      // Keep the wordmark legible, even when a light crosses the letters.
      if (free && !focus && !b.landing) {
        const overWord = smooth((365 * unit + 32 - Math.abs(x - width / 2)) / 45)
        opacity *= 1 - .9 * overWord * smooth((y - baseline + 27) / 40)
      }
      if (free && b.type !== 'support') {
        const hidden = !focus && opacity < .095
        if (link.hidden !== hidden) link.hidden = hidden
        if (!hidden) {
          link.style.transform = 'translate(' + x + 'px,' + y + 'px)'
        }
      }
      if (emission < .015) continue
      const color = b.tints[Math.round(depth * 32)]
      const age = time - b.popped
      const pop = !reduced.matches && age < .65 ? .48 * sin(age * 22) * Math.exp(-age * 6) : 0
      const size = (.32 + .64 * depth) * (1 - .22 * b.fade) * ((b === held ? 1.18 : 1) + pop)
      const radius = (36 + 54 * size) / Math.max(.65, unit)
      if (Math.abs(y - baseline - 42 * unit) < (42 + radius) * unit) {
        lights.push({ x: x / unit + left, y: y / unit + topY, r: radius,
          color, power: emission * size * (.64 + .32 * pulse) })
      }
      if (opacity >= .015) sprites.push({ x, y, size, color, opacity, pulse, depth,
        phase: b.phase, settled: free ? b.rest : 0 })
    }
    return lights
  }

  function paintLights() {
    ctx.save()
    ctx.translate(left, topY)
    ctx.scale(1 / unit, 1 / unit)
    for (const { x, y, size, color, opacity, pulse, depth, phase, settled } of sprites) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(size, size)
      ctx.globalAlpha = opacity
      const r = 19 + 7 * depth + pulse * 8
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
      halo.addColorStop(0, color)
      halo.addColorStop(.2, color + '70')
      halo.addColorStop(.5, color + '22')
      halo.addColorStop(1, color + '00')
      ctx.fillStyle = halo
      ctx.fillRect(-r, -r, 2 * r, 2 * r)
      if (depth > .62) {
        const flutter = .37 * sin(time * 28 + phase) * (1 - settled)
        ctx.globalAlpha = opacity * smooth((depth - .62) / .38)
        leaf(0, -1, -2.47 + flutter + settled * .7, 8 - settled * 3, color + 'bd')
        leaf(0, -1, -1.05 - flutter - settled * .4, 7 - settled * 3, '#f0ffffbb')
        ctx.globalAlpha = opacity
      }
      ctx.beginPath()
      ctx.arc(0, 0, 2.7 + .7 * pulse, 0, PI * 2)
      ctx.fillStyle = '#fffff1'
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
    return sprites
  }
  const api = { resize, close, beforeFrame, updateLights, paint: paintLights, sprites }
  if (localPreview) api.setTestCount = setTestCount
  return api
}
