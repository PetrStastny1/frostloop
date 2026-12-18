import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANCHOR, CAMERA_PITCH, FAR_EDGE, NEAR_EDGE, fitCamera, followTarget, Projection } from './camera.ts'

const phone = { width: 390, height: 844 }
const lakeTall = { width: 500, height: 960 }

test('a point on the ice maps to the screen and back', () => {
  const p = new Projection({ tx: 0, tz: 40, distance: 3500, pitch: CAMERA_PITCH, fov: 20 }, phone, lakeTall)
  for (const [x, y] of [[0, 0], [250, 480], [500, 960], [120, 800]]) {
    const s = p.toScreen(x, y)
    const back = p.toWorld(s.x, s.y)!
    assert.ok(Math.abs(back.x - x) < 1e-6 && Math.abs(back.y - y) < 1e-6, `${x},${y} -> ${back.x},${back.y}`)
  }
})

test('the far side of the lake is higher on screen and smaller than the near side', () => {
  const p = new Projection({ tx: 0, tz: 0, distance: 3500, pitch: CAMERA_PITCH, fov: 20 }, phone, lakeTall)
  const far = p.toScreen(250, 0)
  const near = p.toScreen(250, 960)
  assert.ok(far.y < near.y)
  assert.ok(far.scale < near.scale)
  // Something standing on the ice rises on screen.
  assert.ok(p.toScreen(250, 480, 40).y < p.toScreen(250, 480).y)
})

test('phone portrait at zoom 1: the lake spans the width', () => {
  const fit = fitCamera({ screen: phone, lake: lakeTall, band: { top: 72, bottom: 10, side: 4 }, fov: 20, whole: false, zoom: 1 })
  // The width fit is made with the lake centred under the camera.
  const p = fit.base.withTarget(0, 0)
  const nearLeft = p.toScreen(0, 960)
  const nearRight = p.toScreen(500, 960)
  assert.ok(nearLeft.x >= 4 && nearLeft.x < 30, `left ${nearLeft.x}`)
  assert.ok(nearRight.x <= 386 && nearRight.x > 360, `right ${nearRight.x}`)
  assert.ok(fit.tzMax > fit.tzMin)
})

test('touch: the camera holds the skater at the anchor, so a still finger stays ahead of him', () => {
  const fit = fitCamera({ screen: phone, lake: lakeTall, band: { top: 118, bottom: 10, side: 4 }, fov: 20, whole: false })
  for (const at of [{ x: 250, y: 500 }, { x: 160, y: 650 }, { x: 330, y: 420 }]) {
    const t = followTarget(fit, at)
    const s = fit.base.withTarget(t.tz, t.tx).toScreen(at.x, at.y)
    assert.ok(Math.abs(s.x - phone.width / 2) < 0.5 && Math.abs(s.y - phone.height * ANCHOR) < 0.5, `skater at ${s.x.toFixed(1)}, ${s.y.toFixed(1)}`)
  }
  // Closer than the full-width fit: the lake is wider than the screen, so the camera follows sideways too.
  assert.ok(fit.txMax > 0 && fit.txMin === -fit.txMax)
})

test('touch: at the lake edges the camera stops, the near shore at NEAR_EDGE and little shore at the sides', () => {
  const fit = fitCamera({ screen: phone, lake: lakeTall, band: { top: 118, bottom: 10, side: 4 }, fov: 20, whole: false })
  const t = followTarget(fit, { x: 0, y: 960 })
  const p = fit.base.withTarget(t.tz, t.tx)
  const edge = p.toScreen(250, 966).y
  assert.ok(Math.abs(edge - phone.height * NEAR_EDGE) < 1, `near shore at ${(edge / phone.height).toFixed(2)}`)
  const mid = followTarget(fit, { x: 0, y: 500 })
  const side = fit.base.withTarget(mid.tz, mid.tx).toScreen(-6, 500).x
  assert.ok(Math.abs(side - phone.width * 0.22) < 1, `left shore to ${(side / phone.width).toFixed(2)}`)
  // The far end: the far shore comes down to FAR_EDGE, leaving room above for a finger.
  const far = followTarget(fit, { x: 250, y: 0 })
  assert.equal(far.tz, fit.tzMin)
  assert.ok(Math.abs(fit.base.withTarget(far.tz, far.tx).toScreen(250, -6).y - phone.height * FAR_EDGE) < 0.5)
})

test('desktop: the whole lake fits and the camera holds still', () => {
  const screen = { width: 1366, height: 768 }
  const lake = { width: 960, height: 500 }
  const fit = fitCamera({ screen, lake, band: { top: 72, bottom: 12, side: 12 }, fov: 20, whole: true })
  assert.equal(fit.tzMin, fit.tzMax)
  const p = fit.base
  for (const [x, y] of [[0, 0], [960, 0], [0, 500], [960, 500]]) {
    const s = p.toScreen(x, y)
    assert.ok(s.x >= 11 && s.x <= screen.width - 11 && s.y >= 71 && s.y <= screen.height - 11, `${x},${y} at ${s.x},${s.y}`)
  }
  assert.deepEqual(followTarget(fit, { x: 900, y: 480 }), { tx: 0, tz: fit.tzMin })
})
