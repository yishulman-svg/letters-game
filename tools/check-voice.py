"""Unpack a zip of recordings into recordings/original and report on each expected line. Audio only; never overwrites."""
import sys, os, re, json, zipfile, subprocess
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8')
zp, out = sys.argv[1], sys.argv[2]
OK = {'.mp3', '.wav', '.m4a', '.ogg', '.opus', '.webm', '.aac', '.flac'}
z = zipfile.ZipFile(zp); os.makedirs(out, exist_ok=True); got = {}
for i in z.infolist():
    if i.is_dir(): continue
    name = os.path.basename(i.filename.replace('\\', '/')); stem, ext = os.path.splitext(name)
    if ext.lower() not in OK or i.file_size > 30e6: print('SKIPPED', i.filename, i.file_size); continue
    p = os.path.join(out, name)
    if not os.path.exists(p): open(p, 'wb').write(z.read(i))
    got[stem] = p
ids = json.loads(subprocess.run(['node', 'tools/check-lines.mjs', '--ids'], capture_output=True, text=True, encoding='utf-8', check=True).stdout)
print(len(got), 'files;', 'missing:', [i for i in ids if i not in got], 'extra:', [g for g in got if g not in ids])
def probe(k):
    p = got[k]
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels:format=duration:format_tags', '-of', 'json', p], capture_output=True, text=True, encoding='utf-8').stdout or '{}')
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'silencedetect=n=-42dB:d=0.35,volumedetect', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    g = lambda r: (re.findall(r, e) or ['?'])[0]
    s = (j.get('streams') or [{}])[0]; f = j.get('format', {})
    return k, round(float(f.get('duration', 0)), 2), s.get('codec_name'), s.get('sample_rate'), s.get('channels'), g(r'mean_volume: (\S+)'), g(r'max_volume: (\S+)'), len(re.findall('silence_start', e)), f.get('tags', {})
with ThreadPoolExecutor(6) as ex: rows = list(ex.map(probe, sorted(got)))
print('tags', {json.dumps(r[8], ensure_ascii=False) for r in rows})
for r in rows: print(*r[:8], sep='\t')
