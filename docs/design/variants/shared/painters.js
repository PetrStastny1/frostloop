/* Painters shared by the directions; T is the active theme, ctx the 2D context. */
(() => {
let ctx, T
window.Paint = { use(c, theme) { ctx = c; T = theme } }
const PM = Mock
function coin(x, y, r, glow = 1) {
  ctx.save()
  ctx.globalCompositeOperation = T.haloBlend
  const halo = ctx.createRadialGradient(x, y, r * .5, x, y, r * 2.6)
  halo.addColorStop(0, T.coinHalo ? T.coinHalo(glow) : `rgba(255, 190, 70, ${0.28 * glow})`); halo.addColorStop(1, 'rgba(255,190,70,0)')
  ctx.fillStyle = halo; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6)
  ctx.restore()
  ctx.fillStyle = T.shadow; ctx.beginPath(); ctx.ellipse(x + 2, y + 4, r, r * .8, 0, 0, 7); ctx.fill()
  const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r)
  g.addColorStop(0, '#fffbe0'); g.addColorStop(.32, '#ffd86b'); g.addColorStop(.78, '#d99222'); g.addColorStop(1, '#7d4c0b')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
  ctx.strokeStyle = 'rgba(255, 240, 190, .7)'; ctx.lineWidth = r * .1; ctx.beginPath(); ctx.arc(x, y, r * .62, 0, 7); ctx.stroke()
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.translate(x - r * .2, y); ctx.rotate(.55); ctx.fillRect(-r * .16, -r * 2, r * .3, r * 4); ctx.restore()
}

function gem(x, y, r) {
  ctx.save(); ctx.globalCompositeOperation = T.haloBlend
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6); halo.addColorStop(0, T.gemHalo || 'rgba(110, 210, 255, .3)'); halo.addColorStop(1, 'rgba(110,210,255,0)')
  ctx.fillStyle = halo; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); ctx.restore()
  ctx.save(); ctx.translate(x, y)
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#e6fdff'); g.addColorStop(.45, '#58c9ff'); g.addColorStop(1, '#5137d8')
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-r * .55, -r); ctx.lineTo(r * .55, -r); ctx.lineTo(r, -r * .25); ctx.lineTo(0, r * 1.05); ctx.lineTo(-r, -r * .25); ctx.closePath(); ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.moveTo(-r * .55, -r); ctx.lineTo(r * .55, -r); ctx.lineTo(r * .3, -r * .25); ctx.lineTo(-r * .3, -r * .25); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = 'rgba(235,252,255,.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-r, -r * .25); ctx.lineTo(r, -r * .25); ctx.moveTo(-r * .3, -r * .25); ctx.lineTo(0, r * 1.05); ctx.lineTo(r * .3, -r * .25); ctx.stroke()
  ctx.restore()
}

function relic(x, y, r) {
  // A brass compass frozen in a block of clear ice.
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.18)
  const s = r * 1.25
  ctx.fillStyle = T.shadow; ctx.fillRect(-s + 3, -s + 5, s * 2, s * 2)
  ctx.save(); ctx.globalCompositeOperation = T.haloBlend
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4); halo.addColorStop(0, T.relicHalo); halo.addColorStop(1, 'rgba(255,200,110,0)')
  ctx.fillStyle = halo; ctx.fillRect(-s * 3, -s * 3, s * 6, s * 6); ctx.restore()
  const brass = ctx.createRadialGradient(-s * .3, -s * .3, 1, 0, 0, s * .8); brass.addColorStop(0, '#fff1c2'); brass.addColorStop(.5, '#e0a63e'); brass.addColorStop(1, '#7a4a10')
  ctx.fillStyle = brass; ctx.beginPath(); ctx.arc(0, 0, s * .72, 0, 7); ctx.fill()
  ctx.fillStyle = '#10223a'; ctx.beginPath(); ctx.arc(0, 0, s * .52, 0, 7); ctx.fill()
  ctx.fillStyle = '#ff7a5c'; ctx.beginPath(); ctx.moveTo(0, -s * .45); ctx.lineTo(s * .1, 0); ctx.lineTo(-s * .1, 0); ctx.fill()
  ctx.fillStyle = '#e8f2ff'; ctx.beginPath(); ctx.moveTo(0, s * .45); ctx.lineTo(s * .1, 0); ctx.lineTo(-s * .1, 0); ctx.fill()
  const ice = ctx.createLinearGradient(-s, -s, s, s); ice.addColorStop(0, 'rgba(220, 245, 255, .45)'); ice.addColorStop(.5, 'rgba(160, 220, 255, .12)'); ice.addColorStop(1, 'rgba(200, 235, 255, .3)')
  ctx.fillStyle = ice; ctx.strokeStyle = 'rgba(230, 250, 255, .75)'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.roundRect(-s, -s, s * 2, s * 2, s * .3); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-s * .7, -s * .78); ctx.lineTo(s * .2, -s * .78); ctx.stroke()
  ctx.restore()
}

function item(it, unit, scale = 1) {
  const r = 12 * unit * scale
  if (it.kind === 'coin') coin(it.x, it.y, r)
  else if (it.kind === 'gem') gem(it.x, it.y, r * 1.05)
  else relic(it.x, it.y, r)
}

function crack(c, unit) {
  ctx.save(); ctx.translate(c.x, c.y)
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 40 * unit); g.addColorStop(0, T.crackHalo); g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 40 * unit, 0, 7); ctx.fill()
  const rand = PM.rng(Math.round(c.x * 7))
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const arms = []
  for (let a = 0; a < 7; a++) { const ang = (a / 7) * 6.28 + rand() * .5, len = (16 + rand() * 20) * unit; arms.push([ang, len]) }
  for (const [stroke, w, d] of [[T.crackDark, 3.4, 0], [T.crackEdge, 1, -1]]) {
    ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.beginPath()
    for (const [ang, len] of arms) { const mx = Math.cos(ang + .25) * len * .5, my = Math.sin(ang + .25) * len * .5
      ctx.moveTo(d, d); ctx.lineTo(mx + d, my + d); ctx.lineTo(Math.cos(ang) * len + d, Math.sin(ang) * len + d); ctx.moveTo(mx + d, my + d); ctx.lineTo(mx + Math.cos(ang + 1) * len * .35 + d, my + Math.sin(ang + 1) * len * .35 + d) }
    ctx.stroke()
  }
  ctx.restore()
}

function skater(s, unit, color = '#ff6b4a') {
  ctx.save(); ctx.translate(s.x, s.y)
  ctx.fillStyle = T.shadow; ctx.beginPath(); ctx.ellipse(4 * unit, 6 * unit, 20 * unit, 14 * unit, 0, 0, 7); ctx.fill()
  ctx.rotate(s.heading + Math.PI / 2); ctx.scale(unit * 1.7, unit * 1.7)
  ctx.strokeStyle = '#e6eef6'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'
  for (const x of [-4.5, 4.5]) { ctx.beginPath(); ctx.moveTo(x, -9); ctx.lineTo(x + 1, 9); ctx.stroke() }
  ctx.fillStyle = '#22354b'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 11, sd * 2, 3.4, 6, sd * .35, 0, 7); ctx.fill() }
  const coat = ctx.createLinearGradient(-10, -8, 10, 8); coat.addColorStop(0, '#4d6b8c'); coat.addColorStop(1, '#14233a')
  ctx.fillStyle = coat; ctx.beginPath(); ctx.ellipse(0, 1, 10, 8, 0, 0, 7); ctx.fill()
  ctx.strokeStyle = 'rgba(160, 230, 255, .55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 1, 10, 8, 0, -2.6, -.6); ctx.stroke()
  ctx.fillStyle = '#f2ede6'; ctx.beginPath(); ctx.arc(0, -2, 5.6, 0, 7); ctx.fill()
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -3.2, 2.4, 0, 7); ctx.fill()
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-2, 5); ctx.quadraticCurveTo(-6, 14, -3, 22); ctx.stroke()
  ctx.restore()
}

function snowball(b, unit) {
  ctx.save()
  ctx.strokeStyle = T.streak; ctx.lineCap = 'round'
  for (let i = 0; i < 4; i++) { ctx.lineWidth = 2; ctx.beginPath(); const off = (i - 1.5) * 6 * unit; ctx.moveTo(b.x - Math.cos(b.dir) * b.r * 1.2 - Math.sin(b.dir) * off, b.y - Math.sin(b.dir) * b.r * 1.2 + Math.cos(b.dir) * off); ctx.lineTo(b.x - Math.cos(b.dir) * b.r * (3 + i % 2) - Math.sin(b.dir) * off, b.y - Math.sin(b.dir) * b.r * (3 + i % 2) + Math.cos(b.dir) * off); ctx.stroke() }
  ctx.fillStyle = T.shadow; ctx.beginPath(); ctx.ellipse(b.x + 5, b.y + 7, b.r, b.r * .75, 0, 0, 7); ctx.fill()
  const g = ctx.createRadialGradient(b.x - b.r * .4, b.y - b.r * .45, b.r * .1, b.x, b.y, b.r); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#d3e4f3'); g.addColorStop(1, '#7c98b6')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill()
  ctx.restore()
}

function fish(f) {
  ctx.save(); ctx.globalCompositeOperation = T.haloBlend
  const h = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 3.2); h.addColorStop(0, 'rgba(255, 180, 60, .4)'); h.addColorStop(1, 'rgba(255,180,60,0)')
  ctx.fillStyle = h; ctx.fillRect(f.x - f.r * 4, f.y - f.r * 4, f.r * 8, f.r * 8); ctx.restore()
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.heading); ctx.globalAlpha = .82
  const r = f.r
  ctx.fillStyle = '#e8891c'; ctx.beginPath(); ctx.moveTo(-r * .8, 0); ctx.lineTo(-r * 1.5, -r * .5); ctx.lineTo(-r * 1.35, 0); ctx.lineTo(-r * 1.5, r * .5); ctx.fill()
  const g = ctx.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#ffb238'); g.addColorStop(.6, '#ffe08a'); g.addColorStop(1, '#fff6d8')
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .45, 0, 0, 7); ctx.fill()
  ctx.restore()
}

function trail(points, color, unit) {
  ctx.save(); ctx.globalCompositeOperation = T.glowBlend; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  for (const [w, a, c] of T.trailLayers(color)) {
    ctx.strokeStyle = c; ctx.lineWidth = w * unit
    for (let i = 1; i < points.length; i++) { ctx.globalAlpha = a * (0.2 + 0.8 * i / points.length); ctx.beginPath(); ctx.moveTo(points[i - 1].x, points[i - 1].y); ctx.lineTo(points[i].x, points[i].y); ctx.stroke() }
  }
  ctx.restore()
}

function closedLoop(s, strength = 1) {
  const { loop, loopC, loopR, unit } = s
  ctx.save()
  PM.path(ctx, loop, true)
  const fill = ctx.createRadialGradient(loopC.x, loopC.y, loopR * .1, loopC.x, loopC.y, loopR * 1.2)
  fill.addColorStop(0, T.loopFill0(strength)); fill.addColorStop(1, T.loopFill1(strength))
  ctx.globalCompositeOperation = T.glowBlend; ctx.fillStyle = fill; ctx.fill()
  ctx.shadowColor = T.loopGlow; ctx.shadowBlur = 26 * unit
  ctx.strokeStyle = T.loopStroke; ctx.lineWidth = 9 * unit; ctx.lineJoin = 'round'; ctx.stroke()
  ctx.shadowBlur = 0; ctx.strokeStyle = T.loopCore; ctx.lineWidth = 2.6 * unit; ctx.stroke()
  // Shockwave ring.
  ctx.strokeStyle = T.ring; ctx.lineWidth = 2 * unit; ctx.beginPath(); ctx.arc(loopC.x, loopC.y, loopR * 1.55, 0, 7); ctx.stroke()
  ctx.strokeStyle = T.ring2; ctx.lineWidth = 6 * unit; ctx.beginPath(); ctx.arc(loopC.x, loopC.y, loopR * 1.45, 0, 7); ctx.stroke()
  ctx.restore()
  // Sparks.
  const rand = PM.rng(77)
  ctx.save(); ctx.globalCompositeOperation = T.glowBlend
  for (let i = 0; i < 26; i++) { const a = rand() * 6.28, d = loopR * (0.9 + rand() * .7); ctx.fillStyle = i % 3 ? T.spark : T.spark2; ctx.globalAlpha = .4 + rand() * .6; PM.star(ctx, loopC.x + Math.cos(a) * d, loopC.y + Math.sin(a) * d, (1.2 + rand() * 2.2) * unit, rand()) }
  ctx.restore()
}

function popup(text, x, y, size, color) {
  ctx.save(); ctx.font = `800 ${size}px ui-rounded, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'; ctx.lineWidth = size * .16; ctx.strokeStyle = T.popStroke; ctx.strokeText(text, x, y)
  ctx.shadowColor = T.popGlow; ctx.shadowBlur = size * .5
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2); g.addColorStop(0, T.popTop); g.addColorStop(1, color)
  ctx.fillStyle = g; ctx.fillText(text, x, y); ctx.restore()
}

function flyers(s, target) {
  s.flying.forEach((it, i) => {
    const t = 0.25 + i * 0.22
    const mid = { x: (it.x + target.x) / 2 - 40, y: Math.min(it.y, target.y) - 60 }
    const p = (tt) => ({ x: (1 - tt) ** 2 * it.x + 2 * (1 - tt) * tt * mid.x + tt * tt * target.x, y: (1 - tt) ** 2 * it.y + 2 * (1 - tt) * tt * mid.y + tt * tt * target.y })
    ctx.save(); ctx.globalCompositeOperation = T.glowBlend; ctx.lineCap = 'round'
    for (let k = 0; k < 8; k++) { const a = p(Math.max(0, t - 0.03 * (k + 1))), b = p(Math.max(0, t - 0.03 * k)); ctx.strokeStyle = T.flyTrail(0.5 - k * 0.06); ctx.lineWidth = (8 - k * .8) * s.unit; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke() }
    ctx.restore()
    const q = p(t); item({ kind: it.kind, x: q.x, y: q.y }, s.unit, 1.15 - t * .3)
  })
}

function snow(seed) {
  const rand = PM.rng(seed)
  for (let i = 0; i < 60; i++) { const r = .5 + rand() * 1.8; ctx.globalAlpha = (.2 + r * .18) * T.snowAlpha; ctx.fillStyle = T.snowColor; ctx.beginPath(); ctx.arc(rand() * Mock.W, rand() * Mock.H, r, 0, 7); ctx.fill() }
  ctx.globalAlpha = 1
}


Object.assign(window.Paint, { coin, gem, relic, item, crack, skater, snowball, fish, trail, closedLoop, popup, flyers, snow })
})()
