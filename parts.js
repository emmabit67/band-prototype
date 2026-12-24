/* The watch, part by part. All sizes are in millimetres. Each part is built round its own centre;
   `home` is how far that centre sits from the middle of the case, towards the front. */
const PARTS = (() => {
  const M = (color, roughness, metalness = 0, more) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...more })
  const plastic = M(0x1b1c1f, .42), gloss = M(0x0b0c0e, .34, 0, { clearcoat: .35, clearcoatRoughness: .2, specularIntensity: .55 }), steel = M(0xd4d6da, .2, 1), tin = M(0xb9bdc3, .34, 1)
  const gold = M(0xe0b04a, .3, 1), black = M(0x101113, .6), board = M(0x14233f, .42, 0, { clearcoat: .5 }), green = M(0x1f6b3f, .45, 0, { clearcoat: .4 })
  const white = M(0xeceae4, .5), red = M(0xb3261e, .5), blue = M(0x2450a8, .5), mark = M(0xc9ccd1, .5)

  const add = (g, geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m }
  // A shape turned round the front-to-back axis, with each corner slightly rounded so that it catches the light
  const turned = (points, round = .25, closed = true) => {
    const out = [], n = points.length
    points.forEach((p, i) => {
      if (!closed && (i === 0 || i === n - 1)) return out.push(new THREE.Vector2(...p))
      for (const q of [points[(i + n - 1) % n], points[(i + 1) % n]]) {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]), f = Math.min(round, d / 3) / d
        out.push(new THREE.Vector2(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f))
      }
    })
    if (closed) out.push(out[0].clone())
    return new THREE.LatheGeometry(out, 128).rotateX(Math.PI / 2)
  }
  const disc = (r, h, round = .2) => turned([[0, -h / 2], [r, -h / 2], [r, h / 2], [0, h / 2]], round, false)
  const block = (w, h, d, r = .5, b = .12) => {
    const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; r = Math.max(.01, r - b)
    s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
    return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, b - d / 2)
  }
  const wire = (points, r, material, g) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 40, r, 8), material)
  const print = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w * 40; c.height = h * 40
    const x = c.getContext('2d'); x.scale(40, 40); x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x)
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
    return [new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })]
  }
  const words = (color, size, ...lines) => x => { x.fillStyle = color; x.font = `600 ${size}px Geist, Arial, sans-serif`; lines.forEach(([t, px, py]) => x.fillText(t, px, py)) }

  const sideways = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))
  function button () {
    const g = new THREE.Group()
    add(g, turned([[0, -.6], [17.9, -.6], [17.9, 0], [16.9, .1], [16.9, .55], [16.4, .6]], .12, false), gloss)
    const dome = []; for (let i = 0; i <= 48; i++) { const r = 16.45 * (1 - i / 48); dome.push(new THREE.Vector2(r, .6 + .5 * (1 - (r / 16.45) ** 2))) }
    add(g, new THREE.LatheGeometry(dome, 128).rotateX(Math.PI / 2), gloss)
    add(g, new THREE.TorusGeometry(10.5, .28, 12, 128), plastic, 0, 0, .93)
    add(g, new THREE.SphereGeometry(1.5, 32, 16).scale(1, 1, .35), plastic, 0, 0, 1.15)
    return g
  }
  function casing () {
    const g = new THREE.Group(), z = -.7                                 // middle of the case, seen from the middle of the watch
    add(g, turned([[18, -5.35], [21, -5.35], [21, 3.6], [20.5, 5.4], [19.4, 6.75], [17.5, 6.75], [17.1, 6.3], [17.1, 5.1], [18, 4.7]], .22), plastic, 0, 0, z * -1 - 1.4)
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0, a = i * Math.PI / 30, m = add(g, new THREE.BoxGeometry(big ? .5 : .22, big ? 1.35 : .85, .06), mark, Math.sin(a) * 18.45, Math.cos(a) * 18.45, 6.07)
      m.rotation.z = -a; m.castShadow = false
    }
    const lug = new THREE.Shape().moveTo(16, 3.2).lineTo(20.6, 3).quadraticCurveTo(25.6, 1.4, 26, -3.4).quadraticCurveTo(26, -5, 24.4, -5).lineTo(16, -5)
    const lugs = new THREE.ExtrudeGeometry(lug, { depth: 2.6, bevelSize: .3, bevelThickness: .3, bevelSegments: 3, curveSegments: 16 }).applyMatrix4(sideways)
    for (const x of [-14.3, 11.7]) for (const turn of [0, Math.PI]) { const m = add(g, lugs, plastic, turn ? x + 2.6 : x, 0, -.7); m.rotation.z = turn }
    for (const y of [-23.6, 23.6]) add(g, new THREE.CylinderGeometry(.75, .75, 23, 16).rotateZ(Math.PI / 2), steel, 0, y, -2.9)
    // charging port in the side
    add(g, new THREE.CylinderGeometry(21.05, 21.05, 5.2, 32, 1, true, -.27, .54).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), black, 0, 0, 1.25)
    add(g, block(9, 3.2, 1, 1.6).applyMatrix4(sideways), steel, -20.75, 0, 1.25)
    add(g, block(7.9, 2.1, 1.1, 1.05).applyMatrix4(sideways), black, -20.78, 0, 1.25)
    return g
  }
  function pushSwitch () {
    const g = new THREE.Group()
    add(g, block(12, 12, .8, 1), green, 0, 0, -1)
    add(g, block(6, 6, 1.5, .4), tin, 0, 0, .15); add(g, disc(1.7, .7), black, 0, 0, 1.1)
    for (const x of [-2.2, 2.2]) for (const y of [-2.2, 2.2]) add(g, disc(.45, .2, .05), black, x, y, .95)
    for (const x of [-3.6, 3.6]) for (const y of [-2.2, 2.2]) add(g, block(1.4, .8, .3, .1, .04), tin, x, y, -.5)
    for (const y of [-4.8, 4.8]) add(g, disc(.8, .1, .02), gold, 0, y, -.58)
    return g
  }
  function mainBoard () {
    const g = new THREE.Group()
    add(g, block(21, 17.8, 1, 1.4), board, 0, 0, -1)
    for (let i = 0; i < 7; i++) for (const y of [-7.9, 7.9]) add(g, block(1.5, 1.5, 1.06, .7, .03), gold, -7.6 + i * 2.54, y, -1)
    add(g, block(10.4, 11.6, 1.6, .5), tin, 1.6, 0, .3)
    add(g, ...print(10, 11, words('#33363c', 1.35, ['XIAO', 5, 4.6], ['nRF52840', 5, 6.6])), 1.6, 0, 1.13)
    add(g, block(9, 3.2, 7.4, 1.6).applyMatrix4(sideways), steel, -8.1, 0, 1.1)
    add(g, block(7.9, 2.1, .3, 1.05).applyMatrix4(sideways), black, -11.75, 0, 1.1)
    add(g, block(1.7, 6.4, 1, .2), white, 8.9, 0, 0)
    for (const [x, y, w, h, m] of [[-3.2, 6, 1.6, .9, black], [-3.4, -6, 1.6, .9, black], [7.9, 5.4, 1.1, .6, tin], [7.9, -5.4, 1.1, .6, tin], [-6, 6.1, 1.2, 1.2, white], [-6, -6.1, 1.2, 1.2, white]]) add(g, block(w, h, .6, .1, .05), m, x, y, -.2)
    return g
  }
  function motor () {
    const g = new THREE.Group()
    add(g, disc(5, 2.7, .3), steel); add(g, new THREE.TorusGeometry(3.7, .1, 8, 64), tin, 0, 0, 1.36); add(g, disc(.7, .2, .05), tin, 0, 0, 1.4)
    wire([[-.6, -4.6, -.6], [-.7, -7, -.4], [-1.8, -9, .2], [-1.4, -11.5, .1]], .32, red, g); wire([[.6, -4.6, -.6], [.7, -7, -.4], [1.6, -9, -.2], [1.2, -11.5, .1]], .32, blue, g)
    return g
  }
  function battery () {
    const g = new THREE.Group()
    add(g, block(27, 20, 4, 1.4, .6), M(0xc6cad0, .3, .75)); add(g, block(3.4, 20.1, 4.06, 1.2, .5), M(0xd98a1c, .35, .1), -11.8)
    add(g, ...print(20, 14, words('#24272c', 2.5, ['3.7 V', 10, 5], ['150 mAh', 10, 8.6])), 2, 0, 2.02)
    wire([[-13.4, 3, 0], [-15, 3.2, .2], [-16.4, 6, .4], [-16, 10.5, .6]], .42, red, g); wire([[-13.4, 1, 0], [-15.6, 1, .2], [-17.6, 5, .2], [-17.4, 10.5, .4]], .42, black, g)
    return g
  }
  function back () {
    const g = new THREE.Group()
    add(g, turned([[0, -.7], [19.2, -.7], [21, .2], [21, .7], [0, .7]], .3, false), plastic)
    add(g, turned([[17.2, .6], [17.9, .6], [17.9, 1.2], [17.2, 1.2]], .1), M(0x5b6068, .8))
    for (const x of [-6, 6]) for (const y of [-14.5, 14.5]) {
      add(g, disc(1.9, .3, .1), steel, x, y, -.72); add(g, disc(.95, 5, .1), steel, x, y, 2.6)
      for (const r of [0, Math.PI / 2]) add(g, new THREE.BoxGeometry(2.1, .42, .1), black, x, y, -.88).rotation.z = r + .4
    }
    return g
  }

  // ---- cloth ----
  function cloth () {
    const n = 16, c = document.createElement('canvas'); c.width = c.height = 256
    const x = c.getContext('2d'), s = 256 / n; x.fillStyle = '#1b1b1d'; x.fillRect(0, 0, 256, 256)
    for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) {                       // a twill: each row steps to the side, and turns back halfway
      const step = (j < n / 2 ? j : n - j) % 4, px = i * s + step * s / 4, v = 96 + ((i * 7 + j * 13) % 5 + 5) % 5 * 7
      const grad = x.createLinearGradient(0, j * s, 0, (j + 1) * s); grad.addColorStop(0, '#222'); grad.addColorStop(.45, `rgb(${v},${v},${v + 3})`); grad.addColorStop(1, '#1c1c1e')
      x.fillStyle = grad; x.beginPath(); x.ellipse(px + s / 2, j * s + s / 2, s * .52, s * .4, .5, 0, 7); x.fill()
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16
    const map = t.clone(); map.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({ map, bumpMap: t, bumpScale: 1.6, roughness: .95, color: 0x77787d })
  }
  function ribbon (at, from, to, width, thick, steps) {                               // at(t) gives [y, z, how far to push outwards]
    const edge = [], q = thick / 2, w = width / 2, pos = [], uv = [], index = []
    for (const [cx, a0] of [[w - q, -90], [-(w - q), 90]]) for (let a = 0; a <= 180; a += 30) { const r = (a0 + a) * Math.PI / 180; edge.push([cx + q * Math.cos(r), q * Math.sin(r)]) }
    edge.push(edge[0]); let length = 0, last
    for (let i = 0; i <= steps; i++) {
      const t = from + (to - from) * i / steps, [y, z, push] = at(t), [y1, z1] = at(Math.min(1, t + .002)), [y0, z0] = at(Math.max(0, t - .002))
      const d = Math.hypot(y1 - y0, z1 - z0), ny = -(z1 - z0) / d, nz = (y1 - y0) / d, side = ny * y + nz * (z + 25) > 0 ? 1 : -1
      if (last) length += Math.hypot(y - last[0], z - last[1]); last = [y, z]
      let round = 0
      edge.forEach(([ex, en], k) => {
        if (k) round += Math.hypot(ex - edge[k - 1][0], en - edge[k - 1][1])
        const off = side * (en + push); pos.push(ex, y + ny * off, z + nz * off); uv.push(round / 7, length / 7)
      })
    }
    const m = edge.length
    for (let i = 0; i < steps; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; index.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals()
    return g
  }
  function strap () {
    const g = new THREE.Group(), mat = cloth(); mat.side = THREE.DoubleSide
    const path = new THREE.CatmullRomCurve3([[23.6, -2.9], [27.6, -7.5], [31, -17], [30, -31], [22, -43], [8, -49], [-8, -49], [-22, -43], [-30, -31], [-31, -17], [-27.6, -7.5], [-23.6, -2.9]].map(([y, z]) => new THREE.Vector3(0, y, z)))
    path.arcLengthDivisions = 600
    const p = t => { const v = path.getPointAt(Math.min(1, Math.max(0, t))); return [v.y, v.z] }
    add(g, ribbon(t => [...p(t), 0], 0, 1, 21.6, 1.7, 260), mat, 0, 0, 25)
    const A = .4, B = .9, loops = 9                                                    // the outer layer, sewn down between the loops
    add(g, ribbon(t => { const f = (t - A) / (B - A); return [...p(t), 1.75 + 1.05 * Math.abs(Math.sin(f * loops * Math.PI)) ** .6] }, A, B, 21.6, 1.3, 330), mat, 0, 0, 25)
    // the short piece that folds back round the hook
    add(g, ribbon(t => [...p(t), t > .34 ? 2.6 : 1.9], .2, .397, 21.6, 1.7, 90), mat, 0, 0, 25)
    const out = (m, t, off, tilt = 0) => { const [y, z] = p(t), [y1, z1] = p(t + .004), a = Math.atan2(z1 - z, y1 - y); m.position.set(0, y - Math.sin(a) * off, z + Math.cos(a) * off + 25); m.rotation.x = a + tilt }
    for (const t of [.212, .222, .232]) out(add(g, block(20, .5, .4, .2, .05), black), t, 2.75)
    for (const y of [-23.6, 23.6]) add(g, new THREE.CylinderGeometry(1.7, 1.7, 21.6, 24).rotateZ(Math.PI / 2), mat, 0, y, 22.1)   // the ends go round the bars of the case
    // steel hook: a rounded frame that goes round the cloth
    const W = 12.6, L = 5.4
    const ring = []
    for (const [cx, cy, a0] of [[W - 2, L - 2, 0], [-W + 2, L - 2, 90], [-W + 2, -L + 2, 180], [W - 2, -L + 2, 270]]) for (let d = 0; d <= 90; d += 15) { const r = (a0 + d) * Math.PI / 180; ring.push(new THREE.Vector3(cx + 2 * Math.cos(r), cy + 2 * Math.sin(r), 0)) }
    const hook = add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true, 'centripetal'), 200, .85, 14, true), steel)
    out(hook, .4, 3.1, .26)
    return g
  }
  function cable () {
    const g = new THREE.Group()
    add(g, block(8.3, 2.4, 6, 1.2).applyMatrix4(sideways), steel, -23, 0, 0)
    add(g, block(11.4, 6, 17, 2.4, .5).applyMatrix4(sideways), white, -33, 0, 0)
    wire([[-41, 0, 0], [-52, 0, 0], [-68, -6, 0], [-80, -26, 0], [-84, -60, 0]], 1.6, white, g)
    return g
  }

  const list = [
    { id: 'press-face', name: 'Press face', called: 'A soft one-piece button', build: button, home: 5.65, w: 34, h: 34, d: 2,
      does: 'This is the whole front of the watch. Press it twice within 2 seconds to send an SOS. The raised ring and dot let you find it by touch in the dark.',
      facts: [['Size', '34 mm across, 1.2 mm thick'], ['Made of', 'Soft rubber, which also keeps splashes out'], ['Good to know', 'It sits 0.5 mm below the rim, so leaning on a table doesn’t press it']] },
    { id: 'case', name: 'Case', called: 'The body of the watch', build: casing, home: .7, w: 42, h: 52, d: 12,
      does: 'It holds every part and keeps knocks away from them. The minute marks make it pass for a plain watch, and the four arms hold the strap.',
      facts: [['Size', '42 mm across'], ['Made of', 'PETG plastic, 3D printed'], ['On its side', 'USB-C port for charging']] },
    { id: 'switch', name: 'Switch', called: 'A tactile push switch', build: pushSwitch, home: 3.55, w: 12, h: 12, d: 3,
      does: 'It turns your press into an electric signal. It needs a firm push, so a light knock doesn’t send an SOS.',
      facts: [['Size', '6 × 6 mm, on a 12 mm board'], ['Force', 'About 250 g'], ['Sits', 'Right under the middle of the press face']] },
    { id: 'main-board', name: 'Main board', called: 'Seeed Studio XIAO nRF52840', build: mainBoard, home: .85, at: [-5.1, 0], w: 22, h: 18, d: 4,
      does: 'The brain of the watch. It counts your presses and tells your phone over Bluetooth. It also charges the battery from its USB-C port.',
      facts: [['Size', '21 × 17.8 mm'], ['Range', 'About 10 m, less through a bag'], ['Price', 'About ₹1,250']] },
    { id: 'vibration-motor', name: 'Motor', called: 'A coin vibration motor', build: motor, home: .6, at: [10.9, 6.5], turn: .9, w: 11, h: 17, d: 3,
      does: 'It answers you in silence. When a guardian taps “I’ve got this”, you feel two soft pulses on your wrist, and nobody else hears or sees anything.',
      facts: [['Size', '10 mm across, 2.7 mm thick'], ['Sound and light', 'None'], ['Still to do', 'The app needs a small update for this']] },
    { id: 'battery', name: 'Battery', called: 'A rechargeable lithium polymer battery', build: battery, home: -3.35, w: 32, h: 22, d: 4,
      does: 'It powers everything. We don’t use a coin battery, because a child who swallows one can be badly hurt.',
      facts: [['Size', '27 × 20 × 4 mm'], ['Holds', '150 mAh at 3.7 V'], ['Lasts', 'Target of 60 days, still to be measured']] },
    { id: 'back-cover', name: 'Back cover', called: 'The side that touches your skin', build: back, home: -6.05, w: 42, h: 42, d: 6, flip: true,
      does: 'It closes the watch. Four small screws keep a child away from the battery, and a seal round the edge keeps sweat out.',
      facts: [['Size', '42 mm across, 1.4 mm thick'], ['Made of', 'Smooth PETG plastic'], ['Screws', 'Four, M2 steel']] },
    { id: 'cloth-strap', name: 'Cloth strap', called: 'A woven strap with a steel hook', build: strap, home: -25, w: 40, h: 66, d: 52,
      does: 'It holds the watch on your wrist. The steel hook slips into one of the sewn loops, so it fits snugly and opens without the noise of Velcro.',
      facts: [['Width', '22 mm, a common watch size'], ['Made of', 'Black woven cloth, soft and washable'], ['Swap it', 'Any 22 mm watch strap fits']] }
  ]
  return { list, cable }
})()
