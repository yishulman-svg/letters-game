import '@fontsource/rubik/hebrew-500.css'
import '@fontsource/rubik/hebrew-700.css'
import './style.css'
import * as THREE from 'three'
import { growLeaves, makeGrass, makeSky, paint } from './world/look'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const note = document.querySelector<HTMLElement>('#note')!

/** Paths and buildings, in game coordinates: grass stays off them. */
const SPOTS: [number, number][] = [[-9, 8.6], [12, 9.4], [3.5, -6.6], [-8, -8.2], [15.5, -0.8]]
const ROADS: [number, number][] = [...SPOTS, [12.5, -12], [-15.5, 0.5]]
const BLOCKS = [[-26, -30, 26, -11.2], [8.4, 3.5, 15.6, 7.2], [16.8, -6.5, 22, 4.5], [0.6, -11.8, 6.4, -6.4], [-19, -3, -15, 1.2]]
const isMeadow = (x: number, z: number) =>
  Math.hypot(x, z) > 3.35 && SPOTS.every(([a, b]) => Math.hypot(x - a, z - b) > 1.85) &&
  BLOCKS.every(([a, b, c, d]) => x < a || x > c || z < b || z > d) &&
  ROADS.every(([a, b]) => { const t = Math.max(0, Math.min(1, (x * a + z * b) / (a * a + b * b))); return Math.hypot(x - t * a, z - t * b) > 0.95 })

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
  const [world, girl] = await Promise.all([load('world'), load('girl')])
  for (const part of world.scene.children) paint(part, part.name === 'kotel' ? { bigStone: true } : part.name === 'windmill' ? { axis: [-17, -1] } : { roof: ['alef', 'he'].includes(part.name) })
  paint(girl.scene, { cloth: true, flowers: 'purple', animated: true })
  // Skinned bounds do not follow the pose.
  girl.scene.traverse(o => { o.frustumCulled = false })
  const grass = makeGrass(26000, isMeadow, sky.time)
  const leaves = growLeaves(world.scene, 75, sky.time)
  scene.add(world.scene, girl.scene, grass, ...leaves)
  const sails = world.scene.getObjectByName('sails')
  const mixer = new THREE.AnimationMixer(girl.scene)
  const clip = girl.animations.find(a => a.name === 'idle')
  if (clip) mixer.clipAction(clip).play()

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 150)
  if (import.meta.env.DEV) Object.assign(window, { dev: { camera, renderer, scene, view: null as number[] | null } })
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 1 ? 58 : 42
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize); resize()
  const timer = new THREE.Timer()
  let frames = 0, since = performance.now()
  renderer.setAnimationLoop(now => {
    timer.update(now)
    // Slower device: soften resolution first, then thin the grass.
    if (++frames === 90) {
      const ms = (now - since) / 90
      if (ms > 28 && ms < 150 && document.visibilityState === 'visible') // slower than that is a paused tab, not a slow device
      {
        if (ratio > 1) renderer.setPixelRatio(ratio = Math.max(1, ratio - 0.35))
        else if (grass.count > 4000) for (const m of [grass, ...leaves]) m.count = Math.floor(m.count / 2)
      }
      frames = 0; since = now
    }
    const t = calm ? 0 : timer.getElapsed()
    mixer.update(timer.getDelta())
    sky.time.value = t
    if (sails) sails.rotation.z = t * 0.35
    camera.position.set(Math.sin(t * 0.12) * 3, 4.2, 9.5)
    camera.lookAt(0, 2.6, -2)
    const v = import.meta.env.DEV && (window as any).dev.view
    if (v) { camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]) }
    renderer.shadowMap.needsUpdate = frames % 2 === 0
    renderer.render(scene, camera)
  })
  note.textContent = 'בְּקָרוֹב מְשַׂחֲקוֹת!'
}
start().catch(e => { console.error(e); note.textContent = 'מַשֶּׁהוּ הִשְׁתַּבֵּשׁ. נַסִּי לִפְתֹּחַ שׁוּב.' })
