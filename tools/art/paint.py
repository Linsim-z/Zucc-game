"""Pennelli comuni agli script dei personaggi: colori, maschere a poligono, composizione."""
import cv2, numpy as np

SH = 4                                       # bit frazionari per cv2
BLK, INK, RIM, GOLD = '#100f0f', '#151313', '#dfd2c7', '#d9a767'

def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) for i in (4, 2, 0)], np.float32)   # BGR

def polymask(shape, polys, x0, y0, scale):
    m = np.zeros(shape, np.uint8)
    for p in polys:
        pts = np.round((np.array(p, np.float64) - [x0, y0]) * scale * (1 << SH)).astype(np.int32)
        cv2.fillPoly(m, [pts], 255, cv2.LINE_AA, SH)
    return m.astype(np.float32) / 255

def over(dst, rgb, a):
    """compone rgb (non premoltiplicato) con alpha a sopra dst premoltiplicato"""
    a = a[..., None]
    dst[..., :3] = rgb * a + dst[..., :3] * (1 - a)
    dst[..., 3:] = a * 255 + dst[..., 3:] * (1 - a)

def unpremul(d):
    a = d[..., 3:]; rgb = np.where(a > 0.5, d[..., :3] * 255 / np.maximum(a, 0.5), 0)
    return np.clip(np.concatenate([rgb, a], 2) + .5, 0, 255).astype(np.uint8)

# ---- forme: ogni funzione restituisce una lista di (colore, poligono)
def sym(col, half):
    """sagoma simmetrica: si dà solo la metà destra, dall'alto verso il basso"""
    return [(col, list(half) + [(-x, y) for x, y in reversed(half)])]
def two(col, *polys):
    """la stessa forma a destra e a sinistra"""
    return [(col, p) for p in polys] + [(col, [(-x, y) for x, y in p]) for p in polys]
def stroke(pts, w=1.6, col=BLK, tip=.12):
    """tratto a pennello: pieno in mezzo, sottile in punta"""
    p = np.array(pts, np.float64)
    if len(p) > 2:                           # ammorbidisce la spezzata senza perdere gli spigoli
        q = [p[0]]
        for i in range(1, len(p) - 1): q += [p[i] * .75 + p[i-1] * .25, p[i] * .75 + p[i+1] * .25]
        p = np.array(q + [p[-1]])
    d = np.gradient(p, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); t = s / max(s[-1], 1e-6)
    h = (w / 2 * np.maximum(tip, np.minimum(1, 1.25 * np.sin(np.pi * np.clip(t, 0, 1)) ** .6)))[:, None]
    return [(col, [tuple(v) for v in np.concatenate([p + n * h, (p - n * h)[::-1]])])]
def strokes(pts, w=1.6, col=BLK, tip=.12):
    """tratto e sua copia speculare"""
    return stroke(pts, w, col, tip) + stroke([(-x, y) for x, y in pts], w, col, tip)
