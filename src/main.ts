import '@fontsource/rubik/hebrew-500.css'
import '@fontsource/rubik/hebrew-700.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/gveret-levin/hebrew-400.css'
import './style.css'
import * as THREE from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clone as cloneBody } from 'three/addons/utils/SkeletonUtils.js'
import { scrap, type Actor, type World } from './activities/craft'
import { markOf, playScript, playVowel } from './activities/extra'
import { playPlace } from './activities/flow'
import { playGame, type Game } from './activities/games'
import { readBook } from './activities/books'
import { playWarmUp } from './activities/warmup'
import { BOOKS, bookKey, titleOf } from './content/books'
import { journeyKey, journeyOf, journeys, type Stop as Halt } from './learning/journey'
import { dayKey } from './learning/mastery'
import { portraits } from './world/popup'
import { makeThing } from './world/things'
import { Voice, type Settings } from './audio/voice'
import { linesOf, textOf } from './activities/plan'
import { archKippah, CAST } from './world/cast'
import { giftsFor, LEVELS, levelKey, MAX_LEVEL, starsOf, suggested } from './learning/levels'
import { emptyProgress, isProgressKey, Keeper, loadProgress, startOver } from './learning/store'
import { ALEFBET } from './content/order'
import { MARKS, wear } from './content/vowels'
import { guide } from './ui/guide'
import { talk } from './activities/talk'
import { ABOUT, loadAbout, memory, nextTopic, saveAbout, type Topic } from './learning/about'
import { ASKS, CHOICES, choiceOf, greeter } from './content/talks'
import { makeKeepsakes, remembered } from './world/keepsakes'
import { parentPage } from './ui/parents'
import { Screen, stateOf, svg, type Stop, type Tab } from './ui/screen'
import { chanukahLights, makeChanukiah, makeCorner } from './world/corner'
import { air, colourLand, growColour, herAt, returnColour } from './world/colour'
import { makeGabi } from './world/gabi'
import { again, Later, within } from './world/fetching'
import { drawnBySoftware, Quality } from './world/quality'
import { growLeaves, makeGrass, makeSky, paint } from './world/look'
import { loadModel } from './world/models'
import { makeBreeze } from './world/breeze'
import { Residents, type Neighbour } from './world/residents'
import { CHAPTERS, seen as told, waiting, type Chapter } from './story/chapters'
import { playChapter, playColour, type Stage as Set3D } from './story/film'
import { Daylight } from './world/daylight'
import { lampsNear, makeLanterns } from './world/lanterns'
import { makeFlowers, makeLife } from './world/life'
import { Post } from './world/post'
import { CORNER, GATE, isMeadow, KOTEL, leadTo, PLACES, SOUTH, type Place, type Point } from './world/map'
import { dodge, nearer, makePin, makeSign, sizeSign } from './world/signs'
import { makeGate } from './world/gate'
import { makeWalk, villageWalk, type Walk } from './world/walk'
import { shortest, touches, View, VILLAGE_VIEW } from './world/view'
import { LEVEL_NAMES, OPEN, STALLS } from './numbers/content'
import { stallPicture } from './numbers/pictures'
import { coloured, nextStall, starsAt } from './numbers/plan'
import { HOME_GATE, STALL_PLACES, STREET, stoneAt, stoneNear } from './world/stones'
import type { NumberGame } from './numbers/games'
import type { Street } from './world/street'

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const note = document.querySelector<HTMLElement>('#note')!
const title = document.querySelector<HTMLElement>('h1')!
const storage = (() => { try { return localStorage } catch { return null } })() // some browsers refuse storage: she can still play
const COVER: Record<string, string> = { arnav: 'arnav', marak: 'sir', dubi: 'dov' }
const turn = (from: number, to: number, k: number) => from + shortest(from, to) * k

/** One of the two worlds. Only the one she is in is drawn, walked in and coloured. */
interface Town {
  id: 'letters' | 'numbers'; group: THREE.Group; places: Place[]; /** the way to the other world */ gate: Place; walk: Walk; view: View['ground']
  signs: THREE.Sprite[]; /** what can be tapped */ parts: THREE.Object3D[]; lawns: { to: number; mesh: THREE.InstancedMesh }[]; leaves: THREE.InstancedMesh[]
  /** places that have their colour */ done(): string[]; /** what she is invited to visit next */ next(): Place | undefined; /** the question where to go */ ask: string
}

async function start() {
  const styled = () => (window as { gameArrived?(): boolean }).gameArrived?.() ?? true; if (!styled()) return
  note.textContent = 'הַצְּבָעִים בַּדֶּרֶךְ…'
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  // A computer without a graphics card draws everything by itself. It gets the simplest picture from the first moment.
  const bare = drawnBySoftware(renderer.getContext()); renderer.shadowMap.enabled = !bare
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 0.92
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog('#ecdcc9', 38, 130)
  const fill = new THREE.HemisphereLight('#d6e6ff', '#e6d0ac', 1.8); scene.add(fill)
  const sun = new THREE.DirectionalLight('#ffecd0', 3.7)
  sun.position.set(-19, 21, 17); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05; sun.shadow.radius = 5
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 80 })
  scene.add(sun, sun.target)
  const sky = makeSky()
  scene.add(sky.object)
  const daylight = new Daylight(sun, fill, scene.fog as THREE.Fog, sky.parts, renderer), post = new Post(renderer); daylight.move(0, true)

  const soon = (name: string) => again(() => within(45000, s => loadModel(name, s)))
  const [world, girl, signs] = await Promise.all([soon('world'), soon('girl'), Promise.all(PLACES.filter(p => p.stand[1] < SOUTH).map(makeSign))])
  for (const part of world.scene.children) paint(part,
    part.name === KOTEL.node ? { bigStone: true, always: true } : part.name === 'windmill' ? { axis: [-17, -1] } : part.name === 'migdal' ? { melts: true } : { roof: ['alef', 'he'].includes(part.name) })
  // two ropes that were meant for an awning and hold nothing
  world.scene.getObjectByName('he')?.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).name === 'white') { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!; if (b.max.y - b.min.y < 0.1) m.visible = false } })
  paint(girl.scene, { cloth: true, flowers: 'purple', animated: true })
  girl.scene.traverse(o => { o.frustumCulled = false }) // skinned bounds do not follow the pose
  const village = new THREE.Group(), parts: THREE.Object3D[] = [...world.scene.children], lawns = [{ to: 6, mesh: makeGrass(26000, isMeadow, sky.time, [-26, 6]) }], leaves = growLeaves(world.scene, 75, sky.time)
  const gabi = makeGabi(), her = girl.scene
  gabi.object.position.set(1.5, 0, 0.5)
  scene.add(village, her, gabi.object); village.add(world.scene, lawns[0].mesh, ...leaves, ...signs)
  /** Puts the wanted quality into effect, also on what has just arrived. */
  let settle = () => {}
  // The southern gardens come a moment later, so the game opens quickly.
  // Everything is fetched before anything is added, so trying again never adds a thing twice.
  const south = new Later(async () => {
    const [south, more] = await within(60000, s => Promise.all([loadModel('south', s), Promise.all(PLACES.filter(p => p.stand[1] >= SOUTH).map(makeSign))]))
    signs.push(...more); village.add(...more)
    for (const part of south.scene.children) paint(part, { roof: ['tet', 'tav'].includes(part.name) })
    parts.push(...south.scene.children); village.add(south.scene)
    for (const [from, to] of [[6, 26], [26, 46], [46, 66], [66, 92]]) { const mesh = makeGrass(14000, isMeadow, sky.time, [from, to]); mesh.add(makeFlowers(900, isMeadow, sky.time, [-23.5, 23.5, from, Math.min(to, 78)])); lawns.push({ to, mesh }); village.add(mesh); await new Promise(r => setTimeout(r)) }
    const green = growLeaves(south.scene, 45, sky.time, 7000); leaves.push(...green); village.add(...green); settle()
  }), gardens = south.get()
  const corner = makeCorner(); parts.push(corner.object); village.add(corner.object)
  const lanterns = makeLanterns(PLACES), breeze = makeBreeze(), life = makeLife(sky.time, () => renderer.domElement.height / 2 / Math.tan(camera.fov * Math.PI / 360))
  village.add(lanterns.object); scene.add(breeze.object, life.object)
  lawns[0].mesh.add(makeFlowers(1500, isMeadow, sky.time, [-25, 25, -12, 6]))
  const lights = chanukahLights(new Date()), chanukiah = lights ? makeChanukiah(lights) : null
  if (chanukiah) { chanukiah.object.position.set(0.5, 3.9, -12); chanukiah.object.scale.setScalar(1.15); village.add(chanukiah.object) }
  const sails = world.scene.getObjectByName('sails')

  const marker = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false }))
  marker.rotation.x = -Math.PI / 2; marker.visible = false
  scene.add(marker)

  // ---- movements
  const mixer = new THREE.AnimationMixer(her)
  const actions = Object.fromEntries(girl.animations.map(a => [a.name, mixer.clipAction(a)]))
  actions.cheer.setLoop(THREE.LoopRepeat, 2); actions.cheer.clampWhenFinished = true
  let current = '', rested = false
  // After two cheers she stands easy, also when nobody has told her to.
  mixer.addEventListener('finished', () => { if (current === 'cheer') { actions.cheer.fadeOut(0.3); actions.idle.reset().fadeIn(0.3).play(); rested = true } })
  const act = (name: string) => {
    if (name === current) return
    if (rested) { rested = false; current = 'idle'; if (name === 'idle') return }
    actions[current]?.fadeOut(0.2); actions[name].reset().fadeIn(current ? 0.2 : 0).play(); current = name
  }
  act('idle')

  // ---- controls
  const progress = storage ? loadProgress(storage) : emptyProgress(), done = progress.done, keeper = storage ? new Keeper(progress, storage) : null
  const about = loadAbout(storage)
  let kept = !!storage && (() => { try { storage.setItem('letters-game-try', '1'); storage.removeItem('letters-game-try'); return true } catch { return false } })() // false: this device refused to store her progress
  const letters: Town = {
    id: 'letters', group: village, places: PLACES, gate: GATE, walk: villageWalk, view: VILLAGE_VIEW, signs, parts, lawns, leaves, ask: 'say_next',
    done: () => done, next: () => leadTo(done, id => starsOf(progress, id).includes(progress.level)),
  }
  let town = letters
  /** what the people of the village made for her, after what she told them */
  const keepsakes = makeKeepsakes(l => PLACES.find(p => p.id === l)?.tint ?? '#7c4dff'); village.add(keepsakes.corner)
  const door = makeGate(GATE.centre, GATE.node, ['purple', 'pink']); parts.push(door); village.add(door)
  void makeSign(GATE).then(s => { signs.push(s); village.add(s) })
  /** The lessons and games of the numbers are fetched together with their street. */
  const numberLessons = () => import('./numbers/flow'), numberGames = () => import('./numbers/games')
  /** The street of numbers. It is built only when she wants to go there. */
  let street: Street | null = null, numbers: Town | null = null
  const far100 = new Later(async () => {
    const [built] = await within(60000, () => Promise.all([import('./world/street').then(m => m.makeStreet(sky.time)), numberLessons()])), places = STALL_PLACES.filter(p => OPEN.includes(p.id)), walk = makeWalk(STREET), more = await Promise.all([...places, HOME_GATE].map(makeSign))
    built.object.visible = false; built.object.add(...more, keepsakes.gate); scene.add(built.object); street = built
    numbers = {
      id: 'numbers', group: built.object, places, gate: HOME_GATE, walk, view: { lift: walk.cameraLift, pan: [-37, 37, -6, 3] }, signs: more, parts: built.parts, lawns: built.lawns, leaves: built.leaves, ask: 'say_n_next',
      done: () => coloured(progress), next: () => { const id = nextStall(progress); return places.find(p => p.id === id) },
    }
    settle()
  }, [0, 1500])
  const placeAt = (x: number, z: number): Place | undefined => [...town.places, town.gate].find(p => Math.hypot(x - p.stand[0], z - p.stand[1]) < 1.5)
  /** the next place to visit: grey ones first, then those she has not played in this level */
  let goal: Place | undefined, goalKey = ''
  const ahead = () => { const k = `${town.id} ${done.length} ${progress.more.length} ${progress.level} ${progress.numbers}`; if (k !== goalKey) { goalKey = k; goal = town.next() } return goal }
  returnColour(done, true); corner.show(done.length, true); corner.garden(journeys(progress), true); lanterns.show(done, true); lanterns.object.visible = told(progress, 's_lanterns')
  const screen = new Screen(), voice = new Voice(t => screen.say(t)), SOUND = 'letters-game-sound'
  let sound: Settings = { volume: 1, spare: true }
  try { const s = JSON.parse(storage?.getItem(SOUND) ?? 'null'); if (typeof s?.volume === 'number' && s.volume >= 0 && s.volume <= 1) sound = { volume: s.volume, spare: s.spare !== false } } catch { /* a damaged setting is ignored */ }
  voice.settings(sound)
  /** A calmer picture for a weak device, chosen by a parent. */
  const LIGHT = 'letters-game-light'
  let light = (() => { try { return storage?.getItem(LIGHT) === '1' } catch { return false } })(), setLight = (_: boolean) => {}
  /** the place she chose from the list: its lesson starts on arrival, also when it was played before */
  let wanted: Place | null = null
  /** counts journeys; while one is under way nothing else can be chosen */
  let trip = 0, travelling = false
  let choosing = false, snap = false, gabiPath: Point[] = [], think = 0
  let ready = false, lesson: AbortController | null = null, left: Place | undefined, pose: { name: string; face?: Point } | null = null, gabiSpot: Point | null = null, shared = false
  const keys = new Set<string>()
  let path: Point[] = [], moved = false, /** set while a game walks her somewhere */ strolled: (() => void) | null = null
  const goTo = (p: Point) => {
    path = town.walk.route([her.position.x, her.position.z], p)
    const end = path[path.length - 1]
    marker.position.set(end[0], 0.09, end[1]); marker.visible = true
  }
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  const free = () => ready && !lesson && !choosing && !travelling
  /** Somebody she can talk to, and how high over the ground their words float. */
  interface Who { name: string; object: THREE.Object3D; up: number }
  /** on her way to talk to somebody */
  let meeting: Who | null = null
  const tap = (x: number, y: number) => {
    mouse.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
    ray.setFromCamera(mouse, camera)
    const who = view.top ? null : underFinger(ray.ray)
    const hit = ray.intersectObjects([...town.signs.filter(s => s.visible && s.material.opacity > 0.4), ...town.parts], true)[0]
    if (who && (!hit || who.far < hit.distance + 0.8)) return meet(who.who)
    if (!hit) return
    if (!view.top && corner.tap(hit.object)) { voice.chime(2); return }
    let part: THREE.Object3D | null = hit.object
    while (part && !town.parts.includes(part) && part.parent !== town.group) part = part.parent
    wanted = null; meeting = null
    const place = [...town.places, town.gate].find(p => p.node === part?.name) ?? hit.object.userData.place as Place | undefined
    if (view.top) { lookDown(false); if (place) return void travel(place).then(there => { if (there && place === town.gate) wanted = place }) }
    if (place === town.gate) wanted = place
    if (!place && part?.name.startsWith('stall_')) void voice.say(['say_n_soon'])
    goTo(part === corner.object ? CORNER.stand : place ? place.stand : part?.name === KOTEL.node ? KOTEL.stand : [hit.point.x, hit.point.z])
  }
  const ARROWS: Record<string, Point> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && choosing && !e.repeat) return closeMap()
    if (!free() || e.ctrlKey || e.metaKey || e.altKey) return
    // Whoever stands on a button with the keyboard, or lets the device write, does not move the picture with a letter. An arrow goes back to the village.
    const on = document.activeElement, busy = on instanceof HTMLElement && on.matches('input, button:focus-visible'); if (busy && e.code.startsWith('Key')) return
    if (busy && ARROWS[e.code]) on.blur()
    if (ARROWS[e.code]) { wanted = null; keys.add(e.code); path = []; e.preventDefault() }
    else if (e.code === 'KeyQ' || e.code === 'KeyE') { if (!e.repeat) view.turn(e.code === 'KeyQ' ? -Math.PI / 4 : Math.PI / 4) }
    else if (e.code === 'KeyM' && !e.repeat) lookDown(!view.top)
  })
  addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('blur', () => keys.clear())

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 260)
  scene.add(camera)
  // ---- looking around
  const seen = new Map<THREE.Object3D, THREE.Object3D[]>()
  /** Walls that do not melt away in front of her. */
  const solid = () => town.parts.flatMap(p => seen.get(p) ?? seen.set(p, (() => { const out: THREE.Object3D[] = []; p.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !m.userData.melts && !['grass', 'path'].includes(m.name)) out.push(o) }); return out })()).get(p)!)
  const sight = new THREE.Raycaster(), toCamera = new THREE.Vector3()
  const view = new View(camera, (a, b) => { sight.far = toCamera.subVectors(b, a).length(); sight.set(a, toCamera.normalize()); return sight.intersectObjects(solid(), false).length > 0 })
  const lookDown = (on: boolean) => { view.top = on; if (on) { view.focus = [0, 0]; view.pan(her.position.x, her.position.z); view.topZoom = 1; path = []; keys.clear(); marker.visible = false } }
  screen.onTop = () => { if (free()) lookDown(!view.top) }; screen.onTurn = () => { if (free()) view.turn(Math.PI / 4) }; screen.onStraight = () => view.home()
  touches(canvas, view, { free, tap, turned: () => {} })
  /** a bright pointer over her head, for finding her from above */
  const pointer = makePin(); scene.add(pointer)
  let far = 1
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 1 ? 56 : 42
    far = camera.aspect < 1 ? 1.12 : 1
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize); resize()

  // ---- lessons
  const people = new Map<string, Promise<Actor>>(), bodies = new Map<string, Promise<GLTF>>()
  /** Fifteen people share five bodies. Each has a skeleton, colours and movements of their own; the shape is in memory once. */
  const body = (from: string) => bodies.get(from) ?? bodies.set(from, within(30000, s => loadModel(from, s)).then(g => { if (from === 'chanan') archKippah(g.scene); return g }).catch(e => { bodies.delete(from); throw e })).get(from)!
  /** `who` tells apart someone who plays in a lesson and the same person living in the village. */
  const person = (name: string, who = name): Promise<Actor> => people.get(who) ?? people.set(who, body(CAST[name]?.from ?? name).then(g => {
    const dress = CAST[name]?.wear ?? {}, figure = cloneBody(g.scene)
    paint(figure, { cloth: true, animated: true, through: who !== name })
    figure.traverse(o => { o.frustumCulled = false; const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && dress[m.name]) m.color.set(dress[m.name]) })
    const hair = CAST[name]?.beard, head = hair && figure.getObjectByName('head')
    if (head) { const fur = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.95 }); for (const [x, y, z, r] of [[0, 0.02, 0.33, 0.17], [-0.15, 0.08, 0.28, 0.14], [0.15, 0.08, 0.28, 0.14], [-0.27, 0.17, 0.19, 0.11], [0.27, 0.17, 0.19, 0.11], [0, -0.1, 0.3, 0.12]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), fur); b.position.set(x, y, z); b.castShadow = true; head.add(b) } }
    const m = new THREE.AnimationMixer(figure), clips = Object.fromEntries(g.animations.map(a => [a.name, m.clipAction(a)])); let now = ''
    return { object: figure, act(n: string) { if (n === now) return; clips[now]?.fadeOut(0.2); clips[n].reset().fadeIn(now ? 0.2 : 0).play(); now = n }, update: (dt: number) => { m.update(dt) } }
  }).catch(e => { people.delete(who); throw e })).get(who)!
  const stage: World = {
    scene, camera, ticks: new Set(), load: name => person(name),
    pose: (name, face) => { pose = { name, face } }, gabiAt: p => { gabiSpot = p; think = 0 },
    walk: (p, signal) => new Promise(done => { if (signal.aborted) return done(); strolled = done; path = [p]; signal.addEventListener('abort', () => { path = []; strolled = null; done() }, { once: true }) }),
  }
  const save = () => { const r = keeper?.save() ?? 'failed'; if (r === 'old') location.reload(); else kept = r === 'ok' }
  // The game is open in another tab as well: take in what was learned there, or start over if a parent chose that.
  // During a lesson or a journey it waits; the next step afterwards takes it in.
  let news = false, /** draws the open list or page again */ reopen: (() => void) | null = null
  addEventListener('storage', e => { if (e.key !== null && e.newValue !== null && isProgressKey(e.key)) news = true; if (e.key === ABOUT || e.key === null) { const now = loadAbout(storage); for (const k of Object.keys(about)) delete about[k as keyof typeof about]; Object.assign(about, now); showAbout() } })
  /** What she told is seen in the world. */
  const showAbout = () => { keepsakes.show(about); life.kiteColour(colourOf(about.color)); renderer.shadowMap.needsUpdate = true; wake() }
  const keepAbout = () => { if (!saveAbout(about, storage)) kept = false; showAbout() }
  const catchUp = () => { news = false; if (!keeper) return; if (!keeper.sync()) location.reload(); else { returnColour(town.done()); corner.show(done.length); corner.garden(journeys(progress)); lanterns.show(done); lanterns.object.visible = told(progress, 's_lanterns'); reopen?.(); wake() } }
  /** Any lesson: everything else waits until it ends. Says whether it was new, played again, left early, or could not run. */
  const teach = async (play: (signal: AbortSignal) => Promise<boolean>): Promise<'new' | 'again' | 'left' | 'failed'> => {
    const mine = lesson = new AbortController(); meeting = null; lookingAt = null
    path = []; keys.clear(); marker.visible = false; lookDown(false); pose = { name: 'idle' }; screen.offer(null)
    let fresh = false, failed = false
    try { fresh = await play(mine.signal) } catch (e) { console.error(e); failed = !mine.signal.aborted; mine.abort(); screen.activity(null) }
    left = placeAt(her.position.x, her.position.z); lesson = null; gabiSpot = null
    if (failed) { pose = null; voice.hush(); screen.say('מַשֶּׁהוּ הִשְׁתַּבֵּשׁ. אֶפְשָׁר לְנַסּוֹת שׁוּב.'); return 'failed' }
    if (mine.signal.aborted) { pose = null; return 'left' }
    const cheer = pose = { name: 'cheer' }
    setTimeout(() => { if (pose === cheer) pose = null }, 2600)
    return fresh ? 'new' : 'again'
  }
  const arrive = async (place: Place) => {
    if (town !== letters) return count(place)
    void voice.ready(linesOf(place.id)); const level = progress.level, gifts = giftsFor(done.length), was = suggested(progress, LETTER_IDS); wanted = null
    const how = await teach(async signal => {
      if (level < MAX_LEVEL) return playPlace({ place, world: stage, voice, screen, progress, signal, save, level, coloured: () => returnColour(done) })
      // Handwriting: ץ is learned there together with צ.
      const letter = place.id === 'ץ' ? 'צ' : place.id; screen.tint(place.tint)
      await playScript({ world: stage, voice, screen, progress, save, signal, at: place.stand }, letter, 2); if (signal.aborted) return false
      const first = !done.includes(place.id), key = levelKey(level, place.id); if (first) done.push(place.id); if (!progress.more.includes(key)) progress.more.push(key)
      save(); returnColour(done); return first
    })
    if (how === 'failed') return
    if (how === 'left') return void voice.say([town.ask])
    if (how === 'new') await celebrate(place)
    await after(); const onward = arrived('place')
    const lines = how === 'new' ? ['say_colour'] : ['yes_1'], idea = suggested(progress, LETTER_IDS)
    corner.show(done.length); if (giftsFor(done.length) > gifts) lines.push('say_gift')
    if (idea && idea !== was) lines.push('say_level_up')
    if (onward) return void voice.say(lines).then(onward)
    if (!ahead()) lines.push('say_share')
    else { if (!shared) { lines.push('say_share'); shared = true } lines.push('say_next') }
    void voice.say(lines)
  }
  // ---- the story
  const set = (): Set3D => ({ view, breeze, lanterns, life, daylight, calm, done, put(x, z) { path = []; her.position.set(x, 0, z); her.rotation.y = 0; gabi.object.position.set(x + 1.5, 0, z + 0.2); gabiPath = []; think = 0; gabiSpot = [x + 1.5, z + 0.2]; snap = true } })
  const settings = (signal: AbortSignal) => ({ world: stage, voice, screen, progress, save, signal, at: [her.position.x, her.position.z] as Point })
  // ---- short conversations
  const colourOf = (c?: string) => choiceOf('color', c)?.tint
  /** Seconds of play until somebody may speak to her again, how long she has been standing, and who floats a bubble now. */
  let talkIn = 30, stood = 0, talking = false, bubble: { topic: Topic; know: boolean; who: { name: string; object: THREE.Object3D }; left: number; up: number } | null = null
  const PAUSE = 180, today = () => dayKey(new Date())
  const pictures = (() => { const all = new Map<string, string>(); return (things: string[]) => { const todo = things.filter(t => !all.has(t)).map((t): [string, THREE.Object3D] => [t, makeThing(t)]); if (todo.length) { for (const [k, v] of portraits(renderer, todo)) all.set(k, v); for (const [, o] of todo) scrap(o) } return all } })()
  const dropBubble = () => { if (!bubble) return; bubble = null; screen.wonder(null) }
  /** Who is close enough to say hello to now, and who has just been spoken to: the sign over them rests until she comes again. */
  let beside: Who | null = null, spoken: THREE.Object3D | null = null, lookingAt: { object: THREE.Object3D; left: number } | null = null, lastAsked = -1e9
  const hello = greeter(), gabiWho = (): Who => ({ name: 'gabi', object: gabi.object, up: 1.5 }), villager = (n: Neighbour): Who => ({ ...n, up: 2.3 })
  /** Everybody can be touched, not only when they float a sign. The nearest one under the finger. */
  const underFinger = (r: THREE.Ray): { who: Who; far: number } | null => {
    const all: [Who, number, number, number][] = [...residents.all.map((n): [Who, number, number, number] => [villager(n), 0, 1.9, 0.5]), [gabiWho(), 0, 0.85, 0.6]]
    if (breeze.object.scale.x > 0.5) all.push([{ name: 'wind', object: breeze.object, up: 2.6 }, -0.5, 0.5, 0.5])
    let best: { who: Who; far: number } | null = null; const on = new THREE.Vector3(), foot = new THREE.Vector3(), head = new THREE.Vector3()
    for (const [who, low, high, wide] of all) { const p = who.object.position; if (r.distanceSqToSegment(foot.set(p.x, p.y + low, p.z), head.set(p.x, p.y + high, p.z), on) > wide * wide) continue; const far = on.distanceTo(r.origin); if (!best || far < best.far) best = { who, far } }
    return best
  }
  const gap = (w: Who) => Math.hypot(w.object.position.x - her.position.x, w.object.position.z - her.position.z)
  /** She goes up to them and they talk. */
  const meet = (w: Who) => {
    if (!free()) return; wanted = null; dropBubbleOf(w); if (gap(w) < 3 || w.name === 'gabi' || w.name === 'wind') { path = []; marker.visible = false; meeting = null; return speak(w) }
    const { x, z } = w.object.position, d = gap(w), k = 1.7 / d; residents.await(w.object); goTo(town.walk.nearestFree(x + (her.position.x - x) * k, z + (her.position.z - z) * k)); marker.visible = false; meeting = w
  }
  const dropBubbleOf = (w: Who) => { if (bubble && bubble.who.object !== w.object) dropBubble() }
  /** A question if there is one and none was asked just now; otherwise a kind word. */
  const speak = (w: Who) => {
    if (!free()) return; spoken = w.object; if (beside) { beside = null; if (!bubble) screen.wonder(null) }
    if (bubble && bubble.who.object === w.object) return void converse()
    const day = today(), old = town === letters ? memory(about, day) : undefined, topic = w.name === 'wind' || performance.now() - lastAsked < 45000 ? undefined : old ?? nextTopic(about, town.id, day, ASKS[w.name])
    if (topic) { bubble = { topic, know: !!old, who: w, left: 30, up: w.up }; return void converse() }
    const line = hello(w.name === 'gabi' || w.name === 'wind' ? w.name : 'any', { evening: daylight.goal === 3, knows: (['color', 'fruit', 'animal', 'hobby', 'letter'] as const).filter(t => about[t] !== undefined).map(t => `know_${t}`) })
    lookingAt = { object: w.object, left: 2.6 }; residents.greet(w.object, 2.8); if (w.name === 'gabi') gabi.hop(); voice.hush(); voice.chime(2); void voice.say([line])
  }
  const converse = async () => {
    const b = bubble; if (!b || !free()) return; dropBubble(); talkIn = PAUSE; lastAsked = performance.now(); spoken = b.who.object; voice.hush(); let answered = false
    talking = true; if (b.who.name === 'gabi') { const [rx, rz] = [Math.cos(view.yaw), -Math.sin(view.yaw)]; gabiSpot = town.walk.nearestFree(her.position.x + rx * 1.5, her.position.z + rz * 1.5) }
    const spot = gabiSpot, how = await teach(async signal => {
      gabiSpot = spot; screen.tint('#7c4dff'); screen.activity('story', [])
      if (b.know) {
        about.told = today(); keepAbout(); const mine = choiceOf(b.topic as 'fruit', about[b.topic as 'fruit'])?.thing, shown = remembered(b.topic, about, pictures(mine ? [mine] : [])); screen.known(shown); voice.chime(3); await voice.say([`know_${b.topic}`], { signal }); await new Promise(r => setTimeout(r, 900)); screen.activity(null); answered = true; return false
      }
      const mine = new AbortController(), end = () => mine.abort(); signal.addEventListener('abort', end, { once: true }); let line: string | null = null
      screen.skip(end, 'לדלג על השאלה')
      try { line = await talk(b.topic, about, { keep: keepAbout, screen, voice, signal: mine.signal, level: progress.level, numbers: progress.numbers, pictures }) } catch (e) { if (!mine.signal.aborted) throw e } finally { screen.skip(null); screen.activity(null) }
      about.asked = { ...about.asked, [b.topic]: today() }; keepAbout()
      if (line) { answered = true; stage.pose('cheer'); const p = b.who.object.position; life.burst(p.x, 1.4, p.z, colourOf(about.color) ?? '#ffc93c', 0.8); await voice.say([line], { signal }) }
      return false
    })
    talking = false; talkIn = PAUSE; if (how !== 'failed' && !answered) { pose = null; voice.hush(); screen.say('') }
  }
  /** Now and then, while she stands and nothing else is going on, somebody would like to ask or to tell something. */
  const wonder = (dt: number, quiet: boolean, walking: boolean) => {
    if (ready && gentle && !lesson) talkIn -= dt
    stood = quiet && !walking ? stood + dt : 0
    if (bubble) {
      const { x, z } = bubble.who.object.position, near = Math.hypot(x - her.position.x, z - her.position.z) < 7
      if ((bubble.left -= dt) < 0) talkIn = PAUSE
      if (bubble.left < 0 || !near || !quiet) return dropBubble()
      const q = at.set(x, bubble.up, z).project(camera); screen.float((q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight); return
    }
    // Over whoever is close there is a small sign: here she can say hello.
    const n = quiet && !walking && ready ? residents.nearest([her.position.x, her.position.z], 4.8) : null; if (spoken && (n?.object !== spoken)) { if (!n || gap({ name: '', object: spoken, up: 0 }) > 6) spoken = null }
    const spot = n && at.set(n.object.position.x, 1.4, n.object.position.z).project(camera), next = n && spot && Math.abs(spot.x) < 0.92 && spot.z < 1 && n.object !== spoken && !lookingAt ? n : null; if (next?.object !== beside?.object) { beside = next && villager(next); screen.wonder(next ? 'hi' : null, '', () => { if (beside) meet(beside) }) }
    if (beside) { const q = at.set(beside.object.position.x, beside.up, beside.object.position.z).project(camera); screen.float((q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight) }
    if (talkIn > 0 || stood < 2.5) return
    const day = today(), who = residents.nearest([her.position.x, her.position.z], 5), old = town === letters ? memory(about, day) : undefined
    const topic = old ?? nextTopic(about, town.id, day, who ? ASKS[who.name] : undefined); if (!topic) { talkIn = 60; return }
    const asker = who && !['name', 'mood', 'cat'].includes(topic) ? villager(who) : gabiWho(); if (Math.hypot(asker.object.position.x - her.position.x, asker.object.position.z - her.position.z) > 6) return
    beside = null; bubble = { topic, know: !!old, who: asker, left: 30, up: asker.up }; screen.wonder(old ? 'know' : 'ask', asker.name === 'gabi' ? 'גבי' : 'מישהו', () => void converse())
  }
  /** The colour has just come back: a short flight around the place, and its lantern lights up. */
  const celebrate = (place: Place) => teach(async signal => { await playColour(settings(signal), set(), place, town === letters && lanterns.object.visible); return false })
  /** One part of the story, behind a curtain so that nobody jumps. Once it was shown it is not shown by itself again. */
  const tell = async (id: Chapter) => {
    let play: Promise<unknown> = Promise.resolve()
    travelling = true; await screen.curtain(() => { travelling = false; residents.behind(); if (id === 's_lanterns') lanterns.object.visible = false; play = teach(signal => playChapter(settings(signal), set(), id).then(() => false)) }); await play
    if (!told(progress, id)) { progress.more.push(id); save() }
    lanterns.object.visible = told(progress, 's_lanterns'); lanterns.show(done)
  }
  /** After every finished lesson or game it is a little later in the village, and sometimes the story goes on. */
  const after = async () => { daylight.later(); const id = waiting(progress, town.id, town.done().length); if (id && !lesson && !choosing && !travelling) await tell(id) }
  /** A part of the story she has already seen, once more. */
  const watch = async (id: Chapter) => {
    const market = id === 's_market', back = daylight.goal
    if (market !== (town !== letters) && !(await cross())) return
    await tell(id); daylight.goal = back; if (free()) openMap('books', false)
  }
  /** One stall in the street of numbers. */
  const count = async (place: Place) => {
    const level = progress.numbers; wanted = null
    const how = await teach(async signal => (await within(30000, numberLessons)).playStall({ world: stage, voice, screen, progress, save, signal, at: place.stand, about }, place, level, () => returnColour(coloured(progress))))
    if (how === 'failed') return
    if (how === 'left') return void voice.say([town.ask])
    const all = OPEN.every(id => starsAt(progress, id).includes(level))
    if (how === 'new') await celebrate(place)
    await after(); const onward = arrived('stall'); if (onward) return void voice.say([how === 'new' ? 'say_colour' : 'yes_1']).then(onward)
    void voice.say([how === 'new' ? 'say_colour' : 'yes_1', ...(all && level < 3 ? ['say_level_up'] : []), ...(shared ? [] : ['say_n_share']), ...(ahead() ? [town.ask] : [])]); shared = true
  }
  /** Through the gate into the other world, or straight to one of its places. Behind the curtain the worlds change over. */
  const cross = async (to?: Place): Promise<boolean> => {
    if (travelling) return false
    if (town === letters && far100.state !== 'ready') { if (!(await waitFor(far100))) return false; await Promise.race([post.prepare(scene, camera).then(() => post.warm(numbers!.group)), new Promise(r => setTimeout(r, 1800))]); if (travelling) return false }
    const next = town === letters ? numbers! : letters, door = next.gate.stand, at: Point = to ? [to.stand[0] - 2.5, to.stand[1] + 1] : [door[0] + (next === letters ? 0.6 : 1.8), door[1] + 1.6], first = next !== letters && !coloured(progress).length
    travelling = true; ++trip; path = []; keys.clear(); wanted = null; marker.visible = false; screen.offer(null); voice.hush(); lookDown(false)
    await screen.curtain(() => {
      residents.behind(); town.group.visible = false; town = next; town.group.visible = true; goalKey = ''; left = town.gate
      const [x, z] = town.walk.nearestFree(...at); her.position.set(x, 0, z); gabi.object.position.set(x + 0.8, 0, z); gabiPath = []; think = 0; snap = true
      view.ground = town.view; view.home()
      if (town === letters) colourLand(); else colourLand(town.places, [[town.gate.centre[0], town.gate.centre[1], 2.6]])
      returnColour(town.done(), true); renderer.shadowMap.needsUpdate = true; quality.again(); wake()
    })
    void voice.preload(town.id).then(() => { if (town === letters) return voice.ready(linesOf(ahead()?.id)) })
    travelling = false
    if (!to) void voice.say([first ? 'say_n_hello' : town.ask])
    return true
  }
  /** Vowel marks and handwriting are learned wherever she stands. Afterwards the list opens again, with one more in colour. */
  const study = async (tab: Tab, id: string) => {
    await leaveKotel(); const at: Point = [her.position.x, her.position.z]; voice.hush()
    const how = await teach(signal => { const setting = { world: stage, voice, screen, progress, save, signal, at }; screen.tint(tintOf(id)); return tab === 'vowels' ? playVowel(setting, markOf(id)) : playScript(setting, id) })
    if (how === 'failed') return
    if (how === 'left') return void voice.say([town.ask])
    await after(); await voice.say(['yes_1']); if (free() && !path.length) openMap(tab, false)
  }
  const LETTER_IDS = PLACES.map(p => p.id)
  /** The Kotel stays a quiet place: lessons and games chosen there open back in the middle of the village. */
  const leaveKotel = async () => { if (town === letters && her.position.z < -12.5) await travel({ stand: [0, 0.5] }) }
  const play = async (game: string) => {
    // The path of a hundred is played on the street itself.
    if (game === 'track') { const stand = stoneAt(1); if (town === letters ? !(await cross({ ...HOME_GATE, stand })) : !(await travel({ stand }))) return }
    await leaveKotel(); const at: Point = [her.position.x, her.position.z]; voice.hush()
    const how = await teach(signal => { const setting = { world: stage, voice, screen, progress, save, signal, at }; return game === 'warm' ? playWarmUp(setting) : ['track', 'nbingo', 'nenvelopes'].includes(game) ? within(30000, numberGames).then(m => m.playNumberGame(setting, game as NumberGame)) : playGame(setting, game as Game) })
    if (how === 'failed') return
    if (how === 'left') return void voice.say([town.ask])
    await after(); const onward = arrived(game === 'warm' ? 'warm' : 'game'); if (onward) return onward()
    await voice.say(['yes_1']); if (free() && !path.length) openMap('games', false)
  }
  /** A little book is read in the square at home, where there is room for it. */
  const read = async (id: string) => {
    if (town !== letters && !(await cross({ ...GATE, stand: [2.5, -0.5] }))) return
    await travel({ stand: [0, 0.5] }); voice.hush(); path = []; marker.visible = false; const book = BOOKS.find(b => b.id === id)!; her.position.set(0, 0, 0.5)
    const how = await teach(signal => readBook(settings(signal), book, { view, life, daylight, calm }))
    if (how === 'failed') return
    if (how === 'left') return void voice.say([town.ask])
    await after(); const onward = arrived('book'); if (onward) return onward()
    await voice.say(['yes_1']); if (free() && !path.length) openMap('books', false)
  }
  // ---- the journey of the day
  let halts: Halt[] = [], halt = 0
  /** What follows when this was the kind of stop she was sent to; otherwise nothing. Another letter or another book is just as good. */
  const arrived = (kind: Halt['kind']) => { if (halts[halt]?.kind !== kind) return null; halt++; return () => { if (free()) void showTrip() } }
  const showTrip = async () => {
    if (halts.length && halt >= halts.length) { // the end: a flower grows in her corner, and the day may end here
      halts = []; halt = 0; progress.more.push(journeyKey(progress, dayKey(new Date()))); save(); daylight.goal = 3
      if ((town === letters || await cross()) && await travel(CORNER)) { const pause = (ms: number) => new Promise(r => setTimeout(r, ms)); for (let i = 0; path.length && i < 80; i++) await pause(100); if (!free()) return; pose = { name: 'idle' }; await pause(700); const at = corner.garden(journeys(progress)); if (at) life.burst(at[0], 0.6, at[1], '#ff7fb0', 0.8); pose = { name: 'cheer' }; voice.chime(5); void voice.say(['trip_done']); setTimeout(() => { if (pose?.name === 'cheer') pose = null }, 3000) }
      return
    }
    const fresh = !halts.length; if (fresh) { halts = journeyOf(progress, dayKey(new Date()), letters.next()?.id, LETTER_IDS); halt = 0; daylight.goal = 0 }
    choosing = true; keys.clear(); path = []; screen.offer(null); lookDown(false); reopen = null; voice.hush()
    const face = (h: Halt) => h.kind === 'warm' ? { icon: svg('envelopes'), label: 'נִזְכָּרוֹת', tint: '#ff8a1f' } : h.kind === 'place' ? { icon: h.id, label: 'אוֹת', tint: tintOf(h.id) } : h.kind === 'stall' ? { icon: svg('nbingo'), label: 'מִסְפָּרִים', tint: '#19b5a5' } : h.kind === 'book' ? { icon: coverOf(BOOKS.find(b => b.id === h.id)!) ? `<img src="${coverOf(BOOKS.find(b => b.id === h.id)!)}" alt="">` : svg('books'), label: 'סֵפֶר', tint: BOOKS.find(b => b.id === h.id)!.tint } : { icon: svg(h.id), label: 'מִשְׂחָק', tint: '#e8407f' }
    const now = halts[halt]; screen.trail(halts.map(face), halt, () => { closeMap(); void go(now) }, about.name)
    void voice.say([halt ? now.kind === 'book' ? 'trip_book' : now.kind === 'place' || now.kind === 'stall' ? 'trip_new' : 'yes_1' : 'trip_hello'])
  }
  const go = async (h: Halt) => {
    if (h.kind === 'warm') return play('warm')
    if (h.kind === 'game') return play(h.id)
    if (h.kind === 'book') return read(h.id)
    const to = (h.kind === 'place' ? PLACES : STALL_PLACES).find(p => p.id === h.id)!, home = h.kind === 'place'
    if ((home ? town === letters || await cross(to) : town !== letters || await cross(to)) && (!home || isHere(to) || await waitFor(south)) && await travel(to)) wanted = to
  }
  screen.onTrip = () => { if (free()) void showTrip() }
  /** The cover of a book. */
  const coverOf = (b: { cover: string }) => { if (bare) return undefined; const t = COVER[b.cover] ?? b.cover; return pictures([t]).get(t) } // drawing them would stop a computer without a graphics card for seconds
  /** Draws the covers one by one while nobody waits for anything, so the list of books opens at once. */
  const drawCovers = async () => { const all = [...BOOKS.map(b => () => coverOf(b)), ...Object.values(CHOICES).flat().flatMap(c => 'thing' in c && c.thing ? [() => pictures([c.thing!])] : [])]
    for (const draw of all) { do await new Promise(r => setTimeout(r, 350)); while (!!lesson || travelling || moving || choosing); draw() } }
  const openParents = () => {
    voice.hush(); screen.say(''); choosing = true; reopen = openParents; parentPage(screen.page('grown'), progress, sound, light, kept, {
      change: s => { sound = s; voice.settings(s); try { storage?.setItem(SOUND, JSON.stringify(s)) } catch { /* not kept */ } },
      light: on => { light = on; setLight(on); try { storage?.setItem(LIGHT, on ? '1' : '0') } catch { /* not kept */ } },
      reset: () => { if (storage && !startOver(storage)) return false; saveAbout({}, storage); location.reload(); return true },
    }, { about, save: keepAbout })
  }
  const GAMES: Stop[] = ([['envelopes', 'מַעֲטָפוֹת'], ['bingo', 'בִּינְגוֹ'], ['bridge', 'הַגֶּשֶׁר'], ['candles', 'נֵרוֹת'], ['track', 'מַסְלוּל הַמֵּאָה'], ['nbingo', 'בִּינְגוֹ תַּרְגִּילִים'], ['nenvelopes', 'מַעַטְפוֹת תַּרְגִּילִים'], ['corner', 'הַפִּנָּה שֶׁלִּי']] as const).map(([id, label]) => ({ id, face: id, label, tint: '', state: 'open' }))
  const tintOf = (letter: string) => PLACES.find(p => p.id === letter)?.tint ?? '#7c4dff'
  screen.onExit = () => lesson?.abort(); screen.onRepeat = () => voice.repeat()
  screen.onAgain = () => { const p = placeAt(her.position.x, her.position.z); if (p && isHere(p) && !lesson && !travelling) shelf = null, void (p === town.gate ? cross() : arrive(p)) }

  // ---- choosing a letter from the list: near places are walked to, far ones reached through a soft curtain
  let endGuide: (() => void) | null = null
  const closeMap = () => { if (note.textContent?.normalize() === textOf('trip_hello').normalize()) screen.say(''); const end = endGuide; endGuide = null; if (choosing && !end) screen.say(''); reopen = null; choosing = false; screen.clear(); end?.() }
  /** How to play and what can be chosen: before the first game, and whenever she asks. */
  const HELPED = 'letters-game-help'
  const openGuide = (hello = false): Promise<void> => new Promise(done => {
    choosing = true; keys.clear(); path = []; screen.offer(null); lookDown(false)
    const stop = guide(screen.page('guide'), voice, closeMap, hello, kept)
    endGuide = () => { stop(); try { storage?.setItem(HELPED, '1') } catch { /* it opens again next time */ } done() }
  })
  screen.onDay = () => { daylight.goal = daylight.goal < 3 ? 3 : 0 }
  screen.onHelp = () => { if (free()) void openGuide().then(() => { if (free()) void voice.say([town.ask]) }) }
  /** The southern places are still on their way, or did not arrive: she sees that, can wait or try again, and can always leave. True when they are here. */
  const isHere = (p: { stand: Point }) => town !== letters || p.stand[1] < SOUTH || south.state === 'ready'
  const waitFor = (what: Later) => new Promise<boolean>(done => {
    choosing = true; keys.clear(); path = []; screen.offer(null); lookDown(false); voice.hush(); let open = true
    const end = (ok: boolean) => { if (!open) return; open = false; done(ok) }
    const show = screen.waiting(() => { show(true); void ask() }); show(true)
    const ask = () => what.get().then(ok => { if (!open) return; if (ok) { end(true); closeMap() } else show(false) })
    endGuide = () => end(false); void ask()
  })
  /** The list she chose from last. It opens there again, until she walks somewhere by herself. */
  let shelf: Tab | null = null
  const openMap = (tab: Tab = shelf ?? (town === letters ? 'letters' : 'numbers'), speak = true) => {
    choosing = true; keys.clear(); path = []; screen.offer(null); lookDown(false); reopen = () => openMap(tab, false)
    const next = tab === 'letters' ? letters.next() : undefined, stall = tab === 'numbers' ? nextStall(progress) : undefined, abc = [...PLACES].sort((a, b) => ALEFBET.indexOf(a.id) - ALEFBET.indexOf(b.id)), more = (id: string) => progress.more.includes(id) ? 'done' as const : 'open' as const
    const stops = tab === 'letters' ? abc.map(p => ({ id: p.id, face: p.id, label: `האות ${p.id}`, tint: p.tint, ...(stars => ({ state: stateOf(stars, progress.level, p === next), stars }))(starsOf(progress, p.id)) }))
      : tab === 'games' ? GAMES
      : tab === 'books' ? [...BOOKS.map(b => ({ id: b.id, face: 'books', label: titleOf(b), tint: b.tint, state: more(bookKey(b.id)), picture: coverOf(b) })), ...CHAPTERS.filter(c => told(progress, c.id)).map(c => ({ id: c.id, face: 'film', label: c.title, tint: '#4a55a8', state: 'open' as const }))]
      : tab === 'numbers' ? STALLS.filter(s => OPEN.includes(s.id)).map(s => { const stars = starsAt(progress, s.id); return { id: s.id, face: s.face, label: s.name, tint: s.tint, drawing: stallPicture(s), state: stateOf(stars, progress.numbers, s.id === stall), stars } })
      : tab === 'vowels' ? MARKS.map(m => ({ id: m.id, face: wear(m.id === 'chataf' ? 'ח' : 'א', m.sign), label: m.name, tint: m.tint, state: more(`m_${m.id}`) }))
        : abc.filter(p => p.id !== 'ץ').map(p => ({ id: p.id, face: p.id, label: `האות ${p.id} בכתב`, tint: p.tint, state: more(`k${p.id}`) }))
    screen.letters(tab, stops, id => {
      closeMap(); shelf = tab
      if (tab === 'letters') { const p = PLACES.find(p => p.id === id)!; void (async () => { if ((town === letters || await cross(p)) && (isHere(p) || await waitFor(south)) && await travel(p)) wanted = p })() }
      else if (tab === 'numbers') void (async () => { const there = STALL_PLACES.find(p => p.id === id)!; if ((town !== letters || await cross(there)) && await travel(there)) wanted = there })().catch(e => { console.error(e); screen.say('מַשֶּׁהוּ הִשְׁתַּבֵּשׁ. אֶפְשָׁר לְנַסּוֹת שׁוּב.') })
      else if (tab === 'books') void (id.startsWith('s_') ? watch(id as Chapter) : read(id)).catch(e => { console.error(e); screen.say('מַשֶּׁהוּ הִשְׁתַּבֵּשׁ. אֶפְשָׁר לְנַסּוֹת שׁוּב.') })
      else if (id === 'corner') void (async () => (town === letters || await cross()) && travel(CORNER))().then(there => { if (there) void voice.say(['say_corner']) })
      else if (tab === 'games') void play(id).catch(e => { console.error(e); screen.say('מַשֶּׁהוּ הִשְׁתַּבֵּשׁ. אֶפְשָׁר לְנַסּוֹת שׁוּב.') }); else void study(tab, id)
    }, t => openMap(t), {
      ...(tab === 'numbers' ? {
        levels: LEVEL_NAMES, level: progress.numbers, hint: progress.numbers < 3 && OPEN.every(id => starsAt(progress, id).includes(progress.numbers)) ? progress.numbers + 1 : null,
        setLevel: (n: number) => { progress.numbers = n; save(); openMap(tab, false); void voice.say([`nlvl_${n}`]) },
      } : { levels: LEVELS.map(l => l.name), level: progress.level, hint: suggested(progress, LETTER_IDS), setLevel: (n: number) => { progress.level = n; save(); openMap(tab, false); void voice.say([`lvl_${n}`]) } }),
      parents: openParents,
    })
    if (speak) void voice.say([tab === 'letters' ? 'say_map' : `tab_${tab}`])
  }
  screen.onMap = () => { if (travelling) return; if (choosing) closeMap(); else if (ready && !lesson) openMap() }
  /** True when she is on her way there; false when something else was chosen meanwhile. */
  async function travel(place: { stand: Point }): Promise<boolean> {
    const mine = ++trip; voice.hush(); wanted = null; left = undefined; const from: Point = [her.position.x, her.position.z], way = [from, ...town.walk.route(from, place.stand)]
    let far = 0; for (let i = 1; i < way.length; i++) far += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1])
    if (far > 14) {
      travelling = true; path = []; keys.clear()
      await screen.curtain(() => {
        residents.behind()
        // the point five steps before the end of the way
        let rest = 5, i = way.length - 1
        while (i > 1 && Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]) < rest) { rest -= Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); i-- }
        const [a, b] = [way[i], way[i - 1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k = Math.min(1, rest / d)
        her.position.x = a[0] + (b[0] - a[0]) * k; her.position.z = a[1] + (b[1] - a[1]) * k
        gabi.object.position.set(her.position.x + 0.8, 0, her.position.z); gabiPath = []; think = 0; snap = true
      })
      travelling = false
      if (mine !== trip) return false
    }
    goTo(place.stand); return true
  }

  // ---- every frame
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const SPEED = 3.3
  let shown = 0, gabiSpeed = 0
  let growing = false, moving = false, lampAge = 0, navAge = 0, buttons: [number, number, number, number] | null = null, /** the voices and the people of the lessons have arrived */ gentle = false
  // Whether somebody standing at this spot would be in the picture. Walls are not asked: better once too careful.
  const frame = new THREE.Frustum(), eye = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.35)
  const lessonEye = new THREE.PerspectiveCamera(), inView = (x: number, z: number, cam = camera) => { ball.center.set(x, 1, z); return frame.setFromProjectionMatrix(eye.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsSphere(ball) }
  const residents = new Residents(name => person(name, `${name} at home`), o => { scene.add(o) }, inView)
  
  // At the beginning of a lesson the camera still turns: whoever comes must be outside of both pictures.
  stage.seen = (x, z) => !view.film && (inView(x, z) || inView(x, z, view.inLesson(lessonEye, [her.position.x, her.position.z], far, placeAt(her.position.x, her.position.z)?.aside ?? 0))); stage.free = (x, z) => !town.walk.blocked(x, z); stage.farewell = a => !view.film && residents.farewell(a); stage.recall = a => residents.recall(a)
  const at = new THREE.Vector3(), POSTS = [28.4, 44.4, 60.4].flatMap(z => [-6.2, 6.2].map(x => [x, 2.3, z, 1.5] as [number, number, number, number]))
  /** What gives light in the evening: the lamp posts, the lanterns, and every place that has its colour back. */
  const homeLamps = () => [...POSTS, [8.1, 2.4, 6.9, 1.4], ...(lanterns.object.visible ? [[-3, 3.6, -3.6, 0.12 * lanterns.lit], [3.6, 3.6, -3.6, 0.12 * lanterns.lit]] : []), ...PLACES.filter(p => done.includes(p.id)).map(p => [p.stand[0], 2.2, p.stand[1] - 1.4, 1])] as [number, number, number, number][]
  const streetLamps = STALL_PLACES.map(p => [p.centre[0], 2.3, p.centre[1] + 0.9, 1.5] as [number, number, number, number])
  function step(dt: number, t: number) {
    // her
    let vx = 0, vz = 0
    for (const k of keys) { vx += ARROWS[k][0]; vz += ARROWS[k][1] }
    if (vx || vz) { [vx, vz] = view.toWorld(vx, vz); if (view.top) { view.pan(vx * dt * 14, vz * dt * 14); vx = vz = 0 } }
    const p = her.position, before: Point = [p.x, p.z]
    if (lesson && !strolled) { /* she stays for the lesson */ }
    else if (!lesson && (vx || vz)) {
      const n = SPEED * dt / Math.hypot(vx, vz);
      [p.x, p.z] = town.walk.slide(before, vx * n, vz * n); marker.visible = false; meeting = null
    } else {
      let left = SPEED * dt
      while (path.length && left > 0) {
        const dx = path[0][0] - p.x, dz = path[0][1] - p.z, d = Math.hypot(dx, dz)
        if (d <= left) { [p.x, p.z] = path.shift()!; left -= d } else { p.x += dx / d * left; p.z += dz / d * left; left = 0 }
      }
      if (!path.length) { marker.visible = false; const f = strolled; strolled = null; f?.() }
    }
    const dx = p.x - before[0], dz = p.z - before[1], walking = Math.hypot(dx, dz) > 1e-4
    if (walking && !lesson) pose = null
    act(walking ? 'walk' : pose?.name ?? 'idle')
    actions.walk.timeScale = 1.45
    if (walking) {
      her.rotation.y = turn(her.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12))
      if (!moved) { moved = true }
    } else if (lookingAt && !lesson) { const o = lookingAt.object.position; her.rotation.y = turn(her.rotation.y, Math.atan2(o.x - p.x, o.z - p.z), 1 - Math.exp(-dt * 8)) }
    else if (pose || !moved) her.rotation.y = turn(her.rotation.y, lesson ? 0 : view.yaw, 1 - Math.exp(-dt * 8))
    if (lookingAt && (walking || (lookingAt.left -= dt) < 0)) lookingAt = null
    const here = placeAt(p.x, p.z)
    if (left && here !== left) left = undefined
    const resting = ready && !lesson && !travelling && !walking && !path.length && !view.top
    if (here && !choosing && resting && !isHere(here) && here !== left) { left = here; void waitFor(south).then(ok => { if (ok) left = undefined }) }
    else if (here && !choosing && resting && isHere(here) && (here === wanted || (here !== town.gate && here !== left && !town.done().includes(here.id)))) { if (here === town.gate || here !== wanted) shelf = null; if (here === town.gate) { left = here; wanted = null; void cross() } else void arrive(here) }
    screen.offer(here && isHere(here) && resting && !lesson && !choosing ? here.title ?? here.face ?? here.id : null)

    // Gabi keeps a few steps ahead of her, on the way to the next grey place
    const g = gabi.object.position, next = ahead()
    if ((think -= dt) <= 0) {
      think = 0.4
      // Standing still: he waits beside her, on the side of the next place, always in view.
      const [rx, rz] = view.toWorld(1, 0), [bx, bz] = view.toWorld(0, 1), toNext: Point = next ? [next.stand[0] - p.x, next.stand[1] - p.z] : [1, 1]
      const side = toNext[0] * rx + toNext[1] * rz < 0 ? -1.5 : 1.5, back = toNext[0] * bx + toNext[1] * bz < 0 ? -0.4 : 0.4
      let goal: Point = [p.x + side * rx + back * bx, p.z + side * rz + back * bz]
      if (gabiSpot) goal = gabiSpot
      else if (next && walking) {
        const way = [[p.x, p.z] as Point, ...town.walk.route([p.x, p.z], next.stand)]
        let ahead = 3
        for (let i = 1; i < way.length; i++) {
          const a = way[i - 1], b = way[i], d = Math.hypot(b[0] - a[0], b[1] - a[1])
          if (d >= ahead || i === way.length - 1) { const k = d ? Math.min(1, ahead / d) : 0; goal = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; break }
          ahead -= d
        }
        if (Math.hypot(goal[0] - p.x, goal[1] - p.z) < 1.4) goal = [next.stand[0] + 1.4, next.stand[1] + 0.3]
      }
      gabiPath = Math.hypot(goal[0] - g.x, goal[1] - g.z) > 0.5 ? town.walk.route([g.x, g.z], goal) : []
    }
    const to = gabiPath[0], gd = to ? Math.hypot(to[0] - g.x, to[1] - g.z) : 0
    gabiSpeed += ((to ? Math.min(5, 1.5 + gd * 1.6) : 0) - gabiSpeed) * (1 - Math.exp(-dt * 7))
    if (to) {
      const m = Math.min(gd, gabiSpeed * dt)
      if (gd > 1e-3) { g.x += (to[0] - g.x) / gd * m; g.z += (to[1] - g.z) / gd * m; gabi.object.rotation.y = turn(gabi.object.rotation.y, Math.atan2(to[0] - g.x, to[1] - g.z), 1 - Math.exp(-dt * 9)) }
      if (gd - m < 0.06) gabiPath.shift()
    } else gabi.object.rotation.y = turn(gabi.object.rotation.y, next && moved && !lesson ? Math.atan2(next.stand[0] - g.x, next.stand[1] - g.z) : Math.atan2(p.x - g.x, 2), 1 - Math.exp(-dt * 4))
    gabi.move(t, gabiSpeed, calm)

    // colour, signs, marker
    growing = growColour(dt); moving = walking || gabiSpeed > 0.1 || travelling
    // סוּפוֹנִית flies along once they are friends, and stays away from the lessons
    if (!view.film) { const friend = told(progress, 's_sorry') && !lesson && ready, up = !friend || !breeze.object.visible; breeze.here = friend || breeze.object.position.y < 11 ? told(progress, 's_sorry') ? 0.82 : 0 : 0; breeze.goal.set(g.x + (up ? 3 : 0.45), up ? 13 : 1.75, g.z - 0.5); life.kites(town === letters && told(progress, 's_kites')); life.rise.value += ((told(progress, 's_party') && air.value.y > 0.7 ? 0.3 : 0) - life.rise.value) * Math.min(1, dt) }
    const share = quality.now.life
    if (residents.step(dt, [p.x, p.z], town.places, town.done(), town.walk, ready && gentle ? (share >= 1 ? 3 : share > 0.6 ? 2 : share > 0.4 ? 1 : 0) : 0, view.film || travelling ? 'hold' : lesson && !talking ? 'clear' : 'live', calm)) moving = true
    if (meeting) { residents.await(meeting.object); if (!path.length && !walking) { const w = meeting; meeting = null; if (gap(w) < 4) speak(w) } }
    herAt.value.set(p.x, 1.15, p.z, herAt.value.w + ((lesson ? 2.6 : 0.75) - herAt.value.w) * Math.min(1, dt * 4))
    shown = Math.min(1, shown + (title.classList.contains('gone') ? dt * 1.6 : 0))
    for (const f of [...stage.ticks]) f(dt, t)
    street?.step(town === letters ? null : stoneNear(p.x, p.z), dt, calm)
    for (const s of town.signs) {
      const place = s.userData.place, isNext = place === next, near = placeAt(p.x, p.z) === place
      // A sign standing between the camera and her steps aside.
      const a = camera.position, ax = p.x - a.x, ay = 1.2 - a.y, az = p.z - a.z, L2 = ax * ax + ay * ay + az * az
      const k = ((s.position.x - a.x) * ax + (s.position.y - a.y) * ay + (s.position.z - a.z) * az) / L2
      const off = Math.hypot(a.x + ax * k - s.position.x, a.y + ay * k - s.position.y, a.z + az * k - s.position.z)
      s.material.opacity += ((lesson ? 0 : shown) * (!view.top && ((k > 0 && k < 0.95 && off < 2) || a.distanceTo(s.position) < 6.5) ? 0 : 1) - s.material.opacity) * Math.min(1, dt * 8)
      s.position.y = place.sign[1] + (calm ? 0 : Math.sin(t * 1.6 + place.sign[0]) * 0.12)
      sizeSign(s, near, view.high * view.topZoom, isNext && !calm ? 1 + 0.08 * Math.sin(t * 3.4) : 1)
    }
    if (marker.visible) { const k = calm ? 0 : (t * 1.4) % 1; marker.scale.setScalar(0.8 + k * 0.7); (marker.material as THREE.MeshBasicMaterial).opacity = 0.95 - k * 0.6 }

    if (town === letters) { corner.move(dt, t, calm, Math.hypot(p.x - CORNER.centre[0], p.z - CORNER.centre[1]) < 34); if (!calm) chanukiah?.move(t) }

    // camera
    view.update(dt, [p.x, p.z], { far, lesson: !!lesson, aside: lesson ? here?.aside ?? 0 : 0, snap }); snap = false
    const fog = scene.fog as THREE.Fog; fog.near = 38 + view.high * 60; fog.far = 130 + view.high * 60
    pointer.visible = view.high > 0.3 && ready
    if (pointer.visible) { const k = (1.6 + 1.8 * view.topZoom) * (1 + (calm ? 0 : 0.06 * Math.sin(t * 4))); pointer.position.set(p.x, 1.7, p.z); pointer.scale.set(k * 0.76, k, 1); pointer.material.opacity = Math.min(1, view.high * 1.4 - 0.4) }
    if ((navAge -= dt) < 0) { navAge = 0.5; const n = document.querySelector('.nav:not([hidden])')?.getBoundingClientRect(); buttons = n ? [n.left, 0, n.right, n.bottom] : null }
    nearer.value = 1.7 + view.high * 9; camera.updateMatrixWorld()
    for (const s of town.signs) { dodge(s, camera, buttons, Math.min(1, dt * 7)); s.material.color.setScalar(1 - 0.4 * daylight.night) } // in the evening the glow would wash the letters away
    wonder(dt, resting && !choosing && !lesson, walking)
    screen.looking(ready && !lesson && !choosing && !travelling, view.top, view.changed, view.shownYaw, daylight.goal === 3, !!done.length)

    // the sky, the sun's shadows and the small leaves and grass follow her
    sky.dome.position.set(camera.position.x, 0, camera.position.z)
    const [ax, az] = view.top ? view.focus : [p.x, p.z], cx = Math.round(ax / 4) * 4, cz = Math.round(Math.max(0, az) / 4) * 4
    const turned = daylight.move(dt)
    if (turned || sun.target.position.x !== cx || sun.target.position.z !== cz) { sun.target.position.set(cx, 0, cz); sun.position.set(cx, 0, cz).add(daylight.from); renderer.shadowMap.needsUpdate = true }
    life.step(at.set(ax, 0, az), view.high > 0.6 ? 0.3 : share, calm); lanterns.step(dt, t, calm); breeze.step(dt, t, calm, camera.position)
    if ((lampAge -= dt) < 0) { lampAge = 0.25; lampsNear(town === letters ? homeLamps() : streetLamps, ax, az, lesson ? 1.1 : 0.55) }
    // Grass blades are too small to see from above; what is behind her is skipped by the camera itself.
    const southward = Math.cos(view.shownYaw) < 0.75, reach = southward ? 22 : 8
    if (town !== letters) { for (const m of [...town.lawns.map(l => l.mesh), ...town.leaves]) m.visible = view.high < 0.6 } else lawns.forEach((l, i) => { l.mesh.visible = view.high < 0.6 && l.to > p.z - 17 && (i ? lawns[i - 1].to : -26) < p.z + reach })
    if (town === letters) for (const l of leaves) { const b = l.boundingSphere!; l.visible = view.high < 0.6 && b.center.z + b.radius > p.z - 30 && b.center.z - b.radius < p.z + (southward ? 26 : 8) }
  }

  const timer = new THREE.Timer()
  timer.connect(document)
  /** Behind an open list or page nothing needs to move. Once everything has settled the picture stays, until something calls `wake`. */
  const SETTLE = 3000
  let restless = 0, asleep = false
  const wake = () => { restless = performance.now() }
  let touched = performance.now(); for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(e, () => { touched = performance.now() }, { passive: true, capture: true })
  const still = (now: number) => { if (!choosing || lesson || travelling || growing || stage.ticks.size) restless = now; return now - restless > SETTLE }
  addEventListener('resize', wake); document.addEventListener('visibilitychange', wake); canvas.addEventListener('webglcontextrestored', wake)
  const quality = new Quality(light, () => settle(), bare), dense = new Map<THREE.InstancedMesh, number>()
  // Only the world is affected: letters, cards and the writing page stay sharp.
  settle = () => {
    const q = quality.now, ratio = q.ratio(innerWidth, innerHeight, devicePixelRatio)
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
    for (const m of [letters, ...(numbers ? [numbers] : [])].flatMap(t => [...t.lawns.flatMap(l => [l.mesh, ...l.mesh.children as THREE.InstancedMesh[]]), ...t.leaves])) { if (!dense.has(m)) dense.set(m, m.count); m.count = Math.ceil(dense.get(m)! * q.plants) }
    if (sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null }
    post.on = q.glow; renderer.shadowMap.needsUpdate = true; wake()
  }
  let area = innerWidth * innerHeight
  settle(); addEventListener('resize', () => { const now = innerWidth * innerHeight; if (Math.abs(now / area - 1) > 0.25) { area = now; quality.again() } settle() })
  setLight = on => { quality.light = on; settle() }
  let shadowAge = 0, last = 0, clock = 0
  const draw = () => { post.glow = daylight.glow; post.render(scene, camera) }
  // The device prepares its materials side by side before the first picture, instead of one after another during it.
  await Promise.race([post.prepare(scene, camera), new Promise(r => setTimeout(r, 6000))])
  renderer.setAnimationLoop(now => {
    if (news && !lesson && !travelling) catchUp()
    if (quality.skip(now - last)) return
    // Nobody has touched anything for a while: the wind goes on, only with fewer pictures, and the battery lasts longer.
    const lazy = now - touched > 60000 && !lesson && !travelling && !path.length && !view.film
    if (lazy && now - last < 47) return
    timer.update(now)
    if (still(now)) { asleep = true; return }
    if (asleep || lazy) { asleep = false; quality.forget() } else quality.frame(now - last, document.visibilityState === 'visible')
    last = now
    // A clock of its own: after a rest the clouds and the grass go on from where they stopped.
    const dt = Math.min(timer.getDelta(), 0.1), t = clock += dt
    sky.time.value = calm ? 0 : t; air.value.x = sky.time.value
    if (sails && !calm) sails.rotation.z = t * 0.35
    step(dt, t); mixer.update(dt)
    // Shadows are a large part of the work. They follow closely while something walks or plays, and a little more slowly while she stands.
    if (++shadowAge >= quality.now.shadowEvery[lesson || moving ? 0 : 1]) { renderer.shadowMap.needsUpdate = true; shadowAge = 0 }
    draw()
  })
  if (import.meta.env.DEV) Object.assign(window, { dev: {
    camera, renderer, scene, her, view, gabi: gabi.object, done, goTo, voice, stage, far100, cross, openMap, play: (id: string) => { const p = town.places.find(p => p.id === id); if (p) { her.position.set(p.stand[0], 0, p.stand[1]); return arrive(p) } }, get town() { return town }, get lesson() { return !!lesson }, gardens, south, people, travel, renderInfo: renderer.info, screen, progress,
    /** run the game forward without waiting for the screen */
    skip(s: number) { for (let i = 0; i < s * 30; i++) { step(1 / 30, i / 30); mixer.update(1 / 30) } renderer.shadowMap.needsUpdate = true; draw() }, daylight, post, quality, tell, about, keepsakes, residents, /** somebody asks now */ wonder: (topic?: Topic) => { talkIn = 0; if (topic) { for (const k of Object.keys(about.asked ?? {})) delete about.asked![k as Topic]; dropBubble(); bubble = { topic, know: false, who: { name: 'gabi', object: gabi.object }, left: 30, up: 1.5 }; screen.wonder('ask', 'גבי', () => void converse()) } }, bubbled: () => bubble && { topic: bubble.topic, know: bubble.know, who: bubble.who.name }, clear: () => { talkIn = 0 }, celebrate, finish: () => { halts = journeyOf(progress, dayKey(new Date()), letters.next()?.id, LETTER_IDS); halt = halts.length; return showTrip() }, breeze, lanterns, life,
  } })
  showAbout()
  if (!styled()) return
  note.textContent = about.name ? `שָׁלוֹם, ${about.name}! בּוֹאִי נַחֲזִיר אֶת הַצְּבָעִים לִירוּשָׁלַיִם!` : 'בּוֹאִי נַחֲזִיר אֶת הַצְּבָעִים לִירוּשָׁלַיִם!'
  setTimeout(() => void post.prepare(scene, camera), 300); void gardens.then(async () => { await post.prepare(scene, camera); await post.warm(scene, () => travelling) }).catch(() => {})
  const first = (() => { try { return !storage?.getItem(HELPED) } catch { return true } })(), painted = new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  // The button comes when the village can really be seen behind it.
  await Promise.race([painted, new Promise(r => setTimeout(r, 4000))]); const greeting = note.textContent ?? ''; let how = await screen.start()
  while (how === 'parents') { // a grown-up looks something up first; then the game begins as always
    title.classList.add('gone'); openParents(); await new Promise<void>(done => { endGuide = done })
    title.classList.remove('gone'); screen.say(greeting); how = await screen.start()
  }
  voice.unlock(); title.classList.add('gone'); ready = true
  // Everything for later is fetched now, quietly.
  void voice.preload().then(() => voice.ready(linesOf(ahead()?.id)))
  void gardens.then(async () => { for (const n of ['ahuva', 'chana', 'chanan', 'hadassa', 'neighbour']) await person(n).catch(() => {}); gentle = true; if (!bare) void drawCovers() })
  if (how !== 'help' && !told(progress, 's_start')) await tell('s_start')
  if (how === 'help' || first) {
    await openGuide(); if (free() && !told(progress, 's_start')) await tell('s_start')
    if (free()) void voice.say(['say_next'])
  } else if (done.length && free()) void showTrip()
  else void voice.say([ahead() ? 'say_next' : 'say_walk'])
}
start().catch(e => {
  console.error(e); const drawn = /WebGL/i.test(String(e?.message)); note.textContent = drawn ? 'הַדַּפְדְּפָן הַזֶּה לֹא יוֹדֵעַ לְצַיֵּר אֶת הַכְּפָר. אוּלַי בְּדַפְדְּפָן אַחֵר?' : 'הַכְּפָר לֹא הִגִּיעַ. אוּלַי אֵין אִינְטֶרְנֶט?'
  const b = document.createElement('button'); b.type = 'button'; b.className = 'how retry'; b.textContent = 'לְנַסּוֹת שׁוּב'; b.onclick = () => location.reload(); document.querySelector('#ui')!.append(b); b.focus()
})
