// Writes recording-sheet.html from src/content/lines.ts (Node 24 reads TypeScript directly).
import { writeFileSync } from 'node:fs'
import { LINES } from '../src/content/lines.ts'
const groups = [...new Set(LINES.map(l => l.group))]
let n = 0
const body = groups.map(g => `<h2>${g}</h2><table><thead><tr><th>✓</th><th>מס'</th><th>מה אומרים</th><th>שם הקובץ</th></tr></thead><tbody>${
  LINES.filter(l => l.group === g).map(l => `<tr><td class="c"><input type="checkbox" aria-label="הוקלט"></td><td class="c">${++n}</td><td><b>${l.text}</b>${l.hint ? `<small>${l.hint}</small>` : ''}</td><td class="f" dir="ltr">${l.id}</td></tr>`).join('')
}</tbody></table>`).join('')
writeFileSync('recording-sheet.html', `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>דף הקלטות · עולם האותיות</title><style>
body{font:18px/1.6 "Segoe UI",Arial,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#2b2140;background:#fff}
h1{color:#6b3fd4;margin-bottom:0}h2{color:#c2347c;margin:28px 0 6px;break-after:avoid}
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd3f0;padding:8px;text-align:right;vertical-align:top}
b{font-size:25px;font-weight:600;line-height:1.7}small{display:block;color:#665c7a}.c{width:36px;text-align:center}.f{width:130px;font:15px Consolas,monospace;text-align:left}
tr{break-inside:avoid}.box{background:#f6f1ff;border-radius:12px;padding:6px 20px}input{width:20px;height:20px}
</style><h1>דף הקלטות: חמש האותיות הראשונות</h1><p>ב א ל ח ה · ${LINES.length} שורות</p>
<div class="box"><h2>איך מקליטים</h2><ol>
<li>חדר שקט, בלי מזגן או מאוורר. הטלפון במרחק כף יד מהפה, קצת בצד.</li>
<li>פותחים את אפליקציית ההקלטה הרגילה בטלפון.</li>
<li><b style="font-size:inherit">הקלטה אחת לכל קבוצה</b>, לפי הסדר. אין צורך בקובץ לכל שורה, אני אחתוך.</li>
<li>אומרים כל שורה <b style="font-size:inherit">פעמיים</b>, עם שתי שניות שקט אחרי כל פעם. אבחר את הטובה.</li>
<li>טעית? שתי שניות שקט, ואומרים שוב את השורה. לא צריך להתחיל מחדש.</li>
<li>קול חם וברור, בקצב רגיל, כמו שמדברים אל ילדה.</li>
<li>מעתיקים את הקבצים לתיקייה <span dir="ltr">lettersGame\\recordings</span> וכותבים לי שהם שם. כל סוג קובץ מתאים.</li></ol>
<p>התיקייה נשארת במחשב ולא עולה לאתר. ההקלטות יתפרסמו רק אחרי אישור שלך.</p></div>${body}</html>`)
console.log(LINES.length, 'lines')
