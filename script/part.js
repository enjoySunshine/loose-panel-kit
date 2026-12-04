const Module = require("module")
const path = require("path")

const root = path.resolve(__dirname, "..")
const mapped = {
  "@jscad/modeling": path.join(root, "packages/modeling"),
  "@jscad/array-utils": path.join(root, "packages/utils/array-utils"),
  "@jscad/io-utils": path.join(root, "packages/io/io-utils")
}
const resolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, isMain, options) {
  if (Object.prototype.hasOwnProperty.call(mapped, request)) {
    return resolveFilename.call(this, mapped[request], parent, isMain, options)
  }
  return resolveFilename.call(this, request, parent, isMain, options)
}

const modeling = require("../packages/modeling")
const { geom2 } = modeling.geometries
const { cuboid } = modeling.primitives
const { scission } = modeling.booleans

const join = (parts) => {
  const sides = []
  for (const part of parts) {
    for (const side of geom2.toSides(part)) {
      sides.push([[side[0][0], side[0][1]], [side[1][0], side[1][1]]])
    }
  }
  return geom2.create(sides)
}

const show = (name, shape) => {
  const result = scission(shape)
  const list = (Array.isArray(result) ? result : [result]).filter(Boolean)
  list.sort((p, q) => {
    const a = modeling.measurements.measureBoundingBox(p)
    const b = modeling.measurements.measureBoundingBox(q)
    return a[0][0] - b[0][0] || a[0][1] - b[0][1] || a[0][2] - b[0][2]
  })
  console.log(name, list.length)
  for (const piece of list) {
    const area = modeling.measurements.measureArea(piece)
    const volume = modeling.measurements.measureVolume(piece)
    const bounds = modeling.measurements.measureBoundingBox(piece)
    console.log(area, volume, JSON.stringify(bounds))
  }
}

const board = geom2.fromPoints([[0, 0], [10, 0], [10, 4], [0, 4]])
const tab = geom2.fromPoints([[20, 0], [23, 0], [23, 4], [20, 4]])
show("双板", join([board, tab]))

const outer = geom2.fromPoints([[0, 0], [10, 0], [10, 6], [0, 6]])
const hole = geom2.fromPoints([[2, 2], [2, 4], [4, 4], [4, 2]])
show("孔板", join([outer, hole]))

const elbow = geom2.fromPoints([[0, 0], [6, 0], [6, 2], [2, 2], [2, 5], [0, 5]])
show("折板", elbow)

const chip = geom2.fromPoints([[3, 3], [5, 3], [5, 4], [3, 4]])
show("嵌块", join([elbow, chip]))

show("双块", joinCubes())
show("单块", cuboid({ size: [2, 2, 2], center: [0, 0, 0] }))

function joinCubes() {
  const { union } = modeling.booleans
  const left = cuboid({ size: [2, 2, 2], center: [0, 0, 0] })
  const right = cuboid({ size: [2, 2, 2], center: [8, 0, 0] })
  return union(left, right)
}
