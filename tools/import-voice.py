"""Check a zip of recordings against the recording lists, then unpack only the expected audio:
python -I tools/import-voice.py voices.zip recordings/third recording-instructions.md recording-instructions-2.md"""
import sys, os, re, zipfile, wave, array, math, hashlib, io
sys.stdout.reconfigure(encoding='utf-8')
zp, out, *lists = sys.argv[1:]
want = {m[0]: m[1] for l in lists for m in re.findall(r'^\| `([a-z0-9_]+)` \| ([^|]+) \|', open(l, encoding='utf-8').read(), re.M)}
z = zipfile.ZipFile(zp); os.makedirs(out, exist_ok=True); got, other = {}, []
for i in z.infolist():
    if i.is_dir(): continue
    stem, ext = os.path.splitext(os.path.basename(i.filename.replace('\\', '/')))
    if ext.lower() == '.wav' and stem in want and stem not in got and i.file_size < 30e6: got[stem] = z.read(i)
    else: other.append((i.filename, i.file_size))
print(len(want), 'expected;', len(got), 'found; missing', sorted(set(want) - set(got)), '; not used', other)
rows, seen = [], {}
for k, b in sorted(got.items()):
    w = wave.open(io.BytesIO(b)); fmt = (w.getframerate(), w.getnchannels(), w.getsampwidth()); raw = w.readframes(w.getnframes())
    if fmt != (24000, 1, 2): print('FORMAT', k, fmt); continue
    a = array.array('h'); a.frombytes(raw); n = 240
    e = [math.sqrt(sum(v * v for v in a[i:i + n]) / n) for i in range(0, len(a) - n, n)]; on = [i for i, v in enumerate(e) if v > max(e) * .03]
    gap = max((q - p for p, q in zip(on, on[1:])), default=0) / 100
    h = hashlib.sha1(raw).hexdigest(); seen.setdefault(h, []).append(k)
    letters = len(re.findall('[א-ת]', want[k])); talk = (on[-1] - on[0]) / 100
    rows.append((k, round(len(a) / 24000, 2), round(on[0] / 100, 2), round(len(e) / 100 - on[-1] / 100, 2), round(talk, 2), gap, round(talk / max(letters, 1), 3), round(max(map(abs, a)) / 32768, 2), letters))
    p = os.path.join(out, k + '.wav')
    if not os.path.exists(p): open(p, 'wb').write(b)
print('same audio twice:', [v for v in seen.values() if len(v) > 1])
print('columns: id total lead tail talk gap talk/letter peak letters')
def show(t, r): print(t); [print('  ', *x) for x in r]
show('slowest per letter', sorted(rows, key=lambda r: -r[6])[:14]); show('fastest per letter', sorted(rows, key=lambda r: r[6])[:10])
show('long pauses', [r for r in rows if r[5] > .7]); show('clipped or quiet', [r for r in rows if r[7] > .99 or r[7] < .1])
show('no quiet at an end', [r for r in rows if r[2] < .02 or r[3] < .03])
