import * as T from 'three'
import { studio, palettes } from './models.js'
import { Chess } from './rules.js'
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const pos = (s) => new T.Vector3(s.charCodeAt(0) - 100.5, 0.005, 4.5 - Number(s[1]))
const square = (x, z) =>
  x >= -4 && x < 4 && z >= -4 && z < 4 ? 'abcdefgh'[Math.floor(x + 4)] + (4 - Math.floor(z)) : null
export function createBoard(host, options, onSquare, onFallback) {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-label', 'Bàn cờ. Chọn quân và ô đích hoặc kéo thả.')
  host.replaceChildren(canvas)
  const flat = options.flat
  let renderer, studio3, scene, cam, ctx, pieces, markers, ray, plane
  if (flat) ctx = canvas.getContext('2d')
  else {
    const context = canvas.getContext('webgl2', { antialias: options.quality !== 'low', alpha: false })
    if (!context) {
      onFallback()
      return
    }
    renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, options.quality === 'high' ? 2 : options.quality === 'low' ? 1 : 1.5),
    )
    scene = new T.Scene()
    const quality =
      options.quality === 'auto'
        ? (navigator.hardwareConcurrency || 4) <= 4 || innerWidth < 600
          ? 'low'
          : 'normal'
        : options.quality
    studio3 = studio(scene, renderer, { ...options, quality })
    cam = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80)
    pieces = new T.Group()
    markers = new T.Group()
    scene.add(pieces, markers)
    ray = new T.Raycaster()
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
    canvas.onwebglcontextlost = (e) => {
      e.preventDefault()
      onFallback()
    }
  }
  let intro = 0,
    state,
    angle = 0,
    zoom = 1,
    pitch = 60,
    frame = 0,
    drag,
    hover,
    anim = [],
    side = false,
    span = 9.18
  const pointers = new Map(),
    resources = new Map()
  const reduced = () => options.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches
  function reset() {
    cancelAnimationFrame(intro)
    zoom = 1
    angle = 0
    pitch = { top: 89, cinema: 48, free: 57 }[options.camera] || (innerWidth < 700 ? 69 : 60)
    camera()
  }
  function camera() {
    if (flat) return draw()
    const a = angle + (side ? Math.PI : 0),
      p = (pitch * Math.PI) / 180
    cam.position.set(Math.sin(a) * Math.cos(p) * 20, Math.sin(p) * 20, Math.cos(a) * Math.cos(p) * 20)
    cam.lookAt(0, 0, 0)
    const ratio = canvas.clientWidth / Math.max(1, canvas.clientHeight),
      extent = Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))
    const h = Math.max((9.14 * extent) / ratio, 9.14 * extent * Math.sin(p) + 1.22 * Math.cos(p)) / zoom / 2
    cam.left = -h * ratio
    cam.right = h * ratio
    cam.top = h
    cam.bottom = -h
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    studio3.labels.visible = options.coords
    for (const m of studio3.labels.children) {
      const flips = Math.cos(a) < 0
      if (m.userData.home === undefined) m.userData.home = m.position.clone()
      m.position.copy(m.userData.home)
      if (flips) {
        if (Math.abs(m.position.z) > 4) m.position.z *= -1
        else m.position.x *= -1
      }
      m.quaternion.copy(cam.quaternion)
    }
    draw()
  }
  function draw() {
    if (!state || document.hidden) return
    if (!flat) {
      renderer.render(scene, cam)
      return
    }
    const { men, marks } = state,
      n = canvas.width,
      u = n / span
    ctx.fillStyle = '#142332'
    ctx.fillRect(0, 0, n, n)
    const xy = (s) => {
      const p = pos(s)
      return [p.x, p.z].map((v) => n / 2 + v * (side ? -u : u))
    }
    for (let i = 0; i < 64; i++) {
      const s = 'abcdefgh'[i % 8] + (1 + (i >> 3)),
        [x, y] = xy(s)
      ctx.fillStyle = palettes[options.theme][((i % 8) + (i >> 3)) % 2]
      ctx.fillRect(x - u / 2, y - u / 2, u + 1, u + 1)
      if (marks[s]) {
        ctx.fillStyle = marks[s] + '99'
        ctx.fillRect(x - u / 2, y - u / 2, u, u)
      }
      if (options.coords) {
        ctx.fillStyle = '#edc992'
        ctx.textAlign = 'center'
        ctx.font = 'bold ' + u * 0.23 + 'px Arial'
        if (i >> 3 === (side ? 7 : 0)) ctx.fillText(s[0], x, n - u * 0.21)
        if (i % 8 === (side ? 7 : 0)) ctx.fillText(s[1], u * 0.26, y + u * 0.07)
      }
    }
    for (const m of men) {
      const [x, y] = xy(m.square)
      ctx.fillStyle = m.color === 'w' ? '#fff6da' : '#121820'
      ctx.strokeStyle = m.color === 'w' ? '#1e1512' : '#fff1ce'
      ctx.font = u * 0.8 + 'px Segoe UI Symbol'
      ctx.lineWidth = u * 0.022
      const glyph = String.fromCodePoint(9818 + 'kqrbnp'.indexOf(m.type))
      ctx.textAlign = 'center'
      ctx.strokeText(glyph, x, y + u * 0.28)
      ctx.fillText(glyph, x, y + u * 0.28)
    }
  }
  function mark(s, color, dot) {
    const id = color + dot
    if (!resources.has(id)) {
      const geom = dot
        ? new T.CircleGeometry(0.124, 24)
        : color === '#f46149'
          ? new T.RingGeometry(0.385, 0.49, 32)
          : new T.PlaneGeometry(0.984, 0.984)
      const mat = new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: dot ? 0.95 : 0.55,
        depthWrite: false,
      })
      resources.set(id, new T.Mesh(geom, mat))
    }
    const m = resources.get(id).clone()
    m.rotation.x = -Math.PI / 2
    m.position.copy(pos(s))
    m.position.y = 0.013
    markers.add(m)
  }
  function update(fen, flip, selected, targets, last, hint) {
    const c = new Chess(fen),
      men = c.board().flat().filter(Boolean),
      marks = {}
    if (last && options.last) {
      marks[last.from] = '#c9ac32'
      marks[last.to] = '#ffd84f'
    }
    if (selected) marks[selected] = '#33d6c4'
    if (options.legal) targets.forEach((s) => (marks[s] = c.get(s) ? '#f46149' : '#2cba93'))
    if (c.inCheck()) marks[c.findPiece({ type: 'k', color: c.turn() })[0]] = '#f03c42'
    if (hint) {
      marks[hint.slice(0, 2)] = '#38afe9'
      marks[hint.slice(2, 4)] = '#38afe9'
    }

    const previous = state?.men
    const moved =
      last && state?.fen !== fen && state?.men.some((m) => m.square === last.from && m.color !== c.turn())
    state = { fen, men, marks }
    side = flip
    if (flat) return draw()
    pieces.clear()
    markers.clear()
    hover = null
    anim = []
    for (const p of men) {
      const m = studio3.piece(p.type, p.color)
      m.position.copy(pos(p.square))
      if (selected === p.square) m.position.y += 0.085
      m.userData.square = p.square
      pieces.add(m)
      if (moved && !reduced()) {
        let from = p.square === last.to ? last.from : null
        if (
          p.type === 'r' &&
          last.san.startsWith('O-O') &&
          p.square[1] === last.to[1] &&
          p.square[0] === (last.to[0] === 'c' ? 'd' : 'f')
        )
          from = (p.square[0] === 'd' ? 'a' : 'h') + p.square[1]
        if (from) anim.push({ m, from: pos(from), to: m.position.clone(), knight: p.type === 'n' })
      }
    }
    if (moved && !reduced() && last.captured) {
      const taken =
        previous.find((p) => p.color === c.turn() && p.square === last.to) ||
        previous.find((p) => p.color === c.turn() && p.square === last.to[0] + last.from[1])
      if (taken) {
        const m = studio3.piece(taken.type, taken.color)
        m.position.copy(pos(taken.square))
        pieces.add(m)
        anim.push({ m, capture: true })
      }
    }
    for (const [s, color] of Object.entries(marks)) mark(s, color, color === '#2cba93')
    cancelAnimationFrame(frame)
    const start = performance.now()
    function step(t) {
      const k = clamp((t - start) / options.speed, 0, 1)
      for (const { m, from, to, knight, capture } of anim) {
        if (capture) {
          m.scale.setScalar(Math.max(0, 1 - 1.65 * k))
          if (k >= 1) pieces.remove(m)
          continue
        }
        m.position.lerpVectors(from, to, k * k * (3 - 2 * k))
        m.position.y += Math.sin(Math.PI * k) * (knight ? 0.72 : 0.13)
      }
      draw()
      if (k < 1 && anim.length) frame = requestAnimationFrame(step)
    }
    camera()
    if (anim.length) step(start)
  }
  function pick(e, hit = false) {
    const rect = canvas.getBoundingClientRect(),
      x = (e.clientX - rect.left) / rect.width - 0.5,
      y = (e.clientY - rect.top) / rect.height - 0.5
    if (flat) return { s: square(x * span * (side ? -1 : 1), y * span * (side ? -1 : 1)) }
    ray.setFromCamera({ x: x * 2, y: -y * 2 }, cam)
    const p = ray.ray.intersectPlane(plane, new T.Vector3())
    if (hit) {
      const cell = p && square(p.x, p.z)
      const onCell = pieces.children.find((m) => m.userData.square === cell)
      if (onCell || state.marks[cell] === '#2cba93') return { s: cell, m: onCell, p }
      let m = ray.intersectObjects(pieces.children, true)[0]?.object
      while (m && !m.userData.square) m = m.parent
      if (m) return { s: m.userData.square, m, p }
    }
    return { s: p && square(p.x, p.z), p }
  }
  const distance = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  function highlight(s) {
    if (flat || s === hover) return
    hover = s
    const old = markers.getObjectByName('hover')
    if (old) markers.remove(old)
    if (s) {
      mark(s, '#49aaca', false)
      markers.children.at(-1).name = 'hover'
    }
    draw()
  }
  canvas.onpointerleave = () => highlight(null)
  function clearDrag() {
    highlight(null)
    if (drag?.m) drag.m.position.copy(pos(drag.s))
    drag = null
    draw()
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    if (!state) return
    cancelAnimationFrame(intro)
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    if (pointers.size > 1) {
      clearDrag()
      return
    }
    drag = { ...pick(e, true), x: e.clientX, y: e.clientY, right: e.button === 2 }
  }
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'mouse' && state && !flat) highlight(pick(e).s)
      return
    }
    const before = pointers.size === 2 ? distance() : 0,
      old = pointers.get(e.pointerId)
    pointers.set(e.pointerId, e)
    if (before && !options.lock && !flat) {
      zoom = clamp((zoom * distance()) / before, 0.72, 1.6)
      camera()
      return
    }
    if (!drag) return
    if (drag.right) {
      if (!options.lock && !flat) {
        angle += (e.clientX - old.clientX) * 0.012
        pitch = clamp(pitch + (e.clientY - old.clientY) * 0.3, 38, 89)
        camera()
      }
      return
    }
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true
    if (drag.moved && drag.m) {
      const { p, s } = pick(e)
      highlight(s)
      if (p) {
        drag.m.position.copy(p)
        drag.m.position.y = 0.16
        draw()
      }
    }
  }
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    const d = drag
    clearDrag()
    if (d && !d.right && d.s) onSquare(d.s, d.moved ? pick(e).s : undefined)
  }
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId)
    clearDrag()
  }
  canvas.onwheel = (e) => {
    if (!flat && !options.lock) {
      e.preventDefault()
      zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 0.72, 1.6)
      camera()
    }
  }
  const ro = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    if (flat) {
      canvas.width = canvas.height = Math.min(w, h) * 2
      canvas.style.width = canvas.style.height = Math.min(w, h) + 'px'
      canvas.style.margin = 'auto'
    } else renderer.setSize(w, h, false)
    camera()
  })
  ro.observe(host)
  reset()
  if (!flat && !reduced()) {
    const start = performance.now()
    function ease(t) {
      const k = clamp((t - start) / 920, 0, 1)
      zoom = 1 - 0.18 * (1 - k) ** 3
      camera()
      if (k < 1) intro = requestAnimationFrame(ease)
    }
    intro = requestAnimationFrame(ease)
  }
  document.addEventListener('visibilitychange', draw)
  return {
    update,
    reset,
    dispose() {
      document.removeEventListener('visibilitychange', draw)
      ro.disconnect()
      cancelAnimationFrame(intro)
      cancelAnimationFrame(frame)
      canvas.onwebglcontextlost = null
      studio3?.dispose()
      resources.forEach((m) => {
        m.geometry.dispose()
        m.material.dispose()
      })
      renderer?.dispose()
      renderer?.forceContextLoss()
      canvas.remove()
    },
  }
}
