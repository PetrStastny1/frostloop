/* Shared game situation for all visual directions (design mockups only, not production code).
   Each variant passes a theme with painters; geometry stays the same so directions compare 1:1. */
window.Mock = (() => {
  const params = new URLSearchParams(location.search)
  const screen = params.get('screen') || 'game'
  const W = innerWidth
  const H = innerHeight
  const portrait = H > W

  function rng(seed) {
    let s = seed
    return () => ((s = (s * 16807) % 2147483647) / 2147483647)
  }

  // Normalised layout of the moment we show: a loop has just closed around 7 treasures (x3),
  // the skater exits towards the next cluster, a snowball and cracks threaten, a fish glows under ice.
  function situation(box) {
    const u = (x) => box.x + x * box.w
    const v = (y) => box.y + y * box.h
    const unit = Math.min(box.w, box.h) / 500
    const loopC = { x: u(portrait ? 0.42 : 0.4), y: v(portrait ? 0.42 : 0.46) }
    const r = 78 * unit
    const loop = []
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2
      const wob = 1 + 0.08 * Math.sin(a * 3 + 0.6) + 0.05 * Math.sin(a * 5)
      loop.push({ x: loopC.x + Math.cos(a) * r * wob * 1.12, y: loopC.y + Math.sin(a) * r * wob })
    }
    const clusterItems = (c, kinds, spacing) =>
      kinds.map((k, i) => {
        const a = i * 2.399963
        const d = spacing * unit * 0.62 * Math.sqrt(i + 0.4)
        return { kind: k, x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d }
      })
    const inside = clusterItems(loopC, ['relic', 'coin', 'coin', 'gem', 'coin', 'coin', 'coin'], 30)
    const flying = inside.splice(4, 3)
    const nextC = { x: u(portrait ? 0.66 : 0.72), y: v(portrait ? 0.72 : 0.7) }
    const next = clusterItems(nextC, ['coin', 'coin', 'gem', 'coin', 'coin', 'coin'], 30)
    const far = clusterItems({ x: u(portrait ? 0.26 : 0.16), y: v(portrait ? 0.16 : 0.24) }, ['coin', 'coin', 'coin', 'gem'], 30)
    const skater = { x: loopC.x + r * 1.15, y: loopC.y + r * 0.35, heading: 0.9 }
    const trail = []
    for (let i = 0; i < 22; i++) {
      const t = i / 21
      trail.push({ x: skater.x - Math.cos(skater.heading) * (1 - t) * 90 * unit + Math.sin(t * 3) * 4 * unit, y: skater.y - Math.sin(skater.heading) * (1 - t) * 90 * unit })
    }
    return {
      unit,
      loopC,
      loopR: r,
      loop,
      inside,
      flying,
      next,
      far,
      skater,
      trail,
      crack: [
        { x: nextC.x + 70 * unit, y: nextC.y - 62 * unit },
        { x: u(portrait ? 0.8 : 0.9), y: v(portrait ? 0.3 : 0.22) },
      ],
      snowball: { x: u(portrait ? 0.18 : 0.12), y: v(portrait ? 0.8 : 0.78), r: 17 * unit, dir: -0.6 },
      fish: { x: u(portrait ? 0.74 : 0.58), y: v(portrait ? 0.12 : 0.18), r: 17 * unit, heading: 2.6 },
    }
  }

  function path(ctx, pts, close) {
    ctx.beginPath()
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    if (close) ctx.closePath()
  }

  function star(ctx, x, y, s, rot = 0) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.moveTo(0, -s * 2)
    ctx.lineTo(s * 0.35, 0)
    ctx.lineTo(0, s * 2)
    ctx.lineTo(-s * 0.35, 0)
    ctx.closePath()
    ctx.moveTo(-s * 2, 0)
    ctx.lineTo(0, s * 0.35)
    ctx.lineTo(s * 2, 0)
    ctx.lineTo(0, -s * 0.35)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  function setupCanvas(canvas) {
    const dpr = 2
    canvas.width = W * dpr
    canvas.height = H * dpr
    canvas.style.width = W + 'px'
    canvas.style.height = H + 'px'
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    return ctx
  }

  return { params, screen, W, H, portrait, rng, situation, path, star, setupCanvas }
})()
