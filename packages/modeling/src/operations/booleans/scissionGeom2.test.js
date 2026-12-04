const test = require('ava')

const { geom2 } = require('../../geometries')
const { cuboid } = require('../../primitives')
const { measureArea, measureBoundingBox, measureVolume } = require('../../measurements')

const { scission, union } = require('./index')

// concatenate the sides of several 2D geometries into one geometry,
// mirroring the "parts imported on one drawing" setup of script/part.js
const joinParts = (parts) => {
  const sides = []
  parts.forEach((part) => {
    geom2.toSides(part).forEach((side) => {
      sides.push([[side[0][0], side[0][1]], [side[1][0], side[1][1]]])
    })
  })
  return geom2.create(sides)
}

const boundsOf = (piece) => JSON.stringify(measureBoundingBox(piece))

test('scissionGeom2: two disjoint plates on one drawing split into two pieces', (t) => {
  const board = geom2.fromPoints([[0, 0], [10, 0], [10, 4], [0, 4]])
  const tab = geom2.fromPoints([[20, 0], [23, 0], [23, 4], [20, 4]])

  const pieces = scission(joinParts([board, tab]))

  t.is(pieces.length, 2)
  t.is(measureArea(pieces[0]), 40)
  t.is(measureArea(pieces[1]), 12)
  t.is(boundsOf(pieces[0]), '[[0,0,0],[10,4,0]]')
  t.is(boundsOf(pieces[1]), '[[20,0,0],[23,4,0]]')
})

test('scissionGeom2: a plate with a hole stays one piece with the hole area retained', (t) => {
  const outer = geom2.fromPoints([[0, 0], [10, 0], [10, 6], [0, 6]])
  const hole = geom2.fromPoints([[2, 2], [2, 4], [4, 4], [4, 2]])

  const pieces = scission(joinParts([outer, hole]))

  t.is(pieces.length, 1)
  t.is(measureArea(pieces[0]), 56)
  t.is(boundsOf(pieces[0]), '[[0,0,0],[10,6,0]]')
})

test('scissionGeom2: a concave L plate remains a single piece', (t) => {
  const elbow = geom2.fromPoints([[0, 0], [6, 0], [6, 2], [2, 2], [2, 5], [0, 5]])

  const pieces = scission(elbow)

  t.is(pieces.length, 1)
  t.is(measureArea(pieces[0]), 18)
  t.is(boundsOf(pieces[0]), '[[0,0,0],[6,5,0]]')
})

test('scissionGeom2: a small block in the notch of the L splits despite its box being contained', (t) => {
  const elbow = geom2.fromPoints([[0, 0], [6, 0], [6, 2], [2, 2], [2, 5], [0, 5]])
  const chip = geom2.fromPoints([[3, 3], [5, 3], [5, 4], [3, 4]])

  const pieces = scission(joinParts([elbow, chip]))

  t.is(pieces.length, 2)
  t.is(measureArea(pieces[0]), 18)
  t.is(boundsOf(pieces[0]), '[[0,0,0],[6,5,0]]')
  t.is(measureArea(pieces[1]), 2)
  t.is(boundsOf(pieces[1]), '[[3,3,0],[5,4,0]]')
})

test('scission: geom3 pieces keep their exact measurements', (t) => {
  const left = cuboid({ size: [2, 2, 2], center: [0, 0, 0] })
  const right = cuboid({ size: [2, 2, 2], center: [8, 0, 0] })

  const cubes = scission(union(left, right))
  t.is(cubes.length, 2)
  t.is(measureArea(cubes[0]), 24)
  t.is(measureVolume(cubes[0]), 7.999999999999999)
  t.is(boundsOf(cubes[0]), '[[-1,-1,-1],[1,1,1]]')
  t.is(boundsOf(cubes[1]), '[[7,-1,-1],[9,1,1]]')

  const single = scission(cuboid({ size: [2, 2, 2], center: [0, 0, 0] }))
  t.is(single.length, 1)
  t.is(measureArea(single[0]), 24)
  t.is(measureVolume(single[0]), 7.999999999999999)
  t.is(boundsOf(single[0]), '[[-1,-1,-1],[1,1,1]]')
})

test('scissionGeom2: an empty geometry produces no pieces', (t) => {
  const pieces = scission(geom2.create())
  t.deepEqual(pieces, [])
})
