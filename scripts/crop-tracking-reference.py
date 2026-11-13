from pathlib import Path
from PIL import Image

folder = Path(__file__).resolve().parent.parent / 'docs/design-references/talabat-tracking'
source = Image.open(folder / '01-preparing.webp')
# Native screenshot regions, measured against the downloaded 881×2000 image.
regions = {
    'merchant.webp': (76, 380, 163, 467),
    'rider.webp': (45, 873, 165, 980),
    'rewards.webp': (572, 1060, 836, 1309),
    'header-pattern.webp': (309, 88, 881, 333),
    'discovery.webp': (0, 1592, 881, 1910),
}
for name, box in regions.items():
    scaled = tuple(round(value * source.size[index % 2] / (881 if index % 2 == 0 else 2000)) for index, value in enumerate(box))
    source.crop(scaled).save(folder / name)
    print(f'Extracted {name}')
