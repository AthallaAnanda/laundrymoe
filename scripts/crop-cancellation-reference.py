from pathlib import Path
from PIL import Image
folder = Path(__file__).resolve().parent.parent / 'docs/design-references/talabat-cancellation'
image = Image.open(folder / '04-cancelled.webp')
box = (75, 290, 165, 380)
scaled = tuple(round(value * image.size[index % 2] / (881 if index % 2 == 0 else 2000)) for index, value in enumerate(box))
image.crop(scaled).save(folder / 'merchant.webp')
