"""Ikony aplikace (pixel-art 32×32, zvětšené bez rozmazání).

Spuštění: python3 scripts/ikony.py  → public/icons/*.png
Obsah drží uprostřed (bezpečná zóna maskovatelné ikony = kruh 80 %).
"""
import random
from pathlib import Path
from PIL import Image

N = 32
OUT = Path(__file__).resolve().parent.parent / 'public' / 'icons'

def hexc(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)

def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(4))

YELLOW, STROKE, SHADOW = hexc('ffd23f'), hexc('2a1d12'), hexc('0a0a10')
WHITE = hexc("f4efe2")
SKY_TOP, SKY_LOW = hexc('141a33'), hexc('3b2a3a')
HILL_FAR, HILL_NEAR, RIDGE = hexc('22304a'), hexc('16261c'), hexc('2c4a30')

# Velké M (14×11) a malé GT (3×5 na písmeno).
M = [
    'XX..........XX',
    'XXX........XXX',
    'XXXX......XXXX',
    'XX.XX....XX.XX',
    'XX..XX..XX..XX',
    'XX...XXXX...XX',
    'XX....XX....XX',
    'XX..........XX',
    'XX..........XX',
    'XX..........XX',
    'XX..........XX',
]
G = ['XXX', 'X..', 'X.X', 'X.X', 'XXX']
T = ['XXX', '.X.', '.X.', '.X.', '.X.']

def draw():
    img = Image.new('RGBA', (N, N))
    px = img.load()
    rnd = random.Random(7)
    for y in range(N):
        c = mix(SKY_TOP, SKY_LOW, y / (N - 1))
        for x in range(N):
            px[x, y] = c
    for _ in range(14):  # hvězdy
        x, y = rnd.randrange(N), rnd.randrange(14)
        px[x, y] = mix(px[x, y], WHITE, 0.7 if rnd.random() < 0.3 else 0.35)
    # Beskydy: vzdálený hřeben a Lysá hora vpředu.
    for x in range(N):
        far = 21 + round(2.5 * abs(((x * 0.21) % 2) - 1))
        near = 24 + round(abs(x - 11) * 0.45) - (1 if x % 5 == 0 else 0)
        for y in range(far, N):
            px[x, y] = HILL_FAR
        for y in range(min(near, N), N):
            px[x, y] = RIDGE if y == near else HILL_NEAR

    def blit(shape, ox, oy, color):
        cells = {(ox + c, oy + r) for r, row in enumerate(shape) for c, ch in enumerate(row) if ch == 'X'}
        for x, y in cells:  # stín
            if 0 <= x + 1 < N and 0 <= y + 1 < N:
                px[x + 1, y + 1] = SHADOW
        for x, y in cells:  # obrys
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                p = (x + dx, y + dy)
                if p not in cells and 0 <= p[0] < N and 0 <= p[1] < N:
                    px[p] = STROKE
        for x, y in cells:
            px[x, y] = color
        return cells

    blit(G, 12, 5, WHITE)
    blit(T, 17, 5, WHITE)
    m = blit(M, 9, 12, YELLOW)
    for x, y in m:  # světlo shora
        if (x, y - 1) not in m:
            px[x, y] = mix(YELLOW, WHITE, 0.45)
    return img

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    art = draw()
    for size, name in ((192, 'icon-192.png'), (512, 'icon-512.png'), (180, 'apple-touch-icon.png'), (32, 'favicon-32.png')):
        art.resize((size, size), Image.NEAREST).convert('RGB').save(OUT / name, optimize=True)
    print('hotovo:', ', '.join(sorted(p.name for p in OUT.iterdir())))

if __name__ == '__main__':
    main()
