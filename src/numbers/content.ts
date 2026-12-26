/** The world of numbers: ten stalls along a street of a hundred stones. Teaching content only, no 3D. */
export type Kind = 'count' | 'add' | 'sub' | 'compare' | 'order'
export interface Task { kind: Kind; a: number; /** the second number; for `order`, the step from a to the answer (1 or -1) */ b: number; /** for `compare`: which side has more (when nothing is written here), which has less, or which sign belongs between them */ ask?: 'less' | 'sign' }
/** One story: the spoken line, what happens in it, and with which objects. */
export interface Tale { line: string; task: Task; thing: string }
export interface Stall { id: string; /** on its sign */ face: string; name: string; tint: string; /** objects used in its exercises */ things: string[]; tales: Tale[] }
const t = (kind: Kind, a: number, b = 0): Task => ({ kind, a, b })

/** One colour for each thing that is done: on the sign, on the roof of the stall and in the list. */
export const DOING = { count: '#c46a00', add: '#23864a', sub: '#d0386f', compare: '#2f6fe0', both: '#7c4dff' } as const
export const STALLS: Stall[] = [
  { id: 'apples', face: '1 2 3', name: 'לִסְפֹּר עַד 5', tint: DOING.count, things: ['tapuach', 'agas', 'tapuz'], tales: [{ line: 'tale_apples_1', task: t('count', 3), thing: 'tapuach' }, { line: 'tale_apples_2', task: t('count', 4), thing: 'tapuach' }] },
  { id: 'bakery', face: '6–10', name: 'לִסְפֹּר עַד 10', tint: DOING.count, things: ['lachmania', 'ugiya'], tales: [{ line: 'tale_bakery_1', task: t('count', 7), thing: 'lachmania' }, { line: 'tale_bakery_2', task: t('count', 8), thing: 'lachmania' }] },
  { id: 'baskets', face: '2+3', name: 'חִבּוּר עַד 10', tint: DOING.add, things: ['tapuz', 'limon', 'tapuach'], tales: [{ line: 'tale_baskets_1', task: t('add', 2, 3), thing: 'tapuz' }, { line: 'tale_baskets_2', task: t('add', 4, 2), thing: 'banana' }] },
  { id: 'doves', face: '5−2', name: 'חִסּוּר עַד 10', tint: DOING.sub, things: ['yona'], tales: [{ line: 'tale_doves_1', task: t('sub', 5, 2), thing: 'yona' }, { line: 'tale_doves_2', task: t('sub', 7, 3), thing: 'yona' }] },
  { id: 'scales', face: '< >', name: 'יוֹתֵר אוֹ פָּחוֹת', tint: DOING.compare, things: ['limon', 'tapuach'], tales: [{ line: 'tale_scales_1', task: t('compare', 8, 5), thing: 'limon' }, { line: 'tale_scales_2', task: t('compare', 6, 9), thing: 'tapuach' }] },
  { id: 'crates', face: '11–20', name: 'לִסְפֹּר עַד 20', tint: DOING.count, things: ['tapuz', 'limon'], tales: [{ line: 'tale_crates_1', task: t('count', 14), thing: 'tapuz' }, { line: 'tale_crates_2', task: t('count', 17), thing: 'limon' }] },
  { id: 'flowers', face: '8+5', name: 'חִבּוּר עַד 20', tint: DOING.add, things: ['perach'], tales: [{ line: 'tale_flowers_1', task: t('add', 8, 5), thing: 'perach' }, { line: 'tale_flowers_2', task: t('add', 9, 4), thing: 'perach' }] },
  { id: 'icecream', face: '12−4', name: 'חִסּוּר עַד 20', tint: DOING.sub, things: ['kartiv'], tales: [{ line: 'tale_icecream_1', task: t('sub', 12, 4), thing: 'kartiv' }, { line: 'tale_icecream_2', task: t('sub', 15, 6), thing: 'kartiv' }] },
  { id: 'store', face: '100', name: 'לִסְפֹּר עַד 100', tint: DOING.count, things: ['tapuach'], tales: [{ line: 'tale_store_1', task: t('count', 30), thing: 'tapuach' }, { line: 'tale_store_2', task: t('count', 45), thing: 'tapuach' }] },
  { id: 'train', face: '30+20', name: 'חִבּוּר וְחִסּוּר עַד 100', tint: DOING.both, things: ['tapuz'], tales: [{ line: 'tale_train_1', task: t('add', 30, 20), thing: 'tapuz' }, { line: 'tale_train_2', task: t('sub', 47, 20), thing: 'tapuz' }] },
]
/** Stalls that can be played now. The others stand in the street and open in the coming stages. */
export const OPEN = ['apples', 'bakery', 'baskets', 'doves', 'scales', 'crates', 'flowers', 'icecream', 'store', 'train']
export const LEVEL_NAMES = ['חֲפָצִים', 'צִיּוּרִים', 'מִסְפָּרִים']
export const stallKey = (level: number, id: string) => `n${level}_${id}`

type Row = [string, string, string?]
const ONES = ['אֶפֶס', 'אַחַת', 'שְׁתַּיִם', 'שָׁלוֹשׁ', 'אַרְבַּע', 'חָמֵשׁ', 'שֵׁשׁ', 'שֶׁבַע', 'שְׁמוֹנֶה', 'תֵּשַׁע', 'עֶשֶׂר']
const TEENS = ['אַחַת עֶשְׂרֵה', 'שְׁתֵּים עֶשְׂרֵה', 'שְׁלוֹשׁ עֶשְׂרֵה', 'אַרְבַּע עֶשְׂרֵה', 'חֲמֵשׁ עֶשְׂרֵה', 'שֵׁשׁ עֶשְׂרֵה', 'שְׁבַע עֶשְׂרֵה', 'שְׁמוֹנֶה עֶשְׂרֵה', 'תְּשַׁע עֶשְׂרֵה']
const TENS = ['עֶשְׂרִים', 'שְׁלוֹשִׁים', 'אַרְבָּעִים', 'חֲמִישִׁים', 'שִׁשִּׁים', 'שִׁבְעִים', 'שְׁמוֹנִים', 'תִּשְׁעִים']
const AND = ['וְאַחַת', 'וּשְׁתַּיִם', 'וְשָׁלוֹשׁ', 'וְאַרְבַּע', 'וְחָמֵשׁ', 'וְשֵׁשׁ', 'וְשֶׁבַע', 'וּשְׁמוֹנֶה', 'וְתֵשַׁע']
const ON = 'ממשיך למספר שאחריו: לא לסיים בירידה'
/** Every line spoken in the world of numbers. Numbers are said in the counting form; stories are whole sentences, so the form fits the noun. */
export const NUMBER_LINES: [string, Row[]][] = [
  ['מספרים', [...ONES.map((x, i): Row => [`num_${i}`, x]), ...TEENS.map((x, i): Row => [`num_${i + 11}`, x]), ...TENS.map((x, i): Row => [`num_${(i + 2) * 10}`, x]), ['num_100', 'מֵאָה']]],
  ['ההמשך של מספר', AND.map((x, i): Row => [`and_${i + 1}`, x, 'בא מיד אחרי עשרת, כמו "עשרים וארבע"'])],
  ['פעולות', [['op_plus', 'וְעוֹד', ON], ['op_minus', 'פָּחוֹת', ON], ['op_is', 'שָׁוֶה', ON]]],
  ['סיפורים חשבוניים', [
    ['tale_apples_1', 'הָרוּחַ גִּלְגְּלָה תַּפּוּחִים בַּשּׁוּק! גַּבִּי אָסַף אוֹתָם לַסַּל. כַּמָּה תַּפּוּחִים יֵשׁ בַּסַּל?'],
    ['tale_apples_2', 'תַּפּוּחִים אֲדֻמִּים נָפְלוּ מֵהַדּוּכָן. בּוֹאִי נִסְפֹּר: כַּמָּה תַּפּוּחִים אָסַפְנוּ?'],
    ['tale_bakery_1', 'רֵיחַ טוֹב בַּמַּאֲפִיָּה! לַחְמָנִיּוֹת חַמּוֹת יָצְאוּ מֵהַתַּנּוּר. כַּמָּה לַחְמָנִיּוֹת עַל הַמַּגָּשׁ?'],
    ['tale_bakery_2', 'עַל הַמַּגָּשׁ עֲשָׂרָה מְקוֹמוֹת, וְלֹא כֻּלָּם מְלֵאִים. כַּמָּה לַחְמָנִיּוֹת יֵשׁ?'],
    ['tale_baskets_1', 'בַּסַּל הָאָדֹם שְׁנֵי תַּפּוּזִים, וּבַסַּל הַכָּחֹל שְׁלוֹשָׁה תַּפּוּזִים. כַּמָּה תַּפּוּזִים יֵשׁ בְּיַחַד?'],
    ['tale_baskets_2', 'קָנִינוּ אַרְבַּע בָּנָנוֹת, וְאַחַר כָּךְ עוֹד שְׁתֵּי בָּנָנוֹת. כַּמָּה בָּנָנוֹת קָנִינוּ?'],
    ['tale_doves_1', 'חָמֵשׁ יוֹנִים עָמְדוּ עַל הַגָּדֵר. שְׁתֵּי יוֹנִים עָפוּ. כַּמָּה יוֹנִים נִשְׁאֲרוּ?'],
    ['tale_doves_2', 'שֶׁבַע יוֹנִים נָחוּ בַּשֶּׁמֶשׁ. שָׁלוֹשׁ יוֹנִים עָפוּ לַשָּׁמַיִם. כַּמָּה יוֹנִים נִשְׁאֲרוּ?'],
    ['tale_scales_1', 'בְּצַד אֶחָד שְׁמוֹנָה לִימוֹנִים, וּבַצַּד הַשֵּׁנִי חֲמִשָּׁה לִימוֹנִים. בְּאֵיזֶה צַד יֵשׁ יוֹתֵר?'],
    ['tale_scales_2', 'בְּצַד אֶחָד שִׁשָּׁה תַּפּוּחִים, וּבַצַּד הַשֵּׁנִי תִּשְׁעָה תַּפּוּחִים. בְּאֵיזֶה צַד יֵשׁ יוֹתֵר?'],
    ['tale_crates_1', 'בָּאַרְגָּז עֲשָׂרָה תַּפּוּזִים, וּלְיָדוֹ עוֹד אַרְבָּעָה תַּפּוּזִים. כַּמָּה תַּפּוּזִים יֵשׁ?'],
    ['tale_crates_2', 'בָּאַרְגָּז עֲשָׂרָה לִימוֹנִים, וּלְיָדוֹ עוֹד שִׁבְעָה לִימוֹנִים. כַּמָּה לִימוֹנִים יֵשׁ?'],
    ['tale_flowers_1', 'בַּאֲגַרְטָל אֶחָד שְׁמוֹנָה פְּרָחִים, וּבָאֲגַרְטָל הַשֵּׁנִי חֲמִשָּׁה פְּרָחִים. כַּמָּה פְּרָחִים יֵשׁ בְּיַחַד?'],
    ['tale_flowers_2', 'בָּעֲרוּגָה הָיוּ תִּשְׁעָה פְּרָחִים. צָמְחוּ עוֹד אַרְבָּעָה פְּרָחִים. כַּמָּה פְּרָחִים יֵשׁ עַכְשָׁו?'],
    ['tale_icecream_1', 'בַּמַּקְפִּיא שְׁנֵים עָשָׂר קַרְטִיבִים. יְלָדוֹת קָנוּ אַרְבָּעָה קַרְטִיבִים. כַּמָּה קַרְטִיבִים נִשְׁאֲרוּ?'],
    ['tale_icecream_2', 'בַּדּוּכָן הָיוּ חֲמִשָּׁה עָשָׂר קַרְטִיבִים. שִׁשָּׁה קַרְטִיבִים נִמְכְּרוּ. כַּמָּה קַרְטִיבִים נִשְׁאֲרוּ?'],
    ['tale_store_1', 'בַּמַּחְסָן שְׁלוֹשָׁה אַרְגָּזִים, וּבְכָל אַרְגָּז עֲשָׂרָה תַּפּוּחִים. כַּמָּה תַּפּוּחִים יֵשׁ?'],
    ['tale_store_2', 'בַּמַּחְסָן אַרְבָּעָה אַרְגָּזִים שֶׁל עֲשָׂרָה תַּפּוּחִים, וְעוֹד חֲמִשָּׁה תַּפּוּחִים. כַּמָּה תַּפּוּחִים יֵשׁ?'],
    ['tale_train_1', 'בָּרַכֶּבֶת נָסְעוּ שְׁלוֹשִׁים תַּפּוּזִים. בַּתַּחֲנָה הֶעֱלוּ עוֹד עֶשְׂרִים תַּפּוּזִים. כַּמָּה תַּפּוּזִים בָּרַכֶּבֶת?'],
    ['tale_train_2', 'בָּרַכֶּבֶת נָסְעוּ אַרְבָּעִים וְשִׁבְעָה תַּפּוּזִים. בַּתַּחֲנָה הוֹרִידוּ עֶשְׂרִים תַּפּוּזִים. כַּמָּה נִשְׁאֲרוּ?'],
  ]],
  ['הוראות בעולם המספרים', [
    ['say_n_hello', 'בְּרוּכָה הַבָּאָה לִרְחוֹב הַמֵּאָה! הָרוּחַ בִּלְבְּלָה אֶת הַשּׁוּק. בּוֹאִי נִסְפֹּר וּנְסַדֵּר אוֹתוֹ!', 'הקול של גבי הצב, שמח'],
    ['say_n_next', 'לְאֵיזֶה דּוּכָן נֵלֵךְ?'], ['say_n_next_2', 'בּוֹאִי נַמְשִׁיךְ בָּרְחוֹב!'],
    ['say_n_put', 'שִׂימִי עַל הַמַּגָּשׁ בְּדִיּוּק כְּמוֹ הַמִּסְפָּר', ON], ['say_n_ready', 'כְּשֶׁסִּיַּמְתְּ, לַחֲצִי עַל הַכַּפְתּוֹר הַיָּרֹק.'],
    ['say_n_join', 'הַעֲבִירִי אֶת כֻּלָּם לַמַּגָּשׁ הַגָּדוֹל, וְסִפְרִי.'], ['say_n_away', 'לַחֲצִי עַל מִי שֶׁהוֹלֵךְ. צָרִיךְ לְהוֹרִיד', ON],
    ['say_n_many', 'כַּמָּה יֵשׁ כָּאן?'], ['say_n_all', 'כַּמָּה יֵשׁ בְּיַחַד?'], ['say_n_left', 'כַּמָּה נִשְׁאֲרוּ?'],
    ['say_n_sum', 'כַּמָּה זֶה', ON], ['say_n_find', 'מִצְאִי אֶת הַמִּסְפָּר', ON],
    ['say_n_write', 'כִּתְבִי אֶת הַסִּפְרָה עִם הָאֶצְבַּע.'], ['say_n_number', 'כִּתְבִי אֶת הַמִּסְפָּר', ON], ['say_n_answer', 'כִּתְבִי אֶת הַתְּשׁוּבָה.'], ['say_n_unclear', 'לֹא הִצְלַחְתִּי לִקְרֹא. כִּתְבִי שׁוּב, בְּגָדוֹל.'],
    ['pen_turn', 'הַסִּפְרָה פּוֹנָה לַצַּד הַשֵּׁנִי. בּוֹאִי נִרְאֶה אֵיךְ כּוֹתְבִים אוֹתָהּ.'], ['pen_way', 'אֶת הַסִּפְרָה הַזֹּאת מַתְחִילִים לִכְתֹּב מִלְמַעְלָה. כָּכָה.'], ['pen_shape', 'בּוֹאִי נִרְאֶה אֵיךְ לִכְתֹּב אֶת הַסִּפְרָה עוֹד יוֹתֵר בָּרוּר.'],
    ['pen_neat', 'כָּתַבְתְּ יָפֶה וּבָרוּר!'], ['pen_better', 'אֵיזֶה יֹפִי! עַכְשָׁו הַסִּפְרָה בְּרוּרָה.'], ['pen_try', 'יָפֶה שֶׁנִּסִּית! בְּכָל פַּעַם זֶה יֵצֵא בָּרוּר יוֹתֵר.'],
    ['say_n_together', 'כִּמְעַט! בּוֹאִי נִסְפֹּר בְּיַחַד.'], ['say_n_together_2', 'לֹא נוֹרָא. נִסְפֹּר שׁוּב לְאַט.'],
    ['say_n_more', 'בְּאֵיזֶה צַד יֵשׁ יוֹתֵר?'], ['say_n_less', 'בְּאֵיזֶה צַד יֵשׁ פָּחוֹת?'], ['say_n_after', 'אֵיזֶה מִסְפָּר בָּא אַחֲרֵי', ON], ['say_n_before', 'אֵיזֶה מִסְפָּר בָּא לִפְנֵי', ON],
    ['say_n_ten', 'קֹדֶם נַשְׁלִים לְעֶשֶׂר, וְאָז נוֹסִיף אֶת הַשְּׁאָר.'], ['say_n_soon', 'הַדּוּכָן הַזֶּה עוֹד מִתְכּוֹנֵן. בּוֹאִי נֵלֵךְ לְדוּכָן אַחֵר!'],
    ['say_n_share', 'סַפְּרִי בַּבַּיִת מָה סָפַרְתְּ הַיּוֹם.'], ['say_n_gate', 'הַשַּׁעַר הַזֶּה מוֹבִיל לְעוֹלַם הַמִּסְפָּרִים. בּוֹאִי נִכָּנֵס!'], ['tab_numbers', 'מִסְפָּרִים'],
    ['nlvl_1', 'רָמָה אַחַת: סוֹפְרוֹת חֲפָצִים.'], ['nlvl_2', 'רָמָה שְׁתַּיִם: פּוֹתְרוֹת עִם צִיּוּרִים.'], ['nlvl_3', 'רָמָה שָׁלוֹשׁ: פּוֹתְרוֹת וְכוֹתְבוֹת מִסְפָּרִים.'],
  ]],
  ['תוספת: סימנים, מקום על הישר ומשחקים', [
    ['say_n_same', 'שִׂימִי בַּמַּגָּשׁ הָרֵיק בְּדִיּוּק אוֹתוֹ מִסְפָּר.'], ['say_n_sign', 'אֵיזֶה סִימָן מַתְאִים כָּאן?'], ['say_n_mouth', 'הַצַּד הַפָּתוּחַ שֶׁל הַסִּימָן פּוֹנֶה תָּמִיד לַמִּסְפָּר הַגָּדוֹל.'], ['say_n_equal', 'שְׁנֵי הַצְּדָדִים שָׁוִים!'],
    ['say_n_here', 'אֵיזֶה מִסְפָּר נִמְצָא כָּאן עַל הַיָּשָׁר?'], ['say_n_look', 'כִּמְעַט! הִסְתַּכְּלִי עַל הַצִּיּוּר וְנַסִּי שׁוּב.'],
    ['game_track', 'בּוֹאִי נֵלֵךְ בָּרְחוֹב עַד הַדֶּגֶל!'], ['say_n_spin', 'סוֹבְבִי אֶת הַגַּלְגַּל.'], ['say_n_land', 'עַל אֵיזוֹ אֶבֶן נַעֲמֹד?'], ['track_ten', 'הִגַּעְנוּ לַעֲשֶׂרֶת שְׁלֵמָה!'], ['track_win', 'הִגַּעַתְּ אֶל הַדֶּגֶל! אֵיזֶה יֹפִי!'],
    ['game_nbingo', 'פִּתְרִי אֶת הַתַּרְגִּיל, וּמִצְאִי אֶת הַתְּשׁוּבָה בַּלּוּחַ.'], ['game_nenvelopes', 'פִּתְרִי אֶת הַתַּרְגִּיל, וְהוּא יָעוּף לַמַּעֲטָפָה.'], ['say_n_mastered', 'הַתַּרְגִּיל עָבַר לַמַּעֲטָפָה שֶׁל שׁוֹלֶטֶת!'],
    ['help_things', 'כְּשֶׁקָּשֶׁה, לַחֲצִי כָּאן. חֲפָצִים יַעַזְרוּ לָךְ לִסְפֹּר.'],
  ]],
]
