# Assets and licences
| What | Source | Author | Licence |
|---|---|---|---|
| Skeleton and movements of all people | [KayKit Adventurers 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) | Kay Lousberg | CC0 1.0 |
| Faces, hair and clothes; toy Jerusalem | `blender/people.py`, `blender/world.py`, `blender/south.py`, `blender/parts.py` | This project | This project |
| Story objects, lion, turtle, 3D letters | `src/world/things.ts`, `src/world/things-more.ts`, `src/world/things-vowels.ts`, `src/world/things-numbers.ts`, `src/world/gabi.ts`; letter and digit outlines from Rubik Bold | This project | This project; outlines SIL OFL 1.1 |
| The street of numbers and both gates | `src/world/street.ts`, `src/world/gate.ts` | This project | This project |
| Sky, evening light, glow, grass flowers, butterflies, kites, lanterns, the little wind | `src/world/daylight.ts`, `src/world/post.ts`, `src/world/life.ts`, `src/world/lanterns.ts`, `src/world/breeze.ts` | This project | This project |
| The ten little books: texts, painted pages and paper figures | `src/content/books.ts`, `src/world/popup.ts`, `src/activities/books.ts` | This project | This project |
| Music in the story parts | Made by code in `src/audio/voice.ts` | This project | This project |
| Voice (633 recordings) | Computer voice made with Google Gemini TTS (voice Sulafat), supplied by the project owner; loudness evened by `tools/level-voice.py` | Project owner | Published with the owner's permission |
| Gveret Levin font (handwritten letters); the tracing paths in `src/activities/script.ts` follow its shapes | [@fontsource/gveret-levin](https://www.npmjs.com/package/@fontsource/gveret-levin) | The Gveret Levin Project Authors | SIL OFL 1.1 |
| Reading handwritten digits | [@edumedia/handwriting-number-recognition](https://www.npmjs.com/package/@edumedia/handwriting-number-recognition) 1.0.3, with its handwriting samples; 80 of them are also in `tests/drawings.json` | EduMedia | MIT |
| Rubik font | [@fontsource/rubik](https://www.npmjs.com/package/@fontsource/rubik) | The Rubik Project Authors | SIL OFL 1.1 |

Original downloads live in `assets-src/` (not in git). To rebuild the models, clone the KayKit pack there and run
`blender -b --factory-startup -P blender/people.py -- <render folder>` and the same for `blender/world.py` and `blender/south.py`.
Then run `node tools/pack-models.mjs`: it makes the small copies in `public/packed`, which the game loads. The full ones in `public/models` are used only where a small copy cannot be opened.
