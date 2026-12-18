import assert from 'node:assert/strict'
import { test } from 'node:test'
import { circleTouchesPolygon, distanceToSegment, pointInPolygon, polygonArea, segmentIntersection } from './geometry.ts'

test('crossing segments meet at their common point', () => {
  assert.deepEqual(segmentIntersection({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 }), { x: 5, y: 5 })
})

test('parallel and separate segments do not intersect', () => {
  assert.equal(segmentIntersection({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 1 }, { x: 10, y: 1 }), null)
  assert.equal(segmentIntersection({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 5, y: 0 }, { x: 6, y: -3 }), null)
})

test('point in polygon handles concave shapes', () => {
  const shape = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 5, y: 4 },
    { x: 0, y: 10 },
  ]
  assert.equal(pointInPolygon({ x: 2, y: 2 }, shape), true)
  assert.equal(pointInPolygon({ x: 5, y: 8 }, shape), false)
  assert.equal(pointInPolygon({ x: 12, y: 2 }, shape), false)
})

test('distance to segment clamps to the endpoints', () => {
  assert.equal(distanceToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 }), 3)
  assert.equal(distanceToSegment({ x: 13, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 }), 5)
})

test('polygon area of a square', () => {
  assert.equal(polygonArea([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }]), 16)
})

test('a circle touches a polygon when its centre is inside or its edge reaches the outline', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ]
  assert.equal(circleTouchesPolygon({ x: 5, y: 5 }, 1, square), true)
  assert.equal(circleTouchesPolygon({ x: 13, y: 5 }, 4, square), true)
  assert.equal(circleTouchesPolygon({ x: 15, y: 5 }, 4, square), false)
})
