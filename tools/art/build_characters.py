"""
Ritaglia i personaggi in parti animabili e impacchetta gli atlas del gioco.

  python tools/art/build_characters.py            -> tutti
  python tools/art/build_characters.py tacmar     -> uno solo

Ingresso : art/characters/<id>.webp  (figura intera scontornata, 4x la tavola)
Ritocchi : art/override/<id>/<parte>.png  (facoltativo: se esiste sostituisce la parte generata,
           stesse dimensioni del file che trovi in art/parts/<id>/<parte>.png dopo --parts)
Uscita   : public/assets/characters/<id>.webp  (immagine) e src/characters/atlas/<id>.json (misure)
"""
import json, os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from characters_def import C, BOXES
from legs import leg, SPEC

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
S = 4           # scala sorgente
OUT = 3.0       # scala di uscita (pixel atlas per pixel tavola)
SH = 4          # bit frazionari per cv2

def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) for i in (4, 2, 0)], np.float32)   # BGR

def polymask(shape, polys, x0, y0, scale=S):
    m = np.zeros(shape, np.uint8)
    for p in polys:
        pts = np.round((np.array(p, np.float64) - [x0, y0]) * scale * (1 << SH)).astype(np.int32)
        cv2.fillPoly(m, [pts], 255, cv2.LINE_AA, SH)
    return m.astype(np.float32) / 255

def as_list(m): return m if isinstance(m[0], list) else [m]

def over(dst, rgb, a):
    """compone rgb (non premoltiplicato) con alpha a sopra dst premoltiplicato"""
    a = a[..., None]
    dst[..., :3] = rgb * a + dst[..., :3] * (1 - a)
    dst[..., 3:] = a * 255 + dst[..., 3:] * (1 - a)

def render(polys_fill, src=None, mask=None, cut=None, box=None, paint=()):
    """disegna una parte su una tela che copre box=(x0,y0,x1,y1) in coordinate tavola"""
    x0, y0, x1, y1 = box
    h, w = int(round((y1 - y0) * S)), int(round((x1 - x0) * S))
    d = np.zeros((h, w, 4), np.float32)
    for col, p in polys_fill:
        over(d, np.broadcast_to(hexc(col), (h, w, 3)), polymask((h, w), [p], x0, y0))
    if src is not None:
        img, bx, by = src
        m = polymask((h, w), mask, x0, y0)
        if cut: m *= 1 - polymask((h, w), cut, x0, y0)
        # porzione di sorgente allineata
        pad = np.zeros((h, w, 4), np.float32)
        sx, sy = int(round((x0 - bx) * S)), int(round((y0 - by) * S))
        ax, ay = max(0, -sx), max(0, -sy); ex, ey = min(w, img.shape[1] - sx), min(h, img.shape[0] - sy)
        if ex > ax and ey > ay: pad[ay:ey, ax:ex] = img[sy+ay:sy+ey, sx+ax:sx+ex]
        over(d, pad[..., :3], pad[..., 3] / 255 * m)
    for col, p in paint:                      # ritocchi dipinti SOPRA (solo dove la parte esiste gia')
        a = polymask((h, w), [p], x0, y0) * (d[..., 3] / 255)
        over(d, np.broadcast_to(hexc(col), (h, w, 3)), a)
    return d

def bbox(polys, m=3):
    a = np.concatenate([np.array(p, np.float64) for p in polys])
    x0, y0 = np.floor(a.min(0) - m); x1, y1 = np.ceil(a.max(0) + m)
    # multipli di 4 px tavola -> dimensioni intere dopo la riduzione
    return float(x0), float(y0), float(x0 + np.ceil((x1 - x0) / 4) * 4), float(y0 + np.ceil((y1 - y0) / 4) * 4)

def shrink(d):
    h, w = d.shape[:2]
    return cv2.resize(d, (int(round(w * OUT / S)), int(round(h * OUT / S))), interpolation=cv2.INTER_AREA)

def unpremul(d):
    a = d[..., 3:]; rgb = np.where(a > 0.5, d[..., :3] * 255 / np.maximum(a, 0.5), 0)
    return np.clip(np.concatenate([rgb, a], 2) + .5, 0, 255).astype(np.uint8)

def build(cid, dump=False):
    cfg = C[cid]; bx, by, _, _ = BOXES[cid]
    img = cv2.imread(f'{ROOT}/art/characters/{cid}.webp', cv2.IMREAD_UNCHANGED).astype(np.float32)
    gx, gy = cfg['ground']; flip = cfg.get('flip', False)
    parts = {}                       # nome -> (immagine premoltiplicata a OUT, x, y rispetto a terra)
    def put(name, d, box, do_flip=None):
        d = shrink(d); x0, y0, x1, y1 = box
        if flip if do_flip is None else do_flip:
            d = d[:, ::-1]; ox = gx - x1
        else: ox = x0 - gx
        ov = f'{ROOT}/art/override/{cid}/{name}.png'
        if os.path.exists(ov):
            o = cv2.imread(ov, cv2.IMREAD_UNCHANGED).astype(np.float32)
            if o.shape[:2] != d.shape[:2]: o = cv2.resize(o, (d.shape[1], d.shape[0]), interpolation=cv2.INTER_AREA)
            o[..., :3] *= o[..., 3:] / 255; d = o; print('   ritocco:', cid, name)
        parts[name] = (d, ox, y0 - gy)

    em = cfg.get('emblem')
    if em:                            # la Z va staccata: quando il personaggio si gira non deve specchiarsi
        b = bbox([em['poly']], 1); x0, y0, x1, y1 = b
        X0, Y0, X1, Y1 = [int(round(v)) for v in ((x0-bx)*S, (y0-by)*S, (x1-bx)*S, (y1-by)*S)]
        sub = img[Y0:Y1, X0:X1].copy()
        lum = sub[..., 2] * .5 + sub[..., 1] * .4 + sub[..., 0] * .1
        pm = polymask(sub.shape[:2], [em['poly']], x0, y0)
        a = np.clip((lum - 62) / 62, 0, 1) * pm
        n, lab, st, _ = cv2.connectedComponentsWithStats((a > .35).astype(np.uint8))
        keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 160]).astype(np.uint8)
        a *= cv2.dilate(keep, np.ones((5, 5), np.uint8))
        gold = np.median(sub[a > .95][:, :3], axis=0) if (a > .95).any() else hexc('#cda883')
        rgb = np.where(a[..., None] > .9, sub[..., :3], gold)
        d = np.zeros(sub.shape, np.float32); over(d, rgb, a)
        put('emblem', d, b, False if flip else None)
        if flip:                      # la posizione si specchia, il disegno no
            parts['emblem'] = (parts['emblem'][0], gx - x1, y0 - gy)
        hole = cv2.dilate((a > .04).astype(np.uint8), np.ones((9, 9), np.uint8))
        fixed = cv2.inpaint(np.clip(sub[..., :3], 0, 255).astype(np.uint8), hole, 9, cv2.INPAINT_TELEA).astype(np.float32)
        fixed = np.where(hole[..., None] > 0, cv2.GaussianBlur(fixed, (0, 0), 3), fixed)
        img[Y0:Y1, X0:X1, :3] = fixed

    allp = dict(cfg['parts']); allp.update(cfg.get('extra', {}))
    for name, p in allp.items():
        mask = as_list(p['mask']); fill = p.get('fill', [])
        b = bbox(mask + [f[1] for f in fill])
        put(name, render(fill, (img, bx, by), mask, p.get('cut'), b, p.get('paint', ())), b)

    for name, cl in cfg.get('clone', {}).items():
        d, ox, oy = parts[cl['of']]; d = d.copy(); d[..., :3] *= np.array(cl['shade'], np.float32)
        parts[name] = (d, ox + cl['at'][0] * (-1 if flip else 1), oy + cl['at'][1])

    kind, L, shoe = SPEC[cid]         # gambe di profilo, anca in (0,-L)
    for name, near in (('runF', False), ('runN', True)):
        polys = [(c, [(x, y - L) for x, y in q]) for c, q in leg(kind, L, near, shoe)]
        b = bbox([q for _, q in polys])
        d = render(polys, box=b); parts[name] = (shrink(d), b[0], b[1])

    if dump:
        os.makedirs(f'{ROOT}/art/parts/{cid}', exist_ok=True)
        for n, (d, _, _) in parts.items(): cv2.imwrite(f'{ROOT}/art/parts/{cid}/{n}.png', unpremul(d))

    # impacchettamento a ripiani
    PAD = 10; names = sorted(parts, key=lambda n: -parts[n][0].shape[0]); best = None
    for W in (1024, 1280, 1536, 1792, 2048):
        x = y = PAD; row = 0; pos = {}; ok = True
        for n in names:
            h, w = parts[n][0].shape[:2]
            if w + 2 * PAD > W: ok = False; break
            if x + w + PAD > W: x = PAD; y += row + PAD; row = 0
            pos[n] = (x, y); x += w + PAD; row = max(row, h)
        if ok:
            H = y + row + PAD
            if H <= 2048 and (best is None or W * H < best[0] * best[1]): best = (W, H, pos)
    W, H, pos = best; atlas = np.zeros((H, W, 4), np.float32); frames = {}
    for n, (d, ox, oy) in parts.items():
        h, w = d.shape[:2]; x, y = pos[n]; atlas[y:y+h, x:x+w] = d
        # celle della mesh: solo quelle che contengono disegno
        CELL = 30; al = cv2.dilate((d[..., 3] > 4).astype(np.uint8), np.ones((5, 5), np.uint8))
        cols, rows = -(-w // CELL), -(-h // CELL)
        cells = ''.join('1' if al[j*CELL:(j+1)*CELL, i*CELL:(i+1)*CELL].any() else '0' for j in range(rows) for i in range(cols))
        frames[n] = dict(x=x, y=y, w=w, h=h, ox=round(ox, 3), oy=round(oy, 3), cells=cells)
    os.makedirs(f'{ROOT}/public/assets/characters', exist_ok=True)
    os.makedirs(f'{ROOT}/src/characters/atlas', exist_ok=True)
    from PIL import Image
    im = Image.fromarray(cv2.cvtColor(unpremul(atlas), cv2.COLOR_BGRA2RGBA))
    im.save(f'{ROOT}/public/assets/characters/{cid}.webp', quality=90, method=6, alpha_quality=100)
    json.dump(dict(scale=OUT, width=W, height=H, ground=[gx, gy], flip=flip, leg=L, frames=frames),
              open(f'{ROOT}/src/characters/atlas/{cid}.json', 'w'), separators=(',', ':'))
    return cid, W, H, len(parts)

if __name__ == '__main__':
    from multiprocessing import Pool
    from functools import partial
    ids = [a for a in sys.argv[1:] if not a.startswith('-')] or list(C)
    with Pool(min(4, len(ids))) as p:
        for r in p.imap_unordered(partial(build, dump='--parts' in sys.argv), ids): print(*r)
