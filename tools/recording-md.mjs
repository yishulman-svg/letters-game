// Writes recording-instructions.md: only the lines that still need a voice. Same text or same sound is asked for once.
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import recorded from '../src/content/recorded.json' with { type: 'json' }
import same from '../src/content/same-sound.json' with { type: 'json' }
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { LINES } = await vite.ssrLoadModule('/src/content/lines.ts')
await vite.close()
const SAY = Object.fromEntries(`end_samech sss (like the end of "yes")|end_vet vvv, held for about half a second
word_nahar na-HAR|word_mits mits|word_sir sir (like "seer")|word_pil pil (like "peel")|word_shir shir (like "sheer")|word_ir ir (like "ear")|word_tik tik (like "teek")
word_ets ets|word_chets khets|word_lev lev|word_ner ner|word_shen shen|word_zer zer|word_shemesh SHE-mesh|word_keter KE-ter|word_degel DE-gel|word_lechem LE-khem|word_geshem GE-shem|word_kelev KE-lev|word_yeled YE-led
word_kos kos|word_or or|word_chol khol|word_chof khof|word_tof tof|word_dov dov|word_sus sus (like "soos")|word_tut tut (like "toot")|word_chut khut (like "khoot")|word_shuk shuk (like "shook", long)|word_lul lul (like "lool")|word_gur gur (like "goor")
word_buba bu-BA|word_suka su-KA|word_sulam su-LAM|word_dubi DU-bi|word_chupa khu-PA|word_parpar par-PAR|word_achbar akh-BAR|word_glida GLI-da|word_tmuna tmu-NA|word_chamor kha-MOR|word_chalom kha-LOM|word_egoz e-GOZ|word_oniya o-ni-YA|word_agala a-ga-LA|word_hadas ha-DAS
tab_vowels ni-KUD|tab_script o-ti-YOT KTAV
syl_nun na|syl_kof ka|syl_shin sha|syl_resh ra (Israeli, throaty r)|syl_mem ma|syl_tav ta|syl_yod ya|syl_dalet da|syl_gimel ga (as in "garden")|syl_pe pa|syl_vav va|syl_tzadi tsa|syl_zayin za|syl_samech sa|syl_fe fa
end_nun nnn|end_shin shhh|end_resh rrr (Israeli, throaty)|end_kof k|end_mem mmm|end_tav t|end_chaf khhh (like Bach)|end_dalet d|end_gimel g|end_fe fff|end_vet vvv|end_zayin zzz|end_tzadi ts (like the end of "cats")
name_nun nun (rhymes with "moon")|name_kof kof|name_shin shin (like "sheen")|name_resh resh|name_mem mem|name_tav tav|name_yod yud|name_kaf kaf|name_dalet DA-let|name_gimel GI-mel|name_ayin AH-yin|name_pe pe (like "peh")|name_vav vav|name_tzadi TSA-di|name_zayin ZA-yin|name_tet tet|name_samech SA-mekh|name_nun_sofit nun so-FIT|name_mem_sofit mem so-FIT|name_kaf_sofit khaf so-FIT|name_pe_sofit fe so-FIT|name_tzadi_sofit TSA-di so-FIT
word_chana kha-NA|word_nachal NA-khal|word_kana ka-NA|word_kal kal|word_shana sha-NA|word_nachash na-KHASH|word_kar kar|word_barak ba-RAK|word_nahar na-HAR|word_bakar ba-KAR|word_marak ma-RAK|word_cham kham|word_lama LA-ma|word_tamar ta-MAR|word_shabat sha-BAT|word_yam yam|word_chaya kha-YA|word_malka mal-KA|word_kama KA-ma|word_lach_f lakh|word_rach rakh|word_kad kad|word_yad yad|word_dvash dvash|word_dag dag|word_gan gan|word_anan a-NAN|word_ala a-LA|word_para pa-RA|word_kaf kaf|word_daf daf|word_vav vav|word_kav kav|word_tzav tsav|word_matza ma-TSA|word_zaz zaz|word_zahav za-HAV|word_tal tal|word_katan ka-TAN|word_sal sal|word_saba SA-ba|word_ratz rats|word_kafatz ka-FATS|word_chalav kha-LAV|word_lavan la-VAN
obj_naal NA-al|obj_nadneda nad-ne-DA|obj_katar ka-TAR|obj_kalmar kal-MAR|obj_kartiv KAR-tiv|obj_shablul shab-LUL|obj_shaon sha-ON|obj_sharsheret shar-SHE-ret|obj_rakevet ra-KE-vet|obj_ramzor ram-ZOR|obj_raashan ra-a-SHAN|obj_mafteach maf-TE-akh|obj_mazleg maz-LEG|obj_matos ma-TOS|obj_tapuach ta-PU-akh|obj_tapuz ta-PUZ|obj_tanin ta-NIN|obj_yareach ya-RE-akh|obj_yahalom ya-ha-LOM|obj_kadur ka-DUR|obj_karit ka-RIT|obj_dachlil dakh-LIL|obj_darbuka dar-BU-ka|obj_gamal ga-MAL|obj_galgal gal-GAL|obj_garbayim gar-BA-yim|obj_achbar akh-BAR|obj_ale a-LE|obj_parpar par-PAR|obj_paamon pa-a-MON|obj_vafel VA-fel|obj_vaza VA-za|obj_tzalachat tsa-LA-khat|obj_tzaif tsa-IF|obj_zachal ZA-khal|obj_zayit ZA-yit|obj_tabaat ta-BA-at|obj_talit ta-LIT|obj_tavas ta-VAS|obj_sabon sa-BON|obj_sandal san-DAL|obj_ets ets|obj_mits mits (like "meets")|obj_chets khets
say_final be-SOF mi-LA, ha-OT nir-ET KAKH|say_hunt_end mits-I mi-LIM she-nig-ma-ROT ba-tsLIL|say_map le-E-zo OT ne-LEKH?`.split(/[|\n]/).map(x => [x.slice(0, x.indexOf(' ')), x.slice(x.indexOf(' ') + 1)]))
const REDO = ['end_vet'] // recorded, but too short
const hint = l => SAY[l.id] ?? (l.id.startsWith('syl_') ? l.hint : undefined)
const seen = new Set(LINES.filter(l => recorded.includes(l.id)).map(l => l.text)), todo = []
for (const l of LINES) if (REDO.includes(l.id) || (!recorded.includes(l.id) && !same[l.id] && !seen.has(l.text))) { seen.add(l.text); todo.push(l) }
if (process.argv[2] === 'new') { // only lines added after recording-instructions.md was sent
  const sent = readFileSync('recording-instructions.md', 'utf8'), ls = todo.filter(l => !sent.includes('`' + l.id + '`'))
  const NOTE = { say_find_letter: 'The sentence goes on into a letter name: the voice must **not drop** at the end', bingo_win: 'BIN-go! Happy', tab_games: 'mis-kha-KIM', lvl_1: 'ra-MA a-KHAT: tsli-LIM', lvl_2: 'ra-MA SHTA-yim: mi-LIM ktsa-ROT', lvl_3: 'ra-MA sha-LOSH: mi-LIM a-ru-KOT', lvl_4: 'ra-MA AR-ba: o-ti-YOT KTAV', say_mastered: 'ma-a-ta-FA shel sho-LE-tet', game_envelopes: 'hak-SHI-vi la-mi-LA u-mits-I o-TA' }
  writeFileSync('recording-instructions-2.md', `# Voice files for עולם האותיות, part 2: levels, games and looking around

**${ls.length} files.** They come **in addition** to the files in \`recording-instructions.md\`. Both lists can be sent together in one ZIP.

- **Same voice as before:** Google Gemini TTS, voice "Sulafat", same model and settings.
- WAV, 16-bit, mono, 24,000 Hz, or MP3 at 128 kbps or more. 0.1 to 0.3 seconds of silence before and after. Voice only, no music or echo.
- One file per line, spoken once, named exactly as in the table.
- Generate each line in its own request, and send only the Hebrew text as the words to speak, with its vowel marks.

**Style prompt to send with every line:**

> Speak in modern Israeli Hebrew, in a warm, calm and clear voice, to a six-year-old girl who is learning to read. Read the vowel marks exactly as written. Say only the text, once. Do not add, repeat or explain anything.

In the notes, CAPITALS mark the stressed syllable, **kh** is ח or soft כ, and **ts** is צ.

| File name | Text | Note |
|---|---|---|
${ls.map(l => `| \`${l.id}\` | ${l.text} | ${NOTE[l.id] ?? '-'} |`).join('\n')}

## Check before you send

- [ ] There are ${ls.length} files, and every name matches the table.
- [ ] Every line is spoken once, with nothing added.
- [ ] \`say_find_letter\` does not drop at the end.
`)
  console.log(ls.length, 'new files'); process.exit()
}
const FREE = /^(story|mark|say|yes)_/ // whole sentences: read as written
const missing = todo.filter(l => !FREE.test(l.id) && !hint(l)); if (missing.length) throw new Error('no pronunciation: ' + missing.map(l => l.id))
const part = (title, how, pick) => { const ls = todo.filter(pick); return `## ${title} (${ls.length})\n\n${how}\n\n| File name | Text | Pronunciation |\n|---|---|---|\n${ls.map(l => `| \`${l.id}\` | ${l.text} | ${hint(l) ?? '-'} |`).join('\n')}\n` }
const is = p => l => l.id.startsWith(p)
const LEADS = ['say_hunt_2', 'say_hunt_3', 'say_looking_2', 'say_looking_3', 'say_script']
writeFileSync('recording-instructions.md', `# Voice files for עולם האותיות: vowel marks, handwriting and more variety

**${todo.length} files.** The ${recorded.length} files you already made stay as they are, except \`end_vet\`, which came out too short and is asked for again.

## Voice

- **Same voice as before: Google Gemini TTS, voice "Sulafat".** Use the same model and settings, so old and new lines sound like one person.
- Israeli Hebrew, modern pronunciation. A warm, calm woman speaking to a six-year-old girl.
- Natural speed, clear and gentle. Not sing-song, not theatrical.

**Style prompt to send with every line:**

> Speak in modern Israeli Hebrew, in a warm, calm and clear voice, to a six-year-old girl who is learning to read. Read the vowel marks exactly as written. Say only the text, once. Do not add, repeat or explain anything.

## File requirements

| Setting | Value |
|---|---|
| Files | One file per line, spoken **once** |
| Name | Exactly the name in the table, in small letters, for example \`syl_nun_i.wav\` |
| Format | WAV, 16-bit, mono, 24,000 Hz. MP3 at 128 kbps or more also works |
| Silence | 0.1 to 0.3 seconds before and after the speech |
| Sound | Voice only: no music, echo, effects, breaths or clicks |
| Loudness | Even, with no distortion. I match the final loudness myself |
| Delivery | One ZIP with all files in one folder, attached here or as a Drive link |

## Rules for the AI

1. Send **only the Hebrew text** as the words to speak. The file name and pronunciation columns are for you, not for the voice.
2. Generate **each line in its own request**. Do not cut lines out of one long recording.
3. Keep the vowel marks (nikud). Without them many words are read wrongly.
4. In the pronunciation column, CAPITALS mark the stressed syllable, **kh** is ח or soft כ, and **ts** is צ. Vowels: **a** as in "father", **ee / i** as in "see", **e** as in "bed", **o** as in "more", **oo / u** as in "moon".
5. If a word comes out wrong, add its pronunciation to the style prompt, for example: *Pronounce it "KE-lev", with the stress on KE.*

${part('1. Syllables', 'The most important group. One short syllable, 0.4 to 1 second.\n\nAdd to the prompt: *This is one short syllable, not a word and not a letter name. Say it once, like "nee".* Use the sound from the table.\n\n- The **e** syllables are a pure short "e" as in "bed", never "ey".\n- The **o** syllables are a pure "o", never "ow".', is('syl_'))}
${part('2. Sounds at the end of a word', 'Only the consonant, 0.4 to 0.7 seconds, with **no vowel after it**: "sss", never "sa". Do not say the letter\'s name.', is('end_'))}
${part('3. Words to read', 'One word, about 1 second. Say it naturally, as a whole word, not split into syllables.', is('word_'))}
${part('4. The vowel marks', '5 to 10 seconds each. Speak like someone telling a small secret, with a short pause after each sentence.\n\n- The three sounds at the end are **short and playful**, for example "ee, ee, ee!".\n- The names of the marks: ka-MATS, pa-TAKH, khi-RIK, tse-RE, se-GOL, kho-LAM, shu-RUK, ku-BUTS, SHVA, kha-ta-FIM. Say the name slowly and clearly.', is('mark_'))}
${part('5. Instructions', `${LEADS.map(x => '\`' + x + '\`').join(', ')} are followed at once by a letter sound or name, so the voice must **not drop** at the end, as if the sentence goes on. The rest are complete, friendly sentences.`, l => l.id.startsWith('say_'))}
${part('6. Praise and buttons', 'Short and happy, but calm.', l => /^(yes|tab)_/.test(l.id))}
## Check before you send

- [ ] There are ${todo.length} files, minus any you chose to skip from group 2.
- [ ] Every name matches the table exactly.
- [ ] Every line is spoken once, with nothing added.
- [ ] You have **listened to all of group 1**. A wrong sound here teaches the wrong sound.
- [ ] The stress is right in the words in group 3.
`)
console.log(todo.length, 'files asked;', new Set(todo.map(l => l.id)).size)
const listed = todo.filter(l => /^(syl|end|word|mark|say|yes|tab)_/.test(l.id)).length; if (listed !== todo.length) throw new Error('some lines are in no table')
