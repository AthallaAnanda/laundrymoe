import washIron from './assets/services/wash-iron.webp'
import washFold from './assets/services/wash-fold.webp'
import ironing from './assets/services/ironing.webp'
import bedCover from './assets/services/bed-cover.webp'
import denimJacket from './assets/services/denim-jacket.webp'
import sneakerCleaning from './assets/services/sneaker-cleaning.webp'

export const serviceDetailArtwork: Record<string, { src: string; alt: string }> = {
  cks: { src: washIron, alt: 'Petugas LaundryMoe menunjukkan kemeja bersih di dekat mesin cuci dan setrika.' },
  ckl: { src: washFold, alt: 'Petugas LaundryMoe melipat kemeja bersih di meja dengan tumpukan pakaian rapi.' },
  str: { src: ironing, alt: 'Petugas LaundryMoe menyetrika kemeja putih hingga rapi.' },
  bed: { src: bedCover, alt: 'Petugas LaundryMoe merapikan bed cover bersih di meja laundry.' },
  jeans: { src: denimJacket, alt: 'Petugas LaundryMoe memeriksa jaket merah dengan denim terlipat di meja.' },
  shoe: { src: sneakerCleaning, alt: 'Petugas LaundryMoe membersihkan sepatu menggunakan sikat khusus.' },
}
