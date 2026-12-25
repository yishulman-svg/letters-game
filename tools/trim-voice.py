"""Shorten the silence around each recording, leaving the speech untouched: python -I tools/trim-voice.py recordings/third recordings/third-trimmed"""
import sys, os, wave, array, math
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); cut = []; floor = []
for f in sorted(os.listdir(src)):
    w = wave.open(os.path.join(src, f)); r = w.getframerate(); a = array.array('h'); a.frombytes(w.readframes(w.getnframes())); n = r // 200
    e = [math.sqrt(sum(v * v for v in a[i:i + n]) / n) for i in range(0, len(a) - n, n)]; top = max(e)
    on = [i for i, v in enumerate(e) if v > top * .008]                       # low threshold: keeps soft h, s and f sounds
    p, q = max(0, on[0] * n - int(.08 * r)), min(len(a), on[-1] * n + int(.16 * r))
    floor.append(sum(sorted(e)[:20]) / 20 / top)
    o = wave.open(os.path.join(out, f), 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(r); o.writeframes(a[p:q].tobytes()); o.close()
    cut.append((round(p / r, 2), round((len(a) - q) / r, 2), f))
print(len(cut), 'files; cut from start', min(cut)[0], 'to', max(cut)[0], '; from end', min(c[1] for c in cut), 'to', max(c[1] for c in cut), '; background', round(max(floor), 4)); print('least cut', sorted(cut)[:5])
