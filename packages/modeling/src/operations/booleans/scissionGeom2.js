const geom2 = require('../../geometries/geom2')
const poly2 = require('../../geometries/poly2')
const { area } = require('../../maths/utils')

/**
 * Scission (divide) the given 2D geometry into the component pieces.
 *
 * The sides of a geom2 define one or more closed outlines. Following the same
 * outline hierarchy used by the extrusions (see assignHoles):
 *
 * - outlines with a positive signed area are the outer boundaries of pieces;
 * - outlines with a negative signed area are holes;
 * - a hole is attached to the smallest outer boundary that contains one of
 *   its points.
 *
 * Separate outer boundaries are always returned as separate pieces, even when
 * the bounding box of one outline sits inside the bounding box of a concave
 * piece (for example a small block resting in the notch of an L shaped part).
 * Only a clockwise loop that is actually enclosed by an outer boundary is
 * treated as a hole and kept with that piece.
 *
 * @param {geom2} geometry - the 2D geometry to divide
 * @returns {Array<geom2>} list of pieces
 * @alias module:modeling/booleans/scissionGeom2
 *
 * @example
 * let pieces = scissionGeom2(geometry)
 */
const scissionGeom2 = (geometry) => {
  const outlines = geom2.toOutlines(geometry)
  if (outlines.length === 0) return []

  // each outline keeps its ordered points and signed area
  const loops = outlines.map((points) => ({
    points,
    signedArea: area(points)
  }))

  // counter-clockwise loops are outer boundaries, clockwise loops are holes
  const solidIndexes = []
  const holeIndexes = []
  loops.forEach((loop, index) => {
    if (loop.signedArea < 0) {
      holeIndexes.push(index)
    } else {
      solidIndexes.push(index)
    }
  })

  // build one piece per outer boundary
  const pieces = solidIndexes.map((solidIndex) => ({
    solid: loops[solidIndex],
    holes: []
  }))
  const pieceBySolidIndex = new Map(solidIndexes.map((solidIndex, i) => [solidIndex, pieces[i]]))

  // attach each hole to the innermost outer boundary containing it
  holeIndexes.forEach((holeIndex) => {
    const hole = loops[holeIndex]
    const containingSolidIndexes = solidIndexes
      .filter((solidIndex) => poly2.arePointsInside([hole.points[0]], { vertices: loops[solidIndex].points }))
      .sort((a, b) => loops[a].signedArea - loops[b].signedArea)

    if (containingSolidIndexes.length > 0) {
      pieceBySolidIndex.get(containingSolidIndexes[0]).holes.push(hole)
    } else {
      // an unclaimed loop (e.g. a standalone part drawn clockwise) stays its own piece
      pieces.push({ solid: hole, holes: [] })
    }
  })

  const newGeometries = pieces.map((piece) => {
    const outlinesOfPiece = [piece.solid.points].concat(piece.holes.map((hole) => hole.points))
    const sides = []
    outlinesOfPiece.forEach((points) => {
      for (let i = 0; i < points.length; i++) {
        const start = points[i]
        const end = points[(i + 1) % points.length]
        sides.push([start, end])
      }
    })
    return geom2.create(sides)
  })

  // return pieces ordered from left to right (then bottom to top)
  newGeometries.sort((a, b) => {
    const ap = geom2.toPoints(a)
    const bp = geom2.toPoints(b)
    const aminX = ap.reduce((min, p) => Math.min(min, p[0]), Infinity)
    const bminX = bp.reduce((min, p) => Math.min(min, p[0]), Infinity)
    if (aminX !== bminX) return aminX - bminX
    const aminY = ap.reduce((min, p) => Math.min(min, p[1]), Infinity)
    const bminY = bp.reduce((min, p) => Math.min(min, p[1]), Infinity)
    return aminY - bminY
  })

  return newGeometries
}

module.exports = scissionGeom2
