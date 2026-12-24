{
const $ = id => document.getElementById(id), rad = d => d * Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)'), tap = () => touch.matches || innerWidth < 900 ? 'Tap' : 'Click'
const P = PARTS.list, STEPS = [
  { t: 'Put it on', d: 'Pull the cloth strap through the steel hook. Slip the hook into the sewn loop that feels snug.', yaw: 152, pitch: 16, zoom: 1 },
  { t: 'Connect it to your phone', d: 'In the Raksha app, open Bluetooth button and choose Add a button. Pick the watch from the list, then press its face once to finish. That press doesn’t send an SOS.', yaw: -18, pitch: 12, zoom: 1.05, act: 'once' },
  { t: 'In danger, press the face twice', d: 'Press two times within 2 seconds. Your phone sends the SOS from your pocket or bag, even with its screen off. Keep the phone within about 10 m.', yaw: -30, pitch: 14, zoom: 1.12, act: 'twice' },
  { t: 'Wait for two soft pulses', d: 'They mean a guardian has tapped “I’ve got this” and is coming. The watch makes no sound and shows no light.', yaw: -8, pitch: 10, zoom: 1.12, act: 'pulse' },
  { t: 'Charge it', d: 'Take it off first. Plug a USB-C cable into its side for about 3½ hours.', yaw: 52, pitch: 14, zoom: .9, act: 'cable' }]
const SPECS = [['Size', '42 mm across, 13.5 mm thick'], ['Strap', '22 mm black cloth with a steel hook'], ['Signal', 'Bluetooth to your phone, about 10 m'], ['Phone', 'Android, with the Raksha app'], ['SOS', 'Two presses within 2 seconds'], ['Answer', 'Two silent pulses on the wrist'], ['Battery', '150 mAh, rechargeable. Target of 60 days'], ['Charging', 'USB-C, about 3½ hours'], ['Water', 'Made for splashes, not for swimming'], ['For', 'Adults and older children'], ['Parts cost', 'About ₹2,050 for one prototype (estimate)']]
const facts = f => '<dl>' + f.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('') + '</dl>'

// ---- pages ----
let view = 'watch', one = -1, step = 0
$('list').innerHTML = P.map(p => `<li><a href="#${p.id}">${p.name}</a></li>`).join('')
$('labels').innerHTML = P.map(p => `<span>${p.name}</span>`).join('')
const links = [...$('list').querySelectorAll('a')], labels = [...$('labels').children]
const PAGE = {
  watch: () => `<h1>An SOS on your wrist</h1><p>It looks like a plain black watch. Press its face twice and your guardians know where you are.</p><a class="go" href="#components">See what’s inside</a>`,
  components: () => `<h1>Eight parts</h1><p>${tap()} any part to see it up close and read what it does.</p><a class="back" href="#watch">Put it back together</a>`,
  part: () => { const p = P[one]; return `<h1>${p.name}</h1><p class="called">${p.called}</p><h3>What it does</h3><p>${p.does}</p>${facts(p.facts)}<a class="back" href="#components">See all parts</a>` },
  specifications: () => `<h1>Specifications</h1>${facts(SPECS)}`,
  'how-to-use': () => `<h1>How to use</h1><ol>${STEPS.map((s, i) => `<li><button data-i="${i}"${i === step ? ' aria-current="step"' : ''}><b>${s.t}</b><span>${s.d}</span></button></li>`).join('')}</ol>`
}
const mark = (el, on, as) => on ? el.setAttribute('aria-current', as) : el.removeAttribute('aria-current')
const more = () => { const p = $('panel'); p.classList.toggle('more', p.scrollHeight - p.scrollTop - p.clientHeight > 14) }   // fades the last line when there is more to scroll to
$('panel').addEventListener('scroll', more, { passive: true }); $('panel').addEventListener('animationend', more)
let shown = null
function route () {
  if (shown === location.hash) return
  const h = (shown = location.hash).slice(1); one = P.findIndex(p => p.id === h)
  view = one >= 0 ? 'part' : PAGE[h] && h !== 'part' ? h : 'watch'
  $('panel').innerHTML = PAGE[view](); $('panel').scrollTop = 0
  document.body.className = view === 'part' ? 'one' : view === 'components' ? 'row' : ''
  for (const a of document.querySelectorAll('nav a')) mark(a, a.hash === '#' + (view === 'part' ? 'components' : view), 'page')
  links.forEach((a, i) => { mark(a, i === one, 'true'); if (i === one) $('list').scrollTo({ left: a.offsetLeft - $('list').offsetLeft - 60, behavior: calm.matches ? 'auto' : 'smooth' }) })
  turn = [0, 0]; pan = 0; since = performance.now(); layout()
}
const go = id => { location.hash = id; route() }
const next = d => go(P[((one < 0 ? (d > 0 ? -1 : 0) : one) + d + P.length) % P.length].id)
$('prev').onclick = () => next(-1); $('next').onclick = () => next(1)
$('panel').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; step = +b.dataset.i; for (const o of $('panel').querySelectorAll('[data-i]')) mark(o, o === b, 'step'); turn = [0, 0]; since = performance.now(); layout() }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if ((view === 'part' || view === 'components') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); next(e.key === 'ArrowRight' ? 1 : -1) }
  if (e.key === 'Escape') go(view === 'part' ? 'components' : 'watch')
})

// ---- what the camera should show ----
const FOV = 24, ROW = -46, UP = 11, tan = Math.tan(rad(FOV / 2)), near = v => Math.abs(v) < 1e-3
let turn = [0, 0], pan = 0, panMax = 0, since = 0, W = 1, H = 1, box = { x: 0, y: 0, w: 1, h: 1 }, hot = -1, goal = { yaw: -34, pitch: 14, x: 0, y: 0, ppm: 5, cx: 0, cy: 0 }
{ // the row: every part in line, with the same gap between neighbours
  const c = Math.cos(rad(ROW)), s = -Math.sin(rad(ROW)); let x = 0
  for (const p of P) { const w = Math.max(p.id === 'cloth-strap' ? 22 * c + p.d * s : p.w * c + p.d * s, 16); p.x = x + w / 2; x += w + 15 }
  P.row = x - 15; for (const p of P) p.x -= P.row / 2
}
function layout () {
  more()
  const r = $('stage').getBoundingClientRect(); W = innerWidth; H = innerHeight; box = { x: r.left, y: r.top, w: r.width, h: r.height }
  const fit = (w, h) => Math.min(box.w / w, (box.h - 30) / h); panMax = 0
  goal = { cx: box.x + box.w / 2, cy: box.y + box.h / 2 - 8, x: 0, y: 0 }
  if (view === 'components') { goal.ppm = Math.max(fit(P.row + 8, 100), box.w > 600 ? 0 : Math.min(2.3, fit(40, 100))); goal.y = -7; goal.pitch = 14; goal.yaw = ROW; panMax = Math.max(0, (P.row + 16 - box.w / goal.ppm) / 2); if (panMax < 6) panMax = pan = 0; if (!pan && panMax) pan = -panMax }
  else if (view === 'part') { const p = P[one]; goal.ppm = Math.min((box.w - 96) / (p.w * 1.15), fit(p.w * 1.3 + 2, p.h * 1.3 + 2)); goal.x = p.x; goal.pitch = 14; goal.yaw = p.flip ? 208 : p.id === 'cloth-strap' ? 128 : -26 }
  else if (view === 'how-to-use') { const s = STEPS[step]; goal.ppm = fit(74, 80) * s.zoom; goal.yaw = s.yaw; goal.pitch = s.pitch }
  else { goal.ppm = fit(72, 80); goal.yaw = view === 'watch' ? -34 : -62; goal.pitch = view === 'watch' ? 15 : 12 }
  $('hint').textContent = view === 'watch' ? `Drag to turn it. ${tap()} it to take it apart.` : view === 'components' && panMax ? 'Drag sideways to see every part' : ''
}

// ---- 3D ----
let gl
try { gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true }) } catch { }
if (!gl) { addEventListener('hashchange', route); route(); $('hint').textContent = 'This browser can’t show the 3D watch. The text still works.' }
else {
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.VSMShadowMap
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 5, 4000)
  { // a photo studio to reflect: grey walls, one big light above and two tall ones at the sides
    const room = new THREE.Scene(), panel = (w, h, x, y, z, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m) }
    room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(.42, .43, .44), side: THREE.BackSide })))
    panel(26, 18, 0, 26, 8, 7); panel(7, 34, -28, 4, 12, 9); panel(5, 30, 27, 6, 10, 5); panel(60, 14, 0, -24, 0, .16); panel(16, 3, 6, 10, 30, 5)
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .02).texture; pm.dispose()
  }
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(0, 260, 90); sun.castShadow = true; const lite = touch.matches ? 2 : 1; sun.shadow.mapSize.set(2048 / lite, 1024 / lite)
  Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 110, bottom: -110, near: 50, far: 520 }); sun.shadow.radius = 16 / lite; sun.shadow.blurSamples = lite > 1 ? 12 : 25; sun.shadow.bias = -.0005; scene.add(sun)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(430, 150), new THREE.ShadowMaterial({ opacity: .24 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -41; floor.receiveShadow = true; scene.add(floor)

  for (const p of P) { p.g = p.build(); p.g.rotation.order = 'XYZ'; p.e = 0; p.push = 0; p.size = 1; p.yaw = 0; scene.add(p.g); p.g.traverse(o => { o.userData.i = P.indexOf(p) }) }
  const cable = PARTS.cable(); cable.visible = false; scene.add(cable); let plug = 0
  addEventListener('hashchange', route); route()
  const now = { ...goal, yaw: calm.matches ? goal.yaw : goal.yaw - 100, x: 0, y: 0 }
  const smooth = t => t * t * t * (t * (6 * t - 15) + 10), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), e3 = new THREE.Euler(), ray = new THREE.Raycaster(), beat = (t, at, len) => t > at && t < at + len ? Math.sin((t - at) / len * Math.PI) : 0

  let last = performance.now(), size = ''
  function frame (time) {
    requestAnimationFrame(frame)
    const dt = Math.min(.05, (time - last) / 1000), jump = calm.matches, ease = k => jump ? 1 : 1 - Math.exp(-dt * k), t = (time - since) / 1000; last = time
    const dpr = Math.min(2, devicePixelRatio), s = [innerWidth, innerHeight, dpr] + ''
    if (s !== size) { size = s; gl.setPixelRatio(dpr); gl.setSize(innerWidth, innerHeight, false); layout() }
    const apart = view === 'components' || view === 'part', k = ease(4.2)
    if (view === 'part') { goal.x = P[one].g.position.x; goal.y = P[one].g.position.y }
    for (const n of ['ppm', 'cx', 'cy', 'pitch', 'yaw', 'x', 'y']) now[n] += (goal[n] + (n === 'yaw' && !apart ? turn[0] : n === 'pitch' && !apart ? turn[1] : n === 'x' && view === 'components' ? pan : 0) - now[n]) * (view === 'part' && (n === 'x' || n === 'y') ? ease(9) : k)
    const sway = jump || dragging ? 0 : Math.sin(time / 1700) * 4, act = view === 'how-to-use' ? STEPS[step].act : '', loop = t % 2.6
    const down = jump ? 0 : act === 'twice' ? beat(loop, .5, .3) + beat(loop, .95, .3) : act === 'once' ? beat(loop, .8, .35) : 0
    const buzz = act === 'pulse' && !jump && (loop > .5 && loop < .8 || loop > 1.1 && loop < 1.4) ? Math.sin(time * .19) * .45 : 0

    P.forEach((p, i) => {
      const me = i === one, order = apart ? Math.abs(i - 3.5) : 3.5 - Math.abs(i - 3.5)
      const wait = jump ? 0 : (3.5 - order) * .07; if (t > wait || jump) p.e = jump ? +apart : Math.max(0, Math.min(1, p.e + (apart ? dt : -dt) / 1.15))
      p.push += ((view === 'part' && !me ? Math.sign(i - one) * (W / goal.ppm + 30) : 0) - p.push) * ease(view === 'part' ? 3 : 5)
      p.size += ((hot === i && view === 'components' ? 1.09 : 1) - p.size) * ease(12)
      const want = apart ? (me ? goal.yaw + turn[0] + sway * 1.6 : ROW) : now.yaw + sway * .5
      p.yaw = apart || p.e > 0 ? p.yaw + (want - p.yaw) * ease(apart ? 4.2 : 9) : want
      const pitch = rad(now.pitch - UP + (me ? turn[1] : 0)), f = smooth(p.e)
      p.g.rotation.set(pitch, rad(p.yaw), (p.turn || 0) * (1 - f)); p.g.scale.setScalar(p.size)
      e3.set(pitch, rad(p.yaw), 0)
      a.set(p.at?.[0] ?? 0, p.at?.[1] ?? 0, p.home + (i === 0 ? -.6 * down : 0) + 14).applyEuler(e3)                       // in the watch
      b.set(0, 0, 1).applyEuler(e3.set(rad(now.pitch - UP), rad(ROW), 0)).multiplyScalar(p.x * .75 / Math.sin(rad(ROW)))          // out along the watch's own axis
      v.set(p.x, 0, 0); const q = 1 - f
      p.g.position.set(q * q * a.x + 2 * q * f * (b.x + a.x * .5) + f * f * v.x + p.push + buzz, q * q * a.y + 2 * q * f * b.y, q * q * a.z + 2 * q * f * (b.z * .5) + f * f * v.z)
    })
    plug += ((act === 'cable' ? 1 : 0) - plug) * ease(5); cable.visible = plug > .02
    if (cable.visible) { cable.rotation.set(rad(now.pitch - UP), rad(P[1].yaw), 0); cable.position.set(-(1 - plug) * 70, 0, P[1].home + 1.25 + 14).applyEuler(cable.rotation) }

    { const d = H / (2 * tan * now.ppm); cam.position.set(now.x, now.y + d * Math.sin(rad(UP)), d * Math.cos(rad(UP))); cam.lookAt(now.x, now.y, 0) } cam.aspect = W / H; cam.setViewOffset(W, H, W / 2 - now.cx, H / 2 - now.cy, W, H); cam.updateMatrixWorld()
    { const low = view === 'part' && now.cy + (46 + now.y) * goal.ppm > box.y + box.h; floor.material.opacity += ((low ? 0 : .24) - floor.material.opacity) * ease(6) }   // no shadow behind the words
    gl.render(scene, cam)
    labels.forEach((l, i) => {
      const p = P[i], show = view === 'components' && p.e > .85; l.style.fontSize = Math.max(11.5, Math.min(15, now.ppm * 6.2)) + 'px'; l.style.opacity = show ? 1 : 0; if (!show) return
      v.set(p.g.position.x, -47, 0).project(cam); l.style.transform = `translate(${(v.x + 1) / 2 * W}px,${(1 - v.y) / 2 * H}px) translateX(-50%)`; l.className = i === hot ? 'hot' : ''
    })
  }

  // ---- turning, sliding and clicking ----
  let dragging = false, from, moved, slip = 6
  const c = $('view'), hit = e => {
    v.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2, 0); ray.setFromCamera(v, cam)
    const h = ray.intersectObjects(P.map(p => p.g))[0]; if (h) return h.object.userData.i
    if (view !== 'components') return -1                                    // small parts are hard to hit, so the space round each one counts too
    let best = -1, d = 34; labels.forEach((l, i) => { const x = (a.copy(P[i].g.position).project(cam).x + 1) / 2 * W, y = Math.abs(e.clientY - goal.cy); if (y < 45 * now.ppm && Math.abs(x - e.clientX) < d) { d = Math.abs(x - e.clientX); best = i } }); return best
  }
  const light = i => { if (i === hot) return; hot = i; links.forEach((l, k) => l.classList.toggle('hot', k === i)) }
  c.onpointerdown = e => { if (!e.isPrimary) return; dragging = true; moved = 0; slip = e.pointerType === 'touch' ? 14 : 6; from = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId) }
  c.onpointermove = e => {
    if (!e.isPrimary) return
    if (!dragging) { const i = hit(e); light(i); c.classList.toggle('hot', i >= 0 && (view === 'watch' || view === 'components')); return }
    const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (moved > slip) c.classList.add('drag')
    if (view === 'components') pan = Math.max(-panMax, Math.min(panMax, pan - dx / now.ppm)); else turn = [turn[0] + dx * .5, Math.max(-40, Math.min(50, turn[1] + dy * .3))]
  }
  c.onpointerup = c.onpointercancel = e => {
    if (!e.isPrimary) return
    dragging = false; c.classList.remove('drag'); if (moved > slip || e.type === 'pointercancel') return
    const i = hit(e); if (view === 'watch' && i >= 0) go('components'); else if (view === 'components' && i >= 0) go(P[i].id)
  }
  c.onpointerleave = () => light(-1)
  c.addEventListener('wheel', e => { if (panMax) { e.preventDefault(); pan = Math.max(-panMax, Math.min(panMax, pan + (e.deltaX || e.deltaY) / now.ppm)) } }, { passive: false })
  links.forEach((l, i) => { l.onpointerenter = () => light(i); l.onpointerleave = () => light(-1) })
  new ResizeObserver(layout).observe($('stage'))
  requestAnimationFrame(frame)
}
}
