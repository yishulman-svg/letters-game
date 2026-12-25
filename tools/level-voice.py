"""Even out loudness of the approved voice files: python -I tools/level-voice.py recordings/original public/audio [.wav]"""
import sys, os, subprocess, array, math
from concurrent.futures import ThreadPoolExecutor
src, out = sys.argv[1:3]; EXT = sys.argv[3] if len(sys.argv) > 3 else '.mp3'
RATE, TARGET, TOP = 24000, -19.0, 0.84
def pcm(p):
    a = array.array('h'); a.frombytes(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout)
    return [v / 32768 for v in a]
def loud(a):
    n = 480; e = [sum(v * v for v in a[i:i + n]) / n for i in range(0, len(a) - n, n)]
    top = max(e); act = [x for x in e if x > top * 0.003]          # only while someone is speaking
    return 10 * math.log10(sum(act) / len(act))
def soft(v):                                                        # rounds off peaks instead of clipping them
    k = 0.6; s = abs(v)
    return v if s <= k else math.copysign(k + (TOP - k) * math.tanh((s - k) / (TOP - k)), v)
def one(f):
    a = pcm(os.path.join(src, f)); g = TARGET - loud(a); m = 10 ** (g / 20); n = len(a)
    a = [soft(v * m) * min(1, i / 120, (n - i) / 360) for i, v in enumerate(a)]
    b = array.array('h', [0] * 960 + [int(v * 32767) for v in a] + [0] * 960).tobytes()
    q = os.path.join(out, os.path.splitext(f)[0] + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', q], input=b, check=True)
    r = pcm(q)
    return f, round(g, 1), round(loud(r), 1), round(max(map(abs, r)), 2), round(len(r) / RATE - n / RATE, 2)
with ThreadPoolExecutor(6) as ex: rows = list(ex.map(one, sorted(x for x in os.listdir(src) if x.endswith(EXT))))
print(len(rows), 'files; loudness', min(r[2] for r in rows), 'to', max(r[2] for r in rows), '; top peak', max(r[3] for r in rows), '; added seconds', min(r[4] for r in rows), max(r[4] for r in rows))
print('largest changes', sorted(rows, key=lambda r: -abs(r[1]))[:4])
