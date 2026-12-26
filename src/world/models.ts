import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

type Get = (path: string) => Promise<ArrayBuffer>
type Read = (data: ArrayBuffer) => Promise<GLTF>

/** Loads the small copy of a model. Where it cannot be opened, the full one is loaded instead. A connection that fails is left to whoever asked, to try again. */
export async function fetchModel(name: string, get: Get, read: Read, small: boolean): Promise<GLTF> {
  if (small) { const data = await get(`packed/${name}.glb`); try { return await read(data) } catch (e) { console.warn(`${name}: small copy not readable`, e) } }
  return read(await get(`models/${name}.glb`))
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export const readModel: Read = data => loader.parseAsync(data, '')
export const loadModel = (name: string, signal: AbortSignal): Promise<GLTF> => fetchModel(name,
  async path => { const r = await fetch(`${import.meta.env.BASE_URL}${path}`, { signal }); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer() },
  readModel, MeshoptDecoder.supported)
