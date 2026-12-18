import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CAMERA_PITCH, FOLLOW_BOTTOM, FOLLOW_TOP, NEAR_EDGE, fitCamera, followTarget, Projection } from './camera.ts'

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

test('phone portrait: the lake spans the width and starts under the HUD', () => {
  const fit = fitCamera({ screen: phone, lake: lakeTall, band: { top: 72, bottom: 10, side: 4 }, fov: 20, whole: false })
  const p = fit.base
  const nearLeft = p.toScreen(0, 960)
  const nearRight = p.toScreen(500, 960)
  assert.ok(nearLeft.x >= 4 && nearLeft.x < 30, `left ${nearLeft.x}`)
  assert.ok(nearRight.x <= 386 && nearRight.x > 360, `right ${nearRight.x}`)
  assert.ok(Math.abs(p.toScreen(250, -6).y - 72) < 0.5)
  assert.ok(fit.tzMax > fit.tzMin)
})

test('touch follow keeps the skater a little above the middle while the lake allows it', () => {
  const fit = fitCamera({ screen: phone, lake: lakeTall, band: { top: 118, bottom: 10, side: 4 }, fov: 20, whole: false })
  for (const at of [{ x: 250, y: 500 }, { x: 80, y: 650 }, { x: 420, y: 560 }]) {
    let tz = fit.tzMin
    for (let i = 0; i < 4; i++) tz = followTarget(fit, tz, at)
    const y = fit.base.withTarget(tz).toScreen(at.x, at.y).y
    assert.ok(y >= phone.height * FOLLOW_TOP - 0.5 && y <= phone.height * FOLLOW_BOTTOM + 0.5, `skater at ${(y / phone.height).toFixed(2)}`)
  }
  // At the near edge the camera stops with the shore at NEAR_EDGE: the thumb zone stays below the lake.
  const edge = fit.base.withTarget(fit.tzMax).toScreen(250, 966).y
  assert.ok(Math.abs(edge - phone.height * NEAR_EDGE) < 1, `near shore at ${(edge / phone.height).toFixed(2)}`)
})

test('touch follow keeps the skater above the thumb and the camera within its range', () => {
  const fit = fitCamera({ screen: phone, lake: lakeTall, band: { top: 72, bottom: 10, side: 4 }, fov: 20, whole: false, followBottom: 0.58, nearEdge: 0.58 })
  const low = { x: 250, y: 940 }
  const tz = followTarget(fit, fit.tzMin, low)
  const y = fit.base.withTarget(tz).toScreen(low.x, low.y).y
  assert.ok(y <= phone.height * 0.58 + 0.5, `skater at ${y}`)
  // Back at the far side the camera returns to its resting place.
  assert.equal(followTarget(fit, tz, { x: 250, y: 20 }), fit.tzMin)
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
  assert.equal(followTarget(fit, fit.tzMin, { x: 900, y: 480 }), fit.tzMin)
})
