# «How many?» (L01): recorta os 10 objetos da folha gerada com IA (scripts/media/howmany_sheet.png, grelha 5×2)
# e monta cada imagem com a quantidade EXATA de cópias, para o número nunca depender da IA.
import json, os
from PIL import Image, ImageChops, ImageDraw, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{R}/storage/media/unit1'
NAMES = ['bag', 'computer', 'phone', 'apple', 'book', 'chair', 'pen', 'cup', 'banana', 'car']
COUNT = {'bag': 1, 'computer': 2, 'phone': 3, 'apple': 4, 'book': 5, 'chair': 6, 'pen': 7, 'cup': 8, 'banana': 9, 'car': 10}
LAYOUT = {1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3], 10: [5, 5]}
sheet = Image.open(f'{R}/scripts/media/howmany_sheet.png').convert('RGB'); W, H = sheet.size
def cut(i):
    c, r = i % 5, i // 5
    cell = sheet.crop((c * W // 5, r * H // 2, (c + 1) * W // 5, (r + 1) * H // 2))
    diff = ImageChops.difference(cell, Image.new('RGB', cell.size, 'white')).convert('L').point(lambda v: 255 if v > 14 else 0)
    # só o objeto maior da célula (sem pedaços do vizinho)
    import cv2, numpy as np
    m = cv2.dilate(np.array(diff), np.ones((9, 9), np.uint8))
    n_, lab, st, _ = cv2.connectedComponentsWithStats(m)
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    x, y, w, h = st[big, :4]
    keep = Image.fromarray(((lab == big) * 255).astype('uint8'))
    cell = Image.composite(cell, Image.new('RGB', cell.size, 'white'), keep)
    obj = cell.crop((x, y, x + w, y + h))
    # fundo branco → transparente, com bordas suaves (a sombra suave fica)
    a = ImageChops.difference(obj, Image.new('RGB', obj.size, 'white')).convert('L').point(lambda v: min(255, v * 9)).filter(ImageFilter.GaussianBlur(.6))
    o = obj.convert('RGBA'); o.putalpha(a); return o
man = json.load(open(f'{OUT}/manifest.json'))
for i, n in enumerate(NAMES):
    obj = cut(i); k = COUNT[n]; rows = LAYOUT[k]
    CW, CH = 1200, 800; pad = 40
    canvas = Image.new('RGB', (CW, CH), (255, 255, 255))
    cellh = (CH - 2 * pad) / len(rows); maxcols = max(rows); cellw = (CW - 2 * pad) / maxcols
    s = min(cellw * .82 / obj.width, cellh * .78 / obj.height)
    o = obj.resize((max(1, int(obj.width * s)), max(1, int(obj.height * s))), Image.LANCZOS)
    for ri, nc in enumerate(rows):
        x0 = (CW - nc * cellw) / 2
        for ci in range(nc):
            x = int(x0 + ci * cellw + (cellw - o.width) / 2); y = int(pad + ri * cellh + (cellh - o.height) / 2)
            canvas.paste(o, (x, y), o)
    key = f'howmany_{n}'; e = {'lesson': 'L01', 'key': key, 'source': f'Gerado com IA (ElevenLabs, gpt-image-2) e montado com {k} cópia(s) — scripts/make-howmany.py'}
    for tag, w in (('lg', 1200), ('sm', 600)):
        im = canvas if w == CW else canvas.resize((w, w * CH // CW), Image.LANCZOS)
        p = f'L01/img/{key}.{tag}.webp'; im.save(f'{OUT}/{p}', 'WEBP', quality=86)
        e[tag] = {'path': p, 'bytes': os.path.getsize(f'{OUT}/{p}'), 'width': im.width, 'height': im.height}
    man['images'] = [x for x in man['images'] if x['key'] != key or x['lesson'] != 'L01'] + [e]
json.dump(man, open(f'{OUT}/manifest.json', 'w'), indent=2, ensure_ascii=False)
print('imagens:', len(NAMES))
