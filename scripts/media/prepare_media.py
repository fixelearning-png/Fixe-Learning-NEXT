"""Prepara a media aprovada da Unidade 1 para o armazenamento privado da plataforma.

Entrada : PPTX finais aprovados (imagens embutidas) + pastas 05_Media (áudio/vídeo originais).
Saída   : storage/media/unit1/<L01|L02|SC01>/... (fora de public/; servido só por rota autenticada)
          storage/media/unit1/manifest.json (inventário com origem, tamanhos, duração e checksums)
Uso     : python3 scripts/media/prepare_media.py <pasta_pptx_media_extraida> <pasta_Fixe_Learning_Lesson_01_English_Revision_v3> <cues.json>
"""
import sys, os, json, subprocess, hashlib, shutil
from PIL import Image
PX, SRC, CUES = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'storage', 'media', 'unit1')
OUT = os.path.abspath(OUT)
here = os.path.dirname(__file__)
amap = json.load(open(os.path.join(here, 'assets_map.json')))
manifest = {'images': [], 'audio': [], 'video': [], 'cards': []}

def md5(p):
    return hashlib.md5(open(p, 'rb').read()).hexdigest()

def probe(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True)
    return round(float(r.stdout.strip() or 0), 2)

# 1. Imagens -> WebP em duas larguras (ecrã pequeno / grande)
for lesson, m in amap.items():
    od = os.path.join(OUT, lesson, 'img'); os.makedirs(od, exist_ok=True)
    for key, fname in m.items():
        src = os.path.join(PX, lesson, fname)
        im = Image.open(src); im = im.convert('RGBA' if im.mode in ('RGBA', 'P', 'LA') else 'RGB')
        outs = {}
        for tag, w in (('sm', 640), ('lg', 1280)):
            x = im
            if im.width > w:
                x = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            p = os.path.join(od, f'{key}.{tag}.webp'); x.save(p, 'WEBP', quality=74, method=4)
            outs[tag] = dict(path=os.path.relpath(p, OUT), bytes=os.path.getsize(p), width=x.width, height=x.height)
        manifest['images'].append(dict(lesson=lesson, key=key, source=f'{lesson} deck ppt/media/{fname}', source_md5=md5(src), **{k: v for k, v in outs.items()}))

# 2. Cartões digitais privados do SC01 (PNG aprovados -> WebP)
cards_dir = os.path.join(SRC, 'Final_Social_Club_01', '07_Printables', 'Digital_Cards')
od = os.path.join(OUT, 'SC01', 'cards'); os.makedirs(od, exist_ok=True)
for f in sorted(os.listdir(cards_dir)):
    im = Image.open(os.path.join(cards_dir, f)).convert('RGB')
    if im.width > 900: im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
    key = f.replace('SC01_Private_Card_', '').replace('.png', '').lower()
    p = os.path.join(od, key + '.webp'); im.save(p, 'WEBP', quality=80)
    manifest['cards'].append(dict(key=key, source=f'Final_Social_Club_01/07_Printables/Digital_Cards/{f}', path=os.path.relpath(p, OUT), bytes=os.path.getsize(p)))

# 3. Áudio: original intacto (vozes aprovadas) + versão "poupança de dados" 48 kbps mono + legendas VTT
cues = json.load(open(CUES))
def vtt(c):
    def ts(t):
        h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
        return f'{h:02d}:{m:02d}:{s:06.3f}'
    lines = ['WEBVTT', '']
    for i, r in enumerate(c['cues'], 1):
        lines += [str(i), f"{ts(r['start'])} --> {ts(r['end'])}", r['text'], '']
    return '\n'.join(lines)
for key, c in cues.items():
    lesson = key.split('_')[0]
    od = os.path.join(OUT, lesson, 'audio'); os.makedirs(od, exist_ok=True)
    src = os.path.join(SRC, c['file'])
    base = os.path.basename(c['file'])[:-4]
    orig = os.path.join(od, base + '.mp3'); shutil.copyfile(src, orig)
    low = os.path.join(od, base + '.low.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-b:a', '48k', low], check=True)
    v = os.path.join(od, base + '.vtt'); open(v, 'w').write(vtt(c))
    manifest['audio'].append(dict(lesson=lesson, key=key, source=c['file'], source_md5=md5(src), duration=probe(src),
        original=os.path.relpath(orig, OUT), original_bytes=os.path.getsize(orig), low=os.path.relpath(low, OUT), low_bytes=os.path.getsize(low),
        captions=os.path.relpath(v, OUT), cue_method=c['method'], cues_verified_by_ear=False))

# 4. Vídeo: 540p e 360p H.264 (faststart) + poster
videos = {
 'L01_Video_Silent': ('L01', 'Final_Lesson_01/05_Media/Video/L01_Video_Silent.mp4', False),
 'L01_Video_Extract': ('L01', 'Final_Lesson_01/05_Media/Video/L01_Video_Extract_0015-0035.mp4', True),
 'L02_Where_Are_You_From': ('L02', 'Final_Lesson_02/05_Media/Video/L02_Where_Are_You_From.mp4', True),
 'L02_Countries_Song': ('L02', 'Final_Lesson_02/05_Media/Video/L02_Countries_Song.mp4', True),
}
for key, (lesson, rel, has_audio) in videos.items():
    od = os.path.join(OUT, lesson, 'video'); os.makedirs(od, exist_ok=True)
    src = os.path.join(SRC, rel); entry = dict(lesson=lesson, key=key, source=rel, source_md5=md5(src), duration=probe(src), has_audio=has_audio, renditions={})
    for tag, h, crf, ab in (('540p', 540, 28, '96k'), ('360p', 360, 30, '64k')):
        out = os.path.join(od, f'{key}.{tag}.mp4')
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-vf', f'scale=-2:{h}', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
        cmd += (['-c:a', 'aac', '-b:a', ab] if has_audio else ['-an'])
        subprocess.run(cmd + [out], check=True)
        entry['renditions'][tag] = dict(path=os.path.relpath(out, OUT), bytes=os.path.getsize(out))
    poster = os.path.join(od, f'{key}.poster.webp')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '2', '-i', src, '-frames:v', '1', '-vf', 'scale=-2:540', '/tmp/_p.png'], check=True)
    Image.open('/tmp/_p.png').save(poster, 'WEBP', quality=70)
    entry['poster'] = os.path.relpath(poster, OUT); entry['captions'] = None
    manifest['video'].append(entry)

json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, ensure_ascii=False)
print('images', len(manifest['images']), 'audio', len(manifest['audio']), 'video', len(manifest['video']), 'cards', len(manifest['cards']))
