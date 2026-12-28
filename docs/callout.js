// Pick a resting place once per hover. All coordinates are in CSS pixels.
function placeCallout(width, height, point, label, ratio, row, avoid) {
  const margin = 14, gap = 16
  const fit = (v, size, limit) => Math.max(margin, Math.min(v, limit - size - margin))
  const rect = (x, y, w, h) => ({ left: x, top: y, right: x + w, bottom: y + h, width: w, height: h })
  const overlap = (a, b) =>
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  const penalty = box => avoid.reduce((sum, area) =>
    sum + overlap(box, area) * area.weight / (box.width * box.height), 0)
  const { x, y } = point
  const w = label.width, h = label.height
  const anchor = rect(x - 25, y - 25, 50, 50)
  let best

  function consider(text, cost, picture = null) {
    if (best && cost >= best.cost) return
    best = { text, picture, cost }
  }

  function candidate(tx, ty) {
    const text = row ? label : rect(fit(tx, w, width), fit(ty, h, height), w, h)
    const dx = Math.max(text.left - x, x - text.right, 0)
    const dy = Math.max(text.top - y, y - text.bottom, 0)
    const distance = Math.hypot(dx, dy)
    if (!row && distance < 32) return
    const cost = row ? 0 : distance + penalty(text) + (text.top > y ? 24 : 0)
    if (!ratio) return consider(text, cost)
    const full = Math.min(row?.qr ? 164 : 232, 172 * ratio, width - 2 * margin)
    // Try the full image first, then a smaller one before covering the scenery.
    for (const scale of [1, .76, .55]) {
      const pw = full * scale, ph = pw / ratio
      if (ph > height - 2 * margin) continue
      function picture(px, py) {
        const box = rect(fit(px, pw, width), fit(py, ph, height), pw, ph)
        if (overlap(box, row || text) || overlap(box, anchor)) return
        const shift = Math.hypot(box.left - px, box.top - py)
        consider(text, cost + penalty(box) + shift + (1 - scale) * 180, box)
      }
      const mid = (text.top + text.bottom - ph) / 2
      if (row || x >= text.left) picture((row || text).left - gap - pw, mid)
      if (row || x <= text.right) picture((row || text).right + gap, mid)
      const center = (text.left + text.right - pw) / 2
      if (row || y >= text.top) picture(center, (row || text).top - gap - ph)
      if (row || y <= text.bottom) picture(center, (row || text).bottom + gap)
    }
    // In very tight spaces keep the title and description readable.
    consider(text, cost + 320)
  }

  if (row) candidate()
  else {
    for (const tx of [x + 54, x - w - 54, x - w / 2]) {
      candidate(tx, y - h / 2)
      for (const offset of [44, 96, 152, 212]) {
        candidate(tx, y - h - offset)
        candidate(tx, y + offset)
      }
    }
  }
  return best || { text: rect(fit(x - w / 2, w, width), margin, w, h) }
}
