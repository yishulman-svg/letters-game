// Writes recording-instructions.md: only the lines that still need a voice. Same text or same sound is asked for once.
import { writeFileSync } from 'node:fs'
import { LINES } from '../src/content/lines.ts'
import recorded from '../src/content/recorded.json' with { type: 'json' }
import same from '../src/content/same-sound.json' with { type: 'json' }
const SAY = Object.fromEntries(`syl_nun na|syl_kof ka|syl_shin sha|syl_resh ra (Israeli, throaty r)|syl_mem ma|syl_tav ta|syl_yod ya|syl_dalet da|syl_gimel ga (as in "garden")|syl_pe pa|syl_vav va|syl_tzadi tsa|syl_zayin za|syl_samech sa|syl_fe fa
end_nun nnn|end_shin shhh|end_resh rrr (Israeli, throaty)|end_kof k|end_mem mmm|end_tav t|end_chaf khhh (like Bach)|end_dalet d|end_gimel g|end_fe fff|end_vet vvv|end_zayin zzz|end_tzadi ts (like the end of "cats")
name_nun nun (rhymes with "moon")|name_kof kof|name_shin shin (like "sheen")|name_resh resh|name_mem mem|name_tav tav|name_yod yud|name_kaf kaf|name_dalet DA-let|name_gimel GI-mel|name_ayin AH-yin|name_pe pe (like "peh")|name_vav vav|name_tzadi TSA-di|name_zayin ZA-yin|name_tet tet|name_samech SA-mekh|name_nun_sofit nun so-FIT|name_mem_sofit mem so-FIT|name_kaf_sofit khaf so-FIT|name_pe_sofit fe so-FIT|name_tzadi_sofit TSA-di so-FIT
word_chana kha-NA|word_nachal NA-khal|word_kana ka-NA|word_kal kal|word_shana sha-NA|word_nachash na-KHASH|word_kar kar|word_barak ba-RAK|word_nahar na-HAR|word_bakar ba-KAR|word_marak ma-RAK|word_cham kham|word_lama LA-ma|word_tamar ta-MAR|word_shabat sha-BAT|word_yam yam|word_chaya kha-YA|word_malka mal-KA|word_kama KA-ma|word_lach_f lakh|word_rach rakh|word_kad kad|word_yad yad|word_dvash dvash|word_dag dag|word_gan gan|word_anan a-NAN|word_ala a-LA|word_para pa-RA|word_kaf kaf|word_daf daf|word_vav vav|word_kav kav|word_tzav tsav|word_matza ma-TSA|word_zaz zaz|word_zahav za-HAV|word_tal tal|word_katan ka-TAN|word_sal sal|word_saba SA-ba|word_ratz rats|word_kafatz ka-FATS|word_chalav kha-LAV|word_lavan la-VAN
obj_naal NA-al|obj_nadneda nad-ne-DA|obj_katar ka-TAR|obj_kalmar kal-MAR|obj_kartiv KAR-tiv|obj_shablul shab-LUL|obj_shaon sha-ON|obj_sharsheret shar-SHE-ret|obj_rakevet ra-KE-vet|obj_ramzor ram-ZOR|obj_raashan ra-a-SHAN|obj_mafteach maf-TE-akh|obj_mazleg maz-LEG|obj_matos ma-TOS|obj_tapuach ta-PU-akh|obj_tapuz ta-PUZ|obj_tanin ta-NIN|obj_yareach ya-RE-akh|obj_yahalom ya-ha-LOM|obj_kadur ka-DUR|obj_karit ka-RIT|obj_dachlil dakh-LIL|obj_darbuka dar-BU-ka|obj_gamal ga-MAL|obj_galgal gal-GAL|obj_garbayim gar-BA-yim|obj_achbar akh-BAR|obj_ale a-LE|obj_parpar par-PAR|obj_paamon pa-a-MON|obj_vafel VA-fel|obj_vaza VA-za|obj_tzalachat tsa-LA-khat|obj_tzaif tsa-IF|obj_zachal ZA-khal|obj_zayit ZA-yit|obj_tabaat ta-BA-at|obj_talit ta-LIT|obj_tavas ta-VAS|obj_sabon sa-BON|obj_sandal san-DAL|obj_ets ets|obj_mits mits (like "meets")|obj_chets khets
say_final be-SOF mi-LA, ha-OT nir-ET KAKH|say_hunt_end mits-I mi-LIM she-nig-ma-ROT ba-tsLIL|say_map le-E-zo OT ne-LEKH?`.split(/[|\n]/).map(x => [x.slice(0, x.indexOf(' ')), x.slice(x.indexOf(' ') + 1)]))
const seen = new Set(LINES.filter(l => recorded.includes(l.id)).map(l => l.text)), todo = []
for (const l of LINES) if (!recorded.includes(l.id) && !same[l.id] && !seen.has(l.text)) { seen.add(l.text); todo.push(l) }
const missing = todo.filter(l => !l.id.startsWith('story_') && !SAY[l.id]); if (missing.length) throw new Error('no pronunciation: ' + missing.map(l => l.id))
const part = (title, how, pick) => { const ls = todo.filter(pick); return `## ${title} (${ls.length})\n\n${how}\n\n| File name | Text | Pronunciation |\n|---|---|---|\n${ls.map(l => `| \`${l.id}\` | ${l.text} | ${SAY[l.id] ?? '-'} |`).join('\n')}\n` }
const is = p => l => l.id.startsWith(p)
writeFileSync('recording-instructions.md', `# Voice files for עולם האותיות: the remaining letters

**${todo.length} files.** The 53 files you already made stay as they are. Lines with the same words or the same sound are listed once here, and the game will reuse them.

## Voice

- **Same voice as the first 53 files: Google Gemini TTS, voice "Sulafat".** Use the same model and settings if you can, so old and new lines sound like one person.
- Israeli Hebrew, modern pronunciation. A warm, calm woman speaking to a six-year-old girl.
- Natural speed, clear and gentle. Not sing-song, not theatrical.

**Style prompt to send with every line:**

> Speak in modern Israeli Hebrew, in a warm, calm and clear voice, to a six-year-old girl who is learning to read. Read the vowel marks exactly as written. Say only the text, once. Do not add, repeat or explain anything.

## File requirements

| Setting | Value |
|---|---|
| Files | One file per line, spoken **once** |
| Name | Exactly the name in the table, in small letters, for example \`syl_nun.wav\` |
| Format | WAV, 16-bit, mono, 24,000 Hz. MP3 at 128 kbps or more also works |
| Silence | 0.1 to 0.3 seconds before and after the speech |
| Sound | Voice only: no music, echo, effects, breaths or clicks |
| Loudness | Even, with no distortion. I match the final loudness myself |
| Delivery | One ZIP with all files in one folder, attached here |

## Rules for the AI

1. Send **only the Hebrew text** as the words to speak. The file name and pronunciation columns are for you, not for the voice.
2. Generate **each line in its own request**. Do not cut lines out of one long recording.
3. Keep the vowel marks (nikud). Without them many words are read wrongly.
4. In the pronunciation column, CAPITALS mark the stressed syllable, **kh** is ח or soft כ, and **ts** is צ.
5. If a word comes out wrong, add its pronunciation to the style prompt, for example: *Pronounce it "NA-khal", with the stress on NA.*

${part('1. Letter sounds', 'The most important group. One short syllable, 0.4 to 1 second, with a clear "a" as in "father".\n\nAdd to the prompt: *This is one short syllable, not a word and not a letter name. Say it once, like "na".* Use the sound from the table.', is('syl_'))}
${part('2. Sounds at the end of a word', 'Only the consonant, 0.2 to 0.7 seconds, with **no vowel after it**: "mmm", never "ma" or "meh". Do not say the letter\'s name.\n\nAdd to the prompt: *Make only this consonant sound, with no vowel before or after it.*\n\n**This is hard for AI voices, especially k, t, d and g.** Try up to three times. If a vowel still comes out, skip that file and tell me; I can try to cut the sound from the end of a word in group 4.', is('end_'))}
${part('3. Letter names', 'The name of the letter, about 1 second. "Sofit" means the form used at the end of a word.', is('name_'))}
${part('4. Words to read', 'One word, about 1 second. Say it naturally, as a whole word, not split into syllables.', is('word_'))}
${part('5. Pictures', 'One word, about 1 second, as if naming a picture for a child.', is('obj_'))}
${part('6. Stories', '7 to 12 seconds each. Speak like someone telling a small story, with a short pause after each sentence.\n\n- The repeated sound after the colon is **three short, playful syllables**, for example "na, na, na!".\n- End with the letter\'s name, slowly and clearly.\n- In `story_tzadi_sofit`, the ץ after the colon is **only the sound "ts"**, once, not the letter\'s name.', is('story_'))}
${part('7. Instructions', '`say_hunt_end` is followed at once by a letter sound, so its voice must **not drop** at the end, as if the sentence goes on. `say_map` is a friendly question.', is('say_'))}
## Check before you send

- [ ] There are ${todo.length} files, minus any you chose to skip from group 2.
- [ ] Every name matches the table exactly.
- [ ] Every line is spoken once, with nothing added.
- [ ] You have **listened to all of groups 1 and 2**. A wrong sound here teaches the wrong sound.
- [ ] The stress is right in the words in groups 4 and 5.
`)
console.log(todo.length, 'files asked;', LINES.length - recorded.length - todo.length, 'reused')
