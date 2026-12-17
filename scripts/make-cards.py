# Cartões no modelo Fixe Learning (o mesmo dos cartões de convidado do Social Club 1):
# cabeçalho azul com o logótipo, faixa laranja, fotografia à esquerda e os dados à direita.
# Usa como base o cartão aprovado SC01/card_joana_mota e as fotografias aprovadas das aulas.
# Uso: python3 scripts/make-cards.py  → storage/media/unit1/<aula>/img/card_*.{lg,sm}.webp + manifest.json
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), '..', 'storage', 'media', 'unit1')
FONTS = os.path.join(os.path.dirname(__file__), '..', 'assets', 'fonts')
BASE = os.path.join(ROOT, 'SC01/img/card_joana_mota.lg.webp')
NAVY, LABEL = (11, 37, 87), (74, 96, 140)
BOX = (112, 302, 408, 678)  # zona da fotografia no modelo

img = lambda l, k: os.path.join(ROOT, f'{l}/img/{k}.lg.webp')

def font(w, s): return ImageFont.truetype(os.path.join(FONTS, f'Inter-{w}.otf'), s)

def photo_into(card, src):
    x0, y0, x1, y1 = BOX; w, h = x1 - x0, y1 - y0
    mask = Image.new('L', (w, h), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), 16, fill=255)
    if src and src != 'GUEST':
        p = Image.open(src).convert('RGB')
        r = max(w / p.width, h / p.height); p = p.resize((round(p.width * r), round(p.height * r)), Image.LANCZOS)
        left = (p.width - w) // 2; top = max(0, min(p.height - h, int((p.height - h) * 0.25)))
        p = p.crop((left, top, left + w, top + h))
    else:  # «tu»: silhueta neutra nas cores da marca (sem inventar uma pessoa)
        p = Image.new('RGB', (w, h), (232, 238, 248)); d = ImageDraw.Draw(p)
        d.ellipse((w * .3, h * .18, w * .7, h * .5), fill=(160, 178, 210)); d.rounded_rectangle((w * .15, h * .55, w * .85, h * 1.05), 80, fill=(160, 178, 210))
        if src == 'GUEST': t = ''  # convidado sem fotografia aprovada: silhueta neutra, sem «YOU»
        else: t = 'YOU'
        f = font('Bold', 38); tw = d.textlength(t, font=f); d.text(((w - tw) / 2, h * .62), t, font=f, fill=NAVY)
    card.paste(p, (x0, y0), mask)
    ImageDraw.Draw(card).rounded_rectangle((x0 - 2, y0 - 2, x1 + 1, y1 + 1), 18, outline=(200, 208, 224), width=3)

def make(lesson, key, src, fields):
    if src and '/card_' in src:  # cartão aprovado do Social Club: já tem a fotografia no sítio certo
        card = Image.open(src).convert('RGBA')
    else:
        card = Image.open(BASE).convert('RGBA'); photo_into(card, src)
    d = ImageDraw.Draw(card)
    y = 300 if len(fields) == 3 else 370 if len(fields) == 2 else 430
    for label, value in fields:
        d.text((470, y), label, font=font('SemiBold', 34), fill=LABEL)
        if value.startswith('flag:'):  # bandeira em vez do nome: o aluno observa e diz/escreve o país
            fl = Image.open(img(*value[5:].split('/'))).convert('RGB'); fh = 104; fl = fl.resize((round(fl.width * fh / fl.height), fh), Image.LANCZOS)
            m = Image.new('L', fl.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, fl.width - 1, fl.height - 1), 10, fill=255)
            card.paste(fl, (470, y + 46), m); ImageDraw.Draw(card).rounded_rectangle((469, y + 45, 470 + fl.width, y + 46 + fh), 10, outline=(200, 208, 224), width=2)
            y += 142; continue
        size = 72
        while d.textlength(value, font=font('Bold', size)) > 610 and size > 44: size -= 4
        d.text((470, y + 42), value, font=font('Bold', size), fill=NAVY)
        y += 142
    # retira a sombra dura semitransparente do modelo (fica cinzenta sobre fundo branco) e recorta à volta do cartão
    a = card.getchannel('A').point(lambda v: 255 if v >= 200 else 0); card.putalpha(a); card = card.crop(a.getbbox())
    # sem a faixa vazia (pêssego) no fundo do cartão: corta-se onde acaba o branco e arredondam-se os cantos de baixo
    cx = card.width // 2; y = card.height - 1
    while y > card.height * .6 and (card.getpixel((cx, y))[3] < 200 or card.getpixel((cx, y))[:3] != (255, 255, 255)): y -= 1
    card = card.crop((0, 0, card.width, y - 6))
    rad = 26; m = Image.new('L', card.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, -rad, card.width - 1, card.height - 1), rad, fill=255)
    from PIL import ImageChops; card.putalpha(ImageChops.multiply(card.getchannel('A'), m))
    os.makedirs(os.path.join(ROOT, lesson, 'img'), exist_ok=True)
    out = {}
    for sz, width in (('lg', card.width), ('sm', card.width // 2)):
        im = card if sz == 'lg' else card.resize((width, round(card.height * width / card.width)), Image.LANCZOS)
        path = f'{lesson}/img/{key}.{sz}.webp'
        im.save(os.path.join(ROOT, path), 'WEBP', quality=88)
        out[sz] = {'path': path, 'bytes': os.path.getsize(os.path.join(ROOT, path)), 'width': im.width, 'height': im.height}
    return {'lesson': lesson, 'key': key, 'source': 'Gerado no modelo do cartão Fixe Learning (SC01/card_joana_mota)', **out}

CARDS = [
    # Social Club 1: os cartões aprovados, agora com os dados escritos (antes só tinham a fotografia)
    ('SC01', 'gcard_sara_dias', img('SC01', 'card_sara_dias'), [('First name', 'Sara'), ('Surname', 'DIAS'), ('Country', 'Cape Verde')]),
    ('SC01', 'gcard_ines_costa', img('SC01', 'card_ines_costa'), [('First name', 'Inês'), ('Surname', 'COSTA'), ('Country', 'Portugal')]),
    ('SC01', 'gcard_joana_mota', img('SC01', 'card_joana_mota'), [('First name', 'Joana'), ('Surname', 'MOTA'), ('Country', 'Mozambique')]),
    ('SC01', 'gcard_paulo_melo', img('SC01', 'card_paulo_melo'), [('First name', 'Paulo'), ('Surname', 'MELO'), ('Country', 'Brazil')]),
    ('SC01', 'gcard_daniel_pires', img('SC01', 'card_daniel_pires'), [('First name', 'Daniel'), ('Surname', 'PIRES'), ('Country', 'Portugal')]),
    ('SC01', 'gcard_alex_lima', img('SC01', 'card_alex_lima'), [('First name', 'Alex'), ('Surname', 'LIMA'), ('Country', 'Angola')]),
    ('SC01', 'gcard_sara_costa', img('SC01', 'card_sara_costa'), [('First name', 'Sara'), ('Surname', 'COSTA'), ('Country', 'Portugal')]),
    ('SC01', 'gcard_rui_neto', 'GUEST', [('First name', 'Rui'), ('Surname', 'NETO'), ('Country', 'Angola')]),
    ('SC01', 'gcard_lucia_faria', 'GUEST', [('First name', 'Lúcia'), ('Surname', 'FARIA'), ('Country', 'Brazil')]),
    ('SC01', 'gcard_tomas_vaz', 'GUEST', [('First name', 'Tomás'), ('Surname', 'VAZ'), ('Country', 'Cape Verde')]),
    ('SC01', 'gcard_ana_reis', 'GUEST', [('First name', 'Ana'), ('Surname', 'REIS'), ('Country', 'Mozambique')]),
    # Lesson 01
    ('L01', 'card_secret_sara', None, [('Secret name', 'Sara')]),
    ('L01', 'card_role_mateus', img('L01', 'mateus'), [('Name', 'Mateus'), ('Class', '2')]),
    # Fala (L01 piloto): o aluno é esta pessoa — mesmo cartão em todo o lado, em vez de crachás
    ('L01', 'card_nia', img('L01', 'nia'), [('Name', 'Nia'), ('Class', '2')]),
    ('L01', 'card_beatriz', img('L01', 'beatriz'), [('Name', 'Beatriz'), ('Class', '1')]),
    ('L01', 'card_mia', img('L01', 'mia'), [('Name', 'Mia'), ('Class', '2')]),
    ('L01', 'card_alex', img('L01', 'alex'), [('Name', 'Alex'), ('Class', '2')]),
    ('L01', 'card_nia_reception', img('L01', 'nia'), [('Name', 'Nia'), ('Job', 'Receptionist')]),
    # Lesson 02
    ('L02', 'card_you_ana', None, [('Name', 'Ana'), ('Country', 'flag:L02/flag_angola')]),
    ('L02', 'card_beatriz', img('L02', 'beatriz'), [('Name', 'Beatriz'), ('Country', 'flag:L02/flag_cape_verde')]),
    ('L02', 'card_mateus', img('L01', 'mateus'), [('Name', 'Mateus'), ('Country', 'flag:L02/flag_mozambique')]),
    ('L02', 'card_ana_brazil', img('L02', 'frame_woman_brazil'), [('Name', 'Ana'), ('Country', 'flag:L02/flag_brazil')]),
    ('L02', 'card_you_rita', None, [('Name', 'Rita'), ('Country', 'flag:L02/flag_portugal')]),
]
if __name__ == '__main__':
    mf_path = os.path.join(ROOT, 'manifest.json'); mf = json.load(open(mf_path))
    made = [make(*c) for c in CARDS]
    keys = {(m['lesson'], m['key']) for m in made}
    mf['images'] = [i for i in mf['images'] if (i['lesson'], i['key']) not in keys] + made
    json.dump(mf, open(mf_path, 'w'), indent=1, ensure_ascii=False)
    print('cartões:', len(made))
