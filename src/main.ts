import '@fontsource/rubik/hebrew-500.css'
import '@fontsource/rubik/hebrew-700.css'
import './style.css'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { LINES } from './content/lines'
import { growColour, herAt, returnColour } from './world/colour'
import { makeGabi } from './world/gabi'
import { growLeaves, makeGrass, makeSky, paint } from './world/look'
import { isMeadow, KOTEL, nextPlace, placeAt, PLACES, type Point } from './world/map'
import { makeSign } from './world/signs'
import { CAMERA, cameraLift, route, slide } from './world/walk'

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const note = document.querySelector<HTMLElement>('#note')!
const title = document.querySelector<HTMLElement>('h1')!
const say = (id: string) => { note.textContent = LINES.find(l => l.id === id)!.text }
const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  let ratio = Math.min(devicePixelRatio, 2)
  renderer.setPixelRatio(ratio)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 0.92
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog('#ecdcc9', 38, 130)
  scene.add(new THREE.HemisphereLight('#d6e6ff', '#e6d0ac', 1.8))
  const sun = new THREE.DirectionalLight('#ffecd0', 3.7)
  sun.position.set(-19, 21, 17); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05; sun.shadow.radius = 5
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 80 })
  scene.add(sun)
  const sky = makeSky()
  scene.add(sky.object)

  const loader = new GLTFLoader()
  const load = (name: string) => loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`)
  const [world, girl, signs] = await Promise.all([load('world'), load('girl'), Promise.all(PLACES.map(makeSign))])
  for (const part of world.scene.children) paint(part,
    part.name === KOTEL.node ? { bigStone: true, always: true } : part.name === 'windmill' ? { axis: [-17, -1] } : { roof: ['alef', 'he'].includes(part.name) })
  paint(girl.scene, { cloth: true, flowers: 'purple', animated: true })
  girl.scene.traverse(o => { o.frustumCulled = false }) // skinned bounds do not follow the pose
  const grass = makeGrass(26000, isMeadow, sky.time), leaves = growLeaves(world.scene, 75, sky.time)
  const gabi = makeGabi(), her = girl.scene
  gabi.object.position.set(1.5, 0, 0.5)
  scene.add(world.scene, her, gabi.object, grass, ...leaves, ...signs)
  const sails = world.scene.getObjectByName('sails')

  const marker = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false }))
  marker.rotation.x = -Math.PI / 2; marker.visible = false
  scene.add(marker)

  // ---- movements
  const mixer = new THREE.AnimationMixer(her)
  const actions = Object.fromEntries(girl.animations.map(a => [a.name, mixer.clipAction(a)]))
  actions.cheer.setLoop(THREE.LoopRepeat, 2)
  let current = ''
  const act = (name: string) => {
    if (name === current) return
    actions[current]?.fadeOut(0.2); actions[name].reset().fadeIn(current ? 0.2 : 0).play(); current = name
  }
  act('idle')

  // ---- controls
  const done: string[] = [], keys = new Set<string>()
  let path: Point[] = [], moved = false, cheering = 0
  const goTo = (p: Point) => {
    path = route([her.position.x, her.position.z], p)
    const end = path[path.length - 1]
    marker.position.set(end[0], 0.09, end[1]); marker.visible = true
  }
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button) return
    mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
    ray.setFromCamera(mouse, camera)
    const hit = ray.intersectObjects([...signs, ...world.scene.children], true)[0]
    if (!hit) return
    let part: THREE.Object3D | null = hit.object
    while (part && part.parent !== world.scene && part.parent !== scene) part = part.parent
    const place = PLACES.find(p => p.node === part?.name) ?? hit.object.userData.place
    goTo(place ? place.stand : part?.name === KOTEL.node ? KOTEL.stand : [hit.point.x, hit.point.z])
  })
  const ARROWS: Record<string, Point> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }
  addEventListener('keydown', e => { if (ARROWS[e.code] && !e.ctrlKey && !e.metaKey && !e.altKey) { keys.add(e.code); path = []; e.preventDefault() } })
  addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('blur', () => keys.clear())

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 260)
  let far = 1
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 1 ? 56 : 42
    far = camera.aspect < 1 ? 1.12 : 1
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize); resize()

  const arrive = (id: string) => {
    done.push(id); returnColour(done); path = []; marker.visible = false
    cheering = 2.4; act('cheer'); say('say_colour')
    setTimeout(() => { if (nextPlace(done)) say('say_next') }, 4200)
  }

  // ---- every frame
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const SPEED = 3.3, look = new THREE.Vector3(0, 1.7, -1.5)
  let shown = 0, lift = 0, gabiPath: Point[] = [], think = 0, gabiSpeed = 0
  function step(dt: number, t: number) {
    // her
    let vx = 0, vz = 0
    for (const k of keys) { vx += ARROWS[k][0]; vz += ARROWS[k][1] }
    const p = her.position, before: Point = [p.x, p.z]
    if (cheering > 0) { cheering -= dt; if (cheering <= 0) act('idle') }
    else if (vx || vz) {
      const n = SPEED * dt / Math.hypot(vx, vz);
      [p.x, p.z] = slide(before, vx * n, vz * n); marker.visible = false
    } else {
      let left = SPEED * dt
      while (path.length && left > 0) {
        const dx = path[0][0] - p.x, dz = path[0][1] - p.z, d = Math.hypot(dx, dz)
        if (d <= left) { [p.x, p.z] = path.shift()!; left -= d } else { p.x += dx / d * left; p.z += dz / d * left; left = 0 }
      }
      if (!path.length) marker.visible = false
    }
    const dx = p.x - before[0], dz = p.z - before[1], walking = Math.hypot(dx, dz) > 1e-4
    if (cheering <= 0) act(walking ? 'walk' : 'idle')
    actions.walk.timeScale = 1.45
    if (walking) {
      her.rotation.y = turn(her.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12))
      if (!moved) { moved = true; title.classList.add('gone') }
    } else if (cheering > 0 || !moved) her.rotation.y = turn(her.rotation.y, 0, 1 - Math.exp(-dt * 8))
    const here = placeAt(p.x, p.z)
    if (here && !done.includes(here.id) && !path.length && cheering <= 0) arrive(here.id)

    // Gabi keeps a few steps ahead of her, on the way to the next grey place
    const g = gabi.object.position, next = nextPlace(done)
    if ((think -= dt) <= 0) {
      think = 0.4
      // Standing still: he waits beside her, on the side of the next place, always in view.
      const side = next && next.stand[0] < p.x ? -1 : 1
      let goal: Point = [p.x + side * 1.5, p.z + (next && next.stand[1] < p.z ? -0.4 : 0.4)]
      if (next && walking) {
        const way = [[p.x, p.z] as Point, ...route([p.x, p.z], next.stand)]
        let ahead = 3
        for (let i = 1; i < way.length; i++) {
          const a = way[i - 1], b = way[i], d = Math.hypot(b[0] - a[0], b[1] - a[1])
          if (d >= ahead || i === way.length - 1) { const k = d ? Math.min(1, ahead / d) : 0; goal = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; break }
          ahead -= d
        }
        if (Math.hypot(goal[0] - p.x, goal[1] - p.z) < 1.4) goal = [next.stand[0] + 1.4, next.stand[1] + 0.3]
      }
      gabiPath = Math.hypot(goal[0] - g.x, goal[1] - g.z) > 0.5 ? route([g.x, g.z], goal) : []
    }
    const to = gabiPath[0], gd = to ? Math.hypot(to[0] - g.x, to[1] - g.z) : 0
    gabiSpeed += ((to ? Math.min(5, 1.5 + gd * 1.6) : 0) - gabiSpeed) * (1 - Math.exp(-dt * 7))
    if (to) {
      const m = Math.min(gd, gabiSpeed * dt)
      if (gd > 1e-3) { g.x += (to[0] - g.x) / gd * m; g.z += (to[1] - g.z) / gd * m; gabi.object.rotation.y = turn(gabi.object.rotation.y, Math.atan2(to[0] - g.x, to[1] - g.z), 1 - Math.exp(-dt * 9)) }
      if (gd - m < 0.06) gabiPath.shift()
    } else gabi.object.rotation.y = turn(gabi.object.rotation.y, next && moved && cheering <= 0 ? Math.atan2(next.stand[0] - g.x, next.stand[1] - g.z) : Math.atan2(p.x - g.x, 2), 1 - Math.exp(-dt * 4))
    gabi.move(t, gabiSpeed, calm)

    // colour, signs, marker
    growColour(dt)
    herAt.value.set(p.x, 1.15, p.z)
    shown = Math.min(1, shown + (title.classList.contains('gone') ? dt * 1.6 : 0))
    for (const s of signs) {
      const place = s.userData.place, isNext = place === next, near = placeAt(p.x, p.z) === place
      // A sign standing between the camera and her steps aside.
      const a = camera.position, ax = p.x - a.x, ay = 1.2 - a.y, az = p.z - a.z, L2 = ax * ax + ay * ay + az * az
      const k = ((s.position.x - a.x) * ax + (s.position.y - a.y) * ay + (s.position.z - a.z) * az) / L2
      const off = Math.hypot(a.x + ax * k - s.position.x, a.y + ay * k - s.position.y, a.z + az * k - s.position.z)
      s.material.opacity += (shown * (k > 0 && k < 0.95 && off < 2 ? 0 : 1) - s.material.opacity) * Math.min(1, dt * 8)
      s.position.y = place.sign[1] + (calm ? 0 : Math.sin(t * 1.6 + place.sign[0]) * 0.12)
      s.scale.setScalar((near ? 2.2 : 1.75) * (isNext && !calm ? 1 + 0.08 * Math.sin(t * 3.4) : 1))
    }
    if (marker.visible) { const k = calm ? 0 : (t * 1.4) % 1; marker.scale.setScalar(0.8 + k * 0.7); (marker.material as THREE.MeshBasicMaterial).opacity = 0.95 - k * 0.6 }

    // camera
    lift += (cameraLift(p.x, p.z) - lift) * (1 - Math.exp(-dt * 3))
    const ease = 1 - Math.exp(-dt * 4)
    camera.position.x += (p.x - camera.position.x) * ease
    camera.position.y += (CAMERA.up * far + lift * 6.8 - camera.position.y) * ease
    camera.position.z += (p.z + CAMERA.back * far - lift * 4.2 - camera.position.z) * ease
    look.x += (p.x - look.x) * ease; look.y += (1.9 - lift * 1.1 - look.y) * ease; look.z += (p.z - 1.5 + lift * 1.3 - look.z) * ease
    camera.lookAt(look)
  }
  camera.position.set(0, CAMERA.up, CAMERA.back)

  const timer = new THREE.Timer()
  timer.connect(document)
  let frames = 0, since = performance.now()
  renderer.setAnimationLoop(now => {
    timer.update(now)
    // Slower device: soften resolution first, then thin the grass.
    if (++frames === 90) {
      const ms = (now - since) / 90
      if (ms > 28 && ms < 150 && document.visibilityState === 'visible') { // slower than that is a paused tab, not a slow device
        if (ratio > 1) renderer.setPixelRatio(ratio = Math.max(1, ratio - 0.35))
        else if (grass.count > 4000) for (const m of [grass, ...leaves]) m.count = Math.floor(m.count / 2)
      }
      frames = 0; since = now
    }
    const dt = Math.min(timer.getDelta(), 0.1), t = timer.getElapsed()
    sky.time.value = calm ? 0 : t
    if (sails && !calm) sails.rotation.z = t * 0.35
    step(dt, t); mixer.update(dt)
    renderer.shadowMap.needsUpdate = frames % 2 === 0
    renderer.render(scene, camera)
  })
  if (import.meta.env.DEV) Object.assign(window, { dev: {
    camera, renderer, scene, her, gabi: gabi.object, done, goTo,
    /** run the game forward without waiting for the screen */
    skip(s: number) { for (let i = 0; i < s * 30; i++) { step(1 / 30, i / 30); mixer.update(1 / 30) } renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera) },
  } })
  say('say_walk')
  setTimeout(() => title.classList.add('gone'), 4000)
}
start().catch(e => { console.error(e); note.textContent = 'מַשֶּׁהוּ הִשְׁתַּבֵּשׁ. נַסִּי לִפְתֹּחַ שׁוּב.' })
