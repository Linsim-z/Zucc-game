"""
Gambe di profilo per corsa / salto / scatto.

Nella tavola originale i personaggi stanno fermi a piedi divaricati (un piede punta indietro):
va benissimo per la posa, non per correre. Qui si disegnano gambe viste di lato nello stesso
stile (masse nere, spigoli netti, luce di taglio crema sul lato posteriore).

Coordinate locali: anca = (0,0), y verso il basso, x positivo = avanti. L = distanza anca-suola.
Ogni funzione restituisce [(colore, poligono), ...] dal fondo verso l'alto.
"""
BLK = '#100f0f'
RIM = '#dfd2c7'
RIMF = '#8b8078'     # luce attenuata per la gamba lontana

def _boot(L, rim, near):
    y = L - 21.5
    p = lambda pts: [(a, y + b) for a, b in pts]
    out = [(BLK, p([(-12,3),(-7,-3),(7,-5),(12,-2),(15,6),(27,11),(31,14),(33,21.5),(-10,21.5),(-9,10),(-13,5)]))]
    out += [(rim, p([(-12,3),(-7,-3),(-8.5,3.5),(-6.5,8),(-9,10),(-13,5)])),
            (rim, p([(-9,10),(-6.8,9),(-7.6,21.5),(-10,21.5)]))]
    if near:
        out += [(rim, p([(11,-2.2),(15,6),(27,11),(31,14),(33,21.5),(30.8,17.5),(26,13.2),(13.4,8.4)]))]
    else:
        out += [(rim, p([(15,6),(27,11),(31,14),(33,21.5),(31,17.5),(26.5,12.6),(15,7.6)]))]
    return out

def _block(L, rim, near):
    y = L - 21.5
    p = lambda pts: [(a, y + b) for a, b in pts]
    out = [(BLK, p([(-10,-3),(9,-4),(13,2),(14.5,7),(30,11),(33.5,21.5),(-10,21.5),(-10.5,8)]))]
    out += [(rim, p([(12.4,1.4),(14.5,7),(30,11),(33.5,21.5),(31.4,21.5),(28.4,13.4),(12.6,9.6),(11,4)])),
            (rim, p([(-10,-3),(-7.2,-3),(-7.6,8),(-7,21.5),(-10,21.5),(-10.5,8)]))]
    return out

def _heel(L, rim, near):
    y = L - 22
    p = lambda pts: [(a, y + b) for a, b in pts]
    out = [(BLK, p([(-4.5,-4),(5,-4),(7.5,4),(21,18.5),(24,22),(13,22),(4.5,14),(2,22),(-1.2,22),(-2,12.5),(-6,6)]))]
    out += [(rim, p([(-4.5,-4),(-2.6,-4),(-3.8,5.6),(-0.4,12),(0,22),(-1.2,22),(-2,12.5),(-6,6)]))]
    if near:
        out += [(rim, p([(5,-4),(7.5,4),(21,18.5),(24,22),(20.2,20),(6,6.4)]))]
    return out

SHOE = dict(boot=_boot, block=_block, heel=_heel)

def _band(edge, w, taper=True):
    """striscia di luce lungo un bordo (lista di punti), spessa w verso l'interno (+x)."""
    n = len(edge)
    inner = []
    for i, (x, y) in enumerate(edge):
        k = w
        if taper and i in (0, n - 1): k = 0.4
        inner.append((x + k, y))
    return edge + inner[::-1]

def leg(kind, L, near, shoe):
    rim = RIM if near else RIMF
    rw = 3.4 if near else 2.0
    o = []
    if kind == 'jogger':
        back = [(-15,-9),(-17,L*.18),(-16,L*.42),(-15,L*.57),(-18.5,L*.62),(-10,L*.68)]
        front = [(9,L*.69),(15,L*.62),(13.5,L*.50),(15,L*.22),(14,-9)]
        o.append((BLK, [(-9,L*.6),(8,L*.6),(7,L-18),(-7,L-18)]))
        o.append((BLK, back + front))
        o.append(('#1f1c1c', [(2,L*.04),(12,L*.02),(12.5,L*.24),(9,L*.46),(3,L*.30)]))
        o.append((rim, _band([(-17,L*.18),(-16,L*.42),(-15,L*.57)], rw)))
        o.append((rim, [(-15,L*.57),(-18.5,L*.62),(-10,L*.68),(-12.5,L*.635),(-6,L*.585)] if near else [(-15,L*.57),(-18,L*.62),(-10,L*.675),(-13,L*.625)]))
        o.append((rim, _band([(-8.6,L*.70),(-7.4,L*.78),(-7,L-23)], rw*.7)))
    elif kind == 'culotte':
        o.append((BLK, [(-7.5,L*.44),(7.5,L*.44),(6,L-18),(-6,L-18)]))
        o.append((BLK, [(-14,-9),(-16,L*.2),(-19,L*.50),(-13,L*.535),(8,L*.555),(14,L*.52),(14,L*.2),(13,-9)]))
        if near: o.append(('#282425', [(-13,-4),(8,-4),(9,L*.2),(4,L*.53),(-13,L*.52),(-16,L*.49),(-13.5,L*.2)]))
        o.append((rim, _band([(-15.4,L*.12),(-16.4,L*.24),(-19,L*.50)], rw*1.05)))
        o.append((rim, _band([(-8,L*.555),(-7,L*.7),(-6.4,L-23)], rw*.9)))
    elif kind == 'shorts':
        skin = '#d3c3b8' if near else BLK
        o.append((BLK, [(-8.5,L*.42),(8.5,L*.42),(6.5,L-18),(-6.5,L-18)]))
        if near:
            o.append((skin, [(-9.5,L*.44),(3,L*.44),(5,L*.54),(-1,L*.70),(-8.5,L*.67),(-10.5,L*.55)]))
            o.append(('#efe4da', [(-9.5,L*.44),(-6,L*.44),(-6.6,L*.56),(-5,L*.68),(-8.5,L*.67),(-10.5,L*.55)]))
        else:
            o.append((rim, _band([(-9,L*.48),(-9.4,L*.58),(-7,L*.72)], rw*.8)))
        o.append((BLK, [(-15,-9),(-18,L*.2),(-21,L*.42),(-9,L*.465),(9,L*.485),(15,L*.45),(15,L*.2),(13,-9)]))
        if near: o.append(('#302b2a', [(-13,-4),(5,-4),(7,L*.2),(4,L*.46),(-10,L*.44),(-17.5,L*.40),(-14.5,L*.2)]))
        o.append((rim, _band([(-16.6,L*.10),(-18.2,L*.22),(-21,L*.42)], rw*1.1)))
        o.append((rim, _band([(-7.4,L*.73),(-6.8,L-23)], rw*.6, False)))
    elif kind == 'slim':
        o.append((BLK, [(-12,-9),(-13,L*.12),(-9.5,L*.42),(-7.2,L*.52),(-6.4,L*.70),(-4.6,L-19),(4.6,L-19),(6.8,L*.70),(8.4,L*.50),(10.5,L*.42),(13,L*.12),(12,-9)]))
        o.append((rim, _band([(-12.4,L*.18),(-9.5,L*.42),(-7.2,L*.52)], rw*.75)))
        o.append((rim, _band([(-7,L*.60),(-6.4,L*.70),(-4.6,L-22)], rw*.7)))
    elif kind == 'straight':
        o.append((BLK, [(-13,-9),(-13.5,L*.16),(-11.5,L*.45),(-11,L*.6),(-10.5,L-19),(9,L-19),(10,L*.6),(11.5,L*.45),(13,L*.16),(12,-9)]))
        o.append(('#1c1919', [(1,L*.05),(10,L*.03),(9,L*.44),(6,L*.72),(3,L*.44)]))
        o.append((rim, _band([(-13.4,L*.2),(-11.5,L*.45),(-11,L*.6),(-10.6,L-24)], rw*.8)))
    elif kind == 'baggy':
        c = '#302b2b' if near else '#1b1818'
        o.append((BLK, [(-8,L*.58),(8,L*.58),(6.6,L-18),(-6.6,L-18)]))
        o.append((c, [(-15,-9),(-18,L*.2),(-20,L*.44),(-17,L*.60),(-8,L*.665),(9,L*.675),(16,L*.61),(16,L*.4),(15,-9)]))
        o.append((BLK, [(2,-6),(15,-9),(16,L*.4),(16,L*.61),(9,L*.675),(5,L*.42)]))
        o.append((rim, _band([(-17.4,L*.12),(-18.2,L*.24),(-20,L*.44),(-17,L*.60)], rw*1.1)))
        o.append((rim, _band([(-8.6,L*.68),(-7,L-23)], rw*.8, False)))
    elif kind == 'trouser':
        o.append((BLK, [(-20,-9),(-21,L*.15),(-17,L*.45),(-15,L*.62),(-13,L*.74),(-15,L-18),(12,L-18),(11,L*.74),(14,L*.55),(17,L*.3),(18,-9)]))
        o.append(('#1c1919', [(2,L*.03),(14,L*.02),(13,L*.32),(9,L*.52),(4,L*.32)]))
        o.append((rim, _band([(-21,L*.12),(-17.4,L*.42),(-15,L*.62),(-13,L*.74)], rw*1.15)))
        o.append((rim, _band([(-13,L*.74),(-14.4,L-19)], rw*.8, False)))
    elif kind == 'short':
        o.append((BLK, [(-13,-9),(-13,L*.4),(-11,L-18),(11,L-18),(13,L*.4),(13,-9)]))
        o.append((rim, _band([(-13,L*.3),(-12.4,L*.5),(-11,L-20)], rw*.8)))
    return o + SHOE[shoe](L, rim, near)

# personaggio -> (tipo pantalone, lunghezza anca-suola, scarpa)
SPEC = {
    'tacmar': ('jogger',   96, 'boot'),
    'sarluc': ('culotte',  97, 'boot'),
    'bardal': ('shorts',  106, 'boot'),
    'madste': ('culotte',  80, 'boot'),
    'capfra': ('slim',    100, 'heel'),
    'cicgiu': ('short',    56, 'block'),
    'linsim': ('straight', 98, 'block'),
    'becale': ('jogger',   72, 'block'),
    'benmir': ('baggy',    97, 'block'),
    'fraiva': ('trouser',  92, 'block'),
}
