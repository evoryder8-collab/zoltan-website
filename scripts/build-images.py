"""Copy the approved Zoltan photos into public/img as web-sized WebP.

Sources live outside the repo (in ~/Downloads); everything the site needs is
written into public/img so the repo stands on its own. Re-run with
`npm run images` after changing a photo.
"""
import json
import os
import re
import sys

from PIL import Image, ImageOps

HOME = os.path.expanduser('~/Downloads')
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'img')
PROOFS = os.path.join(HOME, 'LR Editing via Agent/analysis/ausmc-zoltan-grade-matthew-2026-10-13/z-final-proof')

# Transparent cut-outs for the hero (trimmed to the figure)
CUTOUTS = {
    'cutout-kneel': 'Zoltan IMA/ara/transparent portrait zoltan.png',
    'cutout-stand': 'Zoltan IMA/ara/zoltan standing transparent.png',
}

# The gallery is Zoltan's own selection: one folder per tab, IMG_9828.JPG.jpeg
# becoming g-9828. Order and framing are set by hand in src/data/gallery.js.
GALLERY = os.path.join(HOME, 'Zoltan Website Gallery')
TABS = {'Treatment': 'treatment', 'Awards': 'awards', 'Portraits': 'portrait'}

# Card pictures on the link page. Proof sources are matched by their numeric id.
LINK_ART = {
    'at-the-table': 'clients copenhagen/Zoltan.webp',
    'overall-lifted': 'proof:91612',
    'trophy': 'proof:91691',
    'medal-flag': 'proof:91467',
    'freestyle-award': 'proof:91517',
    'arch-stretch': 'proof:21063',
    'cupping': 'proof:90400',
}


# Recognition photos the user sent in chat (originals outside the repo; the
# generated WebP files are committed). Skipped if the originals are gone.
UPLOADS = os.path.expanduser('~/.claude/uploads/dc3e7986-ee33-4639-bc83-edfc88d396a8')
FEATURES = {
    'award-lifted': ('6d1f7768-image.jpg', (640, 1066)),
    'award-judges': ('c7678451-image.jpg', (640, 1066)),
    'award-bmc': ('58e6ae73-image.jpg', (900, 1600)),
    # kept with Zoltan's other originals: an absolute path is taken as it is
    'announce-hungary': (os.path.join(HOME, 'Zoltan extra content/hungarian-championship-announcement.jpg'), (900, 1600)),
    'len-liang': (os.path.join(HOME, 'Zoltan extra content/len-liang-masterclass.jpeg'), (900, 1600)),
}


def resolve(src):
    if not src.startswith('proof:'):
        return os.path.join(HOME, src)
    pid = src.split(':', 1)[1]
    for f in sorted(os.listdir(PROOFS)):
        if f.startswith(pid + '-') and f.endswith('.jpg'):
            return os.path.join(PROOFS, f)
    sys.exit(f'missing proof {pid}')


def at_height(im, h):
    """Every card in the strip is the same height, so photos are sized by it."""
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    manifest = {'cutouts': {}, 'gallery': []}

    for slug, src in CUTOUTS.items():
        im = Image.open(resolve(src)).convert('RGBA')
        im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox())
        for h in (1600, 900):
            out = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
            out.save(os.path.join(OUT, f'{slug}-{h}.webp'), 'WEBP', quality=86, method=6)
        manifest['cutouts'][slug] = {'w': im.width, 'h': im.height}

    for slug, src in LINK_ART.items():
        im = ImageOps.exif_transpose(Image.open(resolve(src))).convert('RGB')
        at_height(im, 800).save(os.path.join(OUT, f'g-{slug}-800.webp'), 'WEBP', quality=82, method=6)

    for tab, cat in TABS.items():
        for f in sorted(os.listdir(os.path.join(GALLERY, tab))):
            num = re.match(r'IMG_(\d+)\.', f)
            if not num:
                continue
            im = ImageOps.exif_transpose(Image.open(os.path.join(GALLERY, tab, f))).convert('RGB')
            for h in (800, 1200, 1600):
                big = at_height(im, h)
                big.save(os.path.join(OUT, f'g-{num[1]}-{h}.webp'), 'WEBP', quality=82, method=6)
            manifest['gallery'].append({'id': num[1], 'cat': cat, 'w': big.width, 'h': big.height})

    for slug, (src, widths) in FEATURES.items():
        path = os.path.join(UPLOADS, src)
        if not os.path.exists(path):
            print(f'skip {slug}: original not found', file=sys.stderr)
            continue
        im = ImageOps.exif_transpose(Image.open(path)).convert('RGB')
        for w in widths:
            out = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            out.save(os.path.join(OUT, f'{slug}-{w}.webp'), 'WEBP', quality=84, method=6)
        manifest.setdefault('features', {})[slug] = {'w': im.width, 'h': im.height}

    print(json.dumps(manifest, indent=1))


if __name__ == '__main__':
    main()
