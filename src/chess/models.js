import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export const palettes = {
  'Royal Walnut': ['#dbb789', '#77412b', '#402421'],
  'Marble Classic': ['#f4efde', '#63758b', '#2b3548'],
  'Emerald Luxury': ['#ecdab5', '#216356', '#113737'],
}
function grain(stone) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d'),
    im = ctx.createImageData(512, 512)
  let seed = 493
  for (let i = 0; i < 512 * 512; i++) {
    seed = (seed * 16807) % 2147483647
    const x = i % 512,
      y = i >> 9,
      u = y + 5 * Math.sin(x / 90 + y / 18) + 2 * Math.cos(x / 43 + y / 23)
    const q = stone
      ? Math.sin((u + x * 0.7) / 29 + Math.sin(u / 9) * 0.3) ** 18
      : Math.sin(u * 0.91) * 0.31 + Math.sin(u * 0.19) * 0.42
    const v = 235 - q * 21 + (seed / 2147483647) * 12
    im.data.set([v, v, v, 255], 4 * i)
  }
  ctx.putImageData(im, 0, 0)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
export function studio(scene, renderer, options) {
  const [light, dark, frame] = palettes[options.theme] || palettes['Royal Walnut']
  const low = options.quality === 'low',
    shadow = options.shadow && !low
  renderer.shadowMap.enabled = shadow
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.92
  const env = new RoomEnvironment(),
    generator = new T.PMREMGenerator(renderer)
  const environment = generator.fromScene(env, 0.045)
  env.dispose()
  generator.dispose()
  scene.environment = environment.texture
  scene.environmentIntensity = 0.48
  const key = new T.DirectionalLight(0xffedd4, 2.05)
  key.position.set(-4, 9, 4)
  key.castShadow = shadow
  key.shadow.mapSize.setScalar(options.quality === 'high' ? 2048 : 1024)
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 24 })
  key.shadow.bias = -0.0003
  key.shadow.normalBias = 0.015
  const rim = new T.DirectionalLight(0xffe0b7, 1.95)
  rim.position.set(3, 4, -6)
  scene.add(key, rim, new T.HemisphereLight(0xd4e8ff, 0x9a6150, 0.47))
  const map = grain(options.theme === 'Marble Classic')
  const mat = (color, props = {}) => new T.MeshStandardMaterial({ color, roughness: 0.38, ...props })
  const wood = (color) => mat(color, { map, bumpMap: map, bumpScale: 0.003, roughnessMap: map })
  const gold = mat(0xe4b363, { metalness: 0.78, roughness: 0.29 })
  function add(parent, geometry, material, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = shadow
    parent.add(m)
    return m
  }
  const board = new T.Group()
  scene.add(board)
  for (const [w, h, y, color] of [
    [8.94, 0.18, -0.29, frame],
    [8.86, 0.04, -0.187, null],
    [8.9, 0.17, -0.09, frame],
    [8.11, 0.025, -0.013, null],
  ]) {
    add(board, new RoundedBoxGeometry(w, h, w, 3, 0.05), color ? wood(color) : gold, 0, y)
  }
  const tile = new T.BoxGeometry(1, 0.025, 1),
    tiles = [wood(dark), wood(light)]
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) add(board, tile, tiles[(r + f) % 2], f - 3.5, -0.01, 3.5 - r)
  add(board, new T.BoxGeometry(40, 0.05, 40), mat(0x06131c, { roughness: 0.92 }), 0, -0.41)
  const labels = new T.Group()
  scene.add(labels)
  for (let i = 0; i < 8; i++)
    for (const file of [true, false]) {
      const cv = document.createElement('canvas')
      cv.width = cv.height = 96
      const c = cv.getContext('2d')
      c.fillStyle = '#ffdc99'
      c.font = 'bold 77px Georgia'
      c.textAlign = 'center'
      c.fillText(file ? 'abcdefgh'[i] : i + 1, 48, 72)
      const texture = new T.CanvasTexture(cv)
      texture.colorSpace = T.SRGBColorSpace
      const m = add(
        labels,
        new T.PlaneGeometry(0.29, 0.29),
        new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
        file ? i - 3.5 : -4.24,
        0.01,
        file ? 4.24 : 3.5 - i,
      )
      m.castShadow = false
      m.rotation.x = -Math.PI / 2
    }
  const prototypes = {}
  function piece(type, color) {
    const id = color + type
    if (prototypes[id]) return prototypes[id].clone()
    const g = new T.Group(),
      pale = color === 'w'
    const ivory = options.pieces === 'stone'
    const surface = mat(pale ? (ivory ? 0xe6ebee : 0xf3cb97) : ivory ? 0x1c344c : 0x372323, {
      roughness: ivory ? 0.4 : 0.28,
      metalness: 0.08,
    })
    const lathe = (points, material = surface) =>
      add(
        g,
        new T.LatheGeometry(
          points.map((v) => new T.Vector2(...v)),
          low ? 28 : 56,
        ),
        material,
      )
    const orb = (x, y, z, r, m = surface) => add(g, new T.SphereGeometry(r, 24, 16), m, x, y, z)
    const box = (x, y, z, w, h, d) => add(g, new RoundedBoxGeometry(w, h, d, 2, 0.012), surface, x, y, z)
    const ring = (y, r, t, m = surface) => {
      const o = add(g, new T.TorusGeometry(r, t, 8, 40), m, 0, y)
      o.rotation.x = Math.PI / 2
    }
    const size = { p: 0.79, n: 0.94, r: 0.96, b: 0.93, q: 0.98, k: 1 }[type]
    lathe(
      [
        [0, 0],
        [0.31, 0],
        [0.356, 0.015],
        [0.379, 0.043],
        [0.38, 0.081],
        [0.362, 0.107],
        [0.333, 0.119],
        [0.328, 0.14],
        [0.35, 0.162],
        [0.348, 0.19],
        [0.302, 0.225],
        [0.286, 0.25],
        [0.264, 0.265],
        [0, 0.265],
      ].map(([r, y]) => [r * size, y]),
    )
    ring(0.114, 0.336 * size, 0.012, gold)
    const neck = { p: 0.487, n: 0.33, b: 0.836, r: 0.72, q: 1.025, k: 1.093 }[type]
    const a = type === 'r' ? 0.237 : type === 'n' ? 0.245 : 0.138
    const path = new T.SplineCurve(
      [
        [0.275 * size, 0.24],
        [0.256 * size, 0.28],
        [a * 1.09, 0.29 + (neck - 0.29) * 0.45],
        [a, neck - 0.03],
        [a + 0.03, neck],
      ].map((v) => new T.Vector2(...v)),
    )
    lathe([
      ...path.getPoints(20).map((v) => [v.x, v.y]),
      [a + 0.08, neck + 0.025],
      [a + 0.08, neck + 0.061],
      [a + 0.04, neck + 0.085],
      [0, neck + 0.085],
    ])
    ring(neck + 0.045, a + 0.066, 0.025)
    if (type === 'p') orb(0, 0.698, 0, 0.177)
    if (type === 'k') {
      lathe([
        [0, 1.15],
        [0.17, 1.15],
        [0.178, 1.22],
        [0.24, 1.37],
        [0.23, 1.41],
        [0.17, 1.45],
        [0, 1.47],
      ])
      ring(1.25, 0.19, 0.018, gold)
      box(0, 1.58, 0, 0.079, 0.29, 0.085)
      box(0, 1.614, 0, 0.242, 0.071, 0.085)
    }
    if (type === 'q') {
      lathe([
        [0, 1.1],
        [0.15, 1.1],
        [0.225, 1.27],
        [0.185, 1.3],
        [0, 1.34],
      ])
      ring(1.17, 0.18, 0.014, gold)
      for (let i = 0; i < 9; i++) {
        const t = (i * Math.PI * 2) / 9,
          x = Math.cos(t),
          z = Math.sin(t)
        const spike = add(
          g,
          new T.CylinderGeometry(0.018, 0.077, 0.2, 14),
          surface,
          x * 0.224,
          1.305,
          z * 0.224,
        )
        spike.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(x * 0.38, 1, z * 0.38).normalize(),
        )
        orb(x * 0.256, 1.4, z * 0.256, 0.036)
      }
      orb(0, 1.41, 0, 0.088)
    }
    if (type === 'b') {
      lathe([
        [0, 0.89],
        [0.13, 0.9],
        [0.19, 0.97],
        [0.199, 1.05],
        [0.168, 1.13],
        [0.096, 1.225],
        [0.046, 1.267],
        [0, 1.29],
      ])
      orb(0, 1.302, 0, 0.053)
      for (const sign of [-1, 1]) {
        const slit = add(
          g,
          new T.BoxGeometry(0.032, 0.235, 0.126),
          mat(pale ? 0x62402a : 0xb99056),
          0.051,
          1.149,
          0.123 * sign,
        )
        slit.rotation.z = -0.61
      }
    }
    if (type === 'r') {
      lathe([
        [0, 0.773],
        [0.289, 0.773],
        [0.302, 0.821],
        [0.302, 0.914],
        [0.191, 0.914],
        [0.191, 0.861],
        [0, 0.861],
      ])
      for (let i = 0; i < 6; i++) {
        const tooth = new T.Shape()
        tooth.absarc(0, 0, 0.299, 0, 0.665, false)
        tooth.absarc(0, 0, 0.188, 0.665, 0, true)
        tooth.closePath()
        const mesh = add(
          g,
          new T.ExtrudeGeometry(tooth, {
            depth: 0.138,
            bevelSize: 0.004,
            bevelThickness: 0.006,
            bevelSegments: 2,
          }),
          surface,
          0,
          0.912,
        )
        mesh.rotation.order = 'YXZ'
        mesh.rotation.y = (i * Math.PI) / 3
        mesh.rotation.x = -Math.PI / 2
      }
      ring(0.815, 0.293, 0.014, gold)
    }
    if (type === 'n') {
      const shape = new T.Shape()
      shape.moveTo(-0.217, 0.366)
      shape.bezierCurveTo(-0.32, 0.6, -0.345, 1.03, 0.013, 1.15)
      shape.lineTo(0.13, 1.115)
      shape.lineTo(0.21, 1.02)
      shape.lineTo(0.384, 0.852)
      shape.lineTo(0.37, 0.773)
      shape.lineTo(0.295, 0.74)
      shape.lineTo(0.129, 0.821)
      shape.quadraticCurveTo(-0.03, 0.84, 0.035, 0.69)
      shape.lineTo(0.239, 0.4)
      shape.closePath()
      add(
        g,
        new T.ExtrudeGeometry(shape, {
          depth: 0.154,
          bevelSegments: 4,
          bevelThickness: 0.076,
          bevelSize: 0.034,
        }),
        surface,
        0,
        0,
        -0.077,
      )
      for (const d of [-1, 1]) {
        orb(0.14, 1.008, d * 0.153, 0.03, gold)
        orb(0.343, 0.838, d * 0.133, 0.021, gold)
        const ear = orb(0.074, 1.156, d * 0.088, 0.048)
        ear.scale.y = 2
        ear.rotation.z = -0.18
        for (let j = 0; j < 8; j++) {
          const hair = orb(-0.064 - 0.24 * Math.sin(0.22 * j), 1.088 - 0.075 * j, d * 0.09, 0.054)
          hair.scale.y = 1.8
          hair.rotation.z = -0.68
        }
      }
      g.rotation.y = pale ? 0.28 : Math.PI + 0.28
    }
    // Flatten each material into one mesh shared by all pieces of this type.
    const batches = new Map()
    for (const mesh of g.children) {
      mesh.updateMatrix()
      const geom = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      geom.applyMatrix4(mesh.matrix)
      if (!batches.has(mesh.material)) batches.set(mesh.material, [])
      batches.get(mesh.material).push(geom)
      mesh.geometry.dispose()
    }
    g.clear()
    for (const [material, geometries] of batches) {
      add(g, mergeGeometries(geometries), material)
      geometries.forEach((geometry) => geometry.dispose())
    }
    prototypes[id] = g
    return g.clone()
  }
  return {
    piece,
    labels,
    dispose() {
      const resources = new Set()
      for (const root of [scene, ...Object.values(prototypes)])
        root.traverse((m) => {
          if (m.geometry) resources.add(m.geometry)
          if (m.material) {
            resources.add(m.material)
            if (m.material.map) resources.add(m.material.map)
          }
        })
      resources.forEach((v) => v.dispose())
      environment.dispose()
      key.shadow.dispose()
    },
  }
}
