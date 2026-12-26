import type { Choosing, Topic } from '../learning/about'
import { strip } from '../learning/hebrew'

/** Answers that are ready to choose. `plain`: how the word is written without vowel marks. */
export interface Choice { id: string; text: string; plain: string; /** its spoken line */ line: string; tint?: string; /** an object of the world that shows it */ thing?: string }
const C = (id: string, text: string, plain: string, tint: string): Choice => ({ id, text, plain, line: `talk_c_${id}`, tint })
const T = (id: string, text: string, plain: string, line = `obj_${id}`, thing: string | undefined = id): Choice => ({ id, text, plain, line, thing })
const W = (id: string, text: string, plain: string): Choice => ({ id, text, plain, line: `talk_w_${id}` })
export const CHOICES: Record<Choosing, Choice[]> = {
  color: [C('red', 'אָדֹם', 'אדום', '#e8403f'), C('blue', 'כָּחֹל', 'כחול', '#3f7df5'), C('yellow', 'צָהֹב', 'צהוב', '#ffc93c'), C('green', 'יָרֹק', 'ירוק', '#3fa35a'), C('pink', 'וָרֹד', 'ורוד', '#ff7fb0'), C('purple', 'סָגֹל', 'סגול', '#7c4dff')],
  fruit: [T('tapuach', 'תַּפּוּחַ', 'תפוח'), T('banana', 'בָּנָנָה', 'בננה'), T('tut', 'תּוּת', 'תות', 'word_tut'), T('avatiach', 'אֲבַטִּיחַ', 'אבטיח'), T('tapuz', 'תַּפּוּז', 'תפוז'), T('agas', 'אַגָּס', 'אגס', 'talk_w_agas')],
  animal: [T('kelev', 'כֶּלֶב', 'כלב', 'word_kelev'), T('arnav', 'אַרְנָב', 'ארנב'), T('sus', 'סוּס', 'סוס', 'word_sus'), T('parpar', 'פַּרְפַּר', 'פרפר'), T('dov', 'דֹּב', 'דוב', 'word_dov'), T('dag', 'דָּג', 'דג', 'word_dag')],
  hobby: [T('draw', 'לְצַיֵּר', 'לצייר', 'talk_w_draw', 'tmuna'), T('sing', 'לָשִׁיר', 'לשיר', 'talk_w_sing', 'shir'), T('ball', 'לְשַׂחֵק', 'לשחק', 'talk_w_ball', 'kadur'), T('drum', 'לְנַגֵּן', 'לנגן', 'talk_w_drum', 'tof')],
  cat: [W('mitzi', 'מִיצִי', 'מיצי'), W('lulu', 'לוּלוּ', 'לולו'), W('shoko', 'שׁוֹקוֹ', 'שוקו')],
}
export const MOODS = [{ id: 'good', text: 'שְׂמֵחָה' }, { id: 'tired', text: 'עֲיֵפָה' }, { id: 'sad', text: 'עֲצוּבָה' }] as const
export const AGES = [4, 5, 6, 7, 8, 9], AMOUNTS = [1, 2, 3, 4, 5, 6]
/** Who likes to ask what, when they are the one she meets. Anybody else, or Gabi, asks the next question. */
export const ASKS: Record<string, Topic> = { savta: 'fruit', chanan: 'animal', tamar: 'hobby', racheli: 'letter' }
export const TOPIC_NAMES: Record<Exclude<Topic, 'mood'>, string> = { name: 'השם', color: 'הצבע האהוב', fruit: 'הפרי האהוב', animal: 'החיה האהובה', hobby: 'מה היא אוהבת לעשות', cat: 'השם שנתנה לחתול', letter: 'האות האהובה', age: 'הגיל', apples: 'כמה תפוחים ביקשה' }
export const choiceOf = (topic: Choosing, value?: string): Choice | undefined => CHOICES[topic]?.find(c => c.id === value)
/** The answer in plain words, for the page of the parents. */
export const plainAnswer = (topic: Choosing, value: string): string => choiceOf(topic, value)?.plain ?? value
/** What a word means: one of the ready answers however it is spelled, or the word itself. */
export const meaning = (topic: Choosing, word: string): string => CHOICES[topic].find(c => c.plain === word || strip(c.text) === word)?.id ?? word
export const TALK_LINES: [string, string][] = [
  ['talk_name', 'אֵיךְ קוֹרְאִים לָךְ?'], ['talk_write', 'כִּתְבִי אֶת הַשֵּׁם שֶׁלָּךְ, אוֹת אַחַר אוֹת.'], ['talk_is_it', 'זֶה הַשֵּׁם שֶׁלָּךְ?'],
  ['talk_fix', 'רוֹצָה לְשַׁנּוֹת אוֹת? גְּעִי בָּהּ.'], ['talk_name_ty', 'נָעִים מְאוֹד! תָּלִיתִי שֶׁלֶט בַּפִּנָּה שֶׁלָּךְ.'],
  ['talk_color', 'אֵיזֶה צֶבַע אַתְּ אוֹהֶבֶת?'], ['talk_color_ty', 'אֵיזֶה יֹפִי! קָשַׁרְתִּי בָּלוֹנִים בַּפִּנָּה שֶׁלָּךְ.'],
  ['talk_fruit', 'אֵיזֶה פְּרִי אַתְּ אוֹהֶבֶת?'], ['talk_fruit_ty', 'טָעִים! שַׂמְתִּי לָךְ סַל בַּפִּנָּה שֶׁלָּךְ.'],
  ['talk_animal', 'אֵיזוֹ חַיָּה אַתְּ אוֹהֶבֶת?'], ['talk_animal_ty', 'אֵיזוֹ חַיָּה נֶחְמָדָה! הִיא תְּחַכֶּה לָךְ בַּפִּנָּה שֶׁלָּךְ.'],
  ['talk_hobby', 'מָה אַתְּ אוֹהֶבֶת לַעֲשׂוֹת?'], ['talk_hobby_ty', 'אֵיזֶה כֵּיף! גַּם כָּאן בַּכְּפָר אוֹהֲבִים אֶת זֶה.'],
  ['talk_cat', 'אֵיךְ לִקְרֹא לֶחָתוּל?'], ['talk_cat_ty', 'אֵיזֶה שֵׁם יָפֶה! הֶחָתוּל מְחַכֶּה לָךְ בַּפִּנָּה שֶׁלָּךְ.'],
  ['talk_letter', 'אֵיזוֹ אוֹת אַתְּ הֲכִי אוֹהֶבֶת?'], ['talk_letter_ty', 'אֵיזוֹ אוֹת יָפָה! תָּלִיתִי אוֹתָהּ בַּפִּנָּה שֶׁלָּךְ.'],
  ['talk_mood', 'מָה שְׁלוֹמֵךְ הַיּוֹם?'], ['talk_mood_good', 'אֵיזֶה כֵּיף לִשְׁמֹעַ!'], ['talk_mood_tired', 'אֶפְשָׁר לְשַׂחֵק לְאַט, וְאֶפְשָׁר גַּם לָנוּחַ.'], ['talk_mood_sad', 'טוֹב שֶׁסִּפַּרְתְּ לִי. אֲנִי כָּאן אִתָּךְ. אֶפְשָׁר לְסַפֵּר גַּם לְמִי שֶׁאַתְּ אוֹהֶבֶת.'],
  ['talk_age', 'בַּת כַּמָּה אַתְּ?'], ['talk_age_ty', 'תּוֹדָה שֶׁסִּפַּרְתְּ לִי! תָּלִיתִי בָּלוֹן לְיַד הַשַּׁעַר.'],
  ['talk_apples', 'כַּמָּה תַּפּוּחִים לָשִׂים לָךְ בַּסַּל?'], ['talk_apples_ty', 'בְּבַקָּשָׁה! הַסַּל מְחַכֶּה לָךְ לְיַד הַשַּׁעַר.'],
  ['talk_missing', 'אֵיזוֹ אוֹת חֲסֵרָה?'], ['talk_word', 'כִּתְבִי אֶת הַמִּלָּה, אוֹת אַחַר אוֹת.'], ['talk_word_ok', 'זֹאת הַמִּלָּה שֶׁכָּתַבְתְּ?'], ['talk_one', 'כִּתְבִי אוֹתָהּ כָּאן.'], ['talk_read', 'קָרָאתִי נָכוֹן?'],
  ['talk_other_ty', 'תּוֹדָה שֶׁסִּפַּרְתְּ לִי! אֶזְכֹּר אֶת זֶה.'],
  ['know_name', 'כֻּלָּם בַּכְּפָר כְּבָר מַכִּירִים אוֹתָךְ!'], ['know_color', 'סִפְּרוּ לִי אֵיזֶה צֶבַע אַתְּ אוֹהֶבֶת!'], ['know_fruit', 'סִפְּרוּ לִי אֵיזֶה פְּרִי אַתְּ אוֹהֶבֶת!'], ['know_animal', 'סִפְּרוּ לִי אֵיזוֹ חַיָּה אַתְּ אוֹהֶבֶת!'],
  ['know_hobby', 'סִפְּרוּ לִי מָה אַתְּ אוֹהֶבֶת לַעֲשׂוֹת!'], ['know_cat', 'הֶחָתוּל שֶׁלָּנוּ שָׂמֵחַ בַּשֵּׁם שֶׁנָּתַתְּ לוֹ!'], ['know_letter', 'סִפְּרוּ לִי אֵיזוֹ אוֹת אַתְּ הֲכִי אוֹהֶבֶת!'],
  ...Object.values(CHOICES).flat().filter(c => c.line.startsWith('talk_')).map((c): [string, string] => [c.line, c.text]), ...MOODS.map((m): [string, string] => [`talk_m_${m.id}`, m.text]),
]
