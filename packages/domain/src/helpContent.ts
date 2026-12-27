import { CANCELLATION_LEAD_HOURS } from './cancellationPolicy'
import { DEADLINE_HOURS } from './paymentPolicy'
import type { SupportLink } from './support'

export const helpTopics = [
  { id: 'pickup', title: 'Pesanan & jemput–antar', description: 'Cara pesan, jangkauan, jadwal & pembatalan' },
  { id: 'payment', title: 'Harga & pembayaran', description: 'Estimasi, tagihan & cara bayar' },
  { id: 'claim', title: 'Klaim & pengembalian dana', description: 'Kendala cucian & perkembangan klaim' },
  { id: 'account', title: 'Akun & akses', description: 'Masuk & pemulihan akun' },
] as const
export type HelpTopic = typeof helpTopics[number]['id']
export type HelpAnswer = { id: string; topic: HelpTopic; question: string; answer: string; keywords: string; action: { label: string; target: SupportLink } }
export const helpAnswers: HelpAnswer[] = [
  { id:'courier-late',topic:'pickup',question:'Kurir belum datang',answer:'Di Pusat bantuan, pilih Laporkan masalah pesanan. Buka pesanan aktif, pilih Laporkan masalah, lalu Kurir belum datang. Sertakan jadwal jemput dan kondisi terbaru agar tim kami bisa memeriksanya.',keywords:'kurir driver tidak datang terlambat jemput menunggu lama',action:{label:'Pilih pesanan untuk laporan',target:'orders'} },
  { id:'pickup-mismatch',topic:'pickup',question:'Status dijemput, tetapi cucian masih di saya',answer:'Pilih Laporkan masalah pesanan di Pusat bantuan. Gunakan topik Status diambil, tetapi cucian masih di saya. Jelaskan lokasi cucian dan apakah kamu bertemu kurir. Tim kami akan meninjau laporanmu; status pesanan tidak otomatis berubah.',keywords:'barang masih pelanggan status diambil pickup salah kurir belum',action:{label:'Pilih pesanan untuk laporan',target:'orders'} },
  { id: 'booking', topic: 'pickup', question: 'Bagaimana cara pesan jemput?', answer: 'Pilih Pesan jemput di Beranda. Pilih alamat, layanan, jadwal, dan cara menyerahkan cucian. Kamu bisa memilih beberapa layanan dalam satu pesanan. Siapkan cucian dalam kantong tertutup sesuai jadwal.', keywords: 'pesan booking kurir kantong', action: { label: 'Pesan jemput', target: 'book' } },
  { id: 'coverage', topic: 'pickup', question: 'Apakah alamat saya terjangkau?', answer: 'Jangkauan jemput–antar mengikuti titik jemput pada alamatmu. Pilih alamat di halaman Cabang LaundryMoe untuk mengeceknya. Cabang yang menangani pesanan ditentukan dari alamat saat memesan.', keywords: 'area radius lokasi pin jauh sidoarjo surabaya', action: { label: 'Cek jangkauan cabang', target: 'branches' } },
  { id: 'schedule', topic: 'pickup', question: 'Bisa ubah jadwal atau batalkan pesanan?', answer: `Buka pesananmu untuk melihat pilihan yang tersedia. Jadwal bisa diubah sebelum masuk jadwal pelaksanaan kurir. Pembatalan mandiri tersedia paling lambat ${CANCELLATION_LEAD_HOURS} jam sebelum awal jadwal jemput, selama penjemputan belum berjalan atau masuk jadwal pelaksanaan kurir.`, keywords: 'batal pembatalan cancel reschedule jadwal ulang', action: { label: 'Lihat pesanan', target: 'orders' } },
  { id: 'price', topic: 'payment', question: 'Kenapa harga final berbeda dari estimasi?', answer: 'Estimasi memakai berat atau jumlah yang kamu masukkan. Harga final mengikuti pemeriksaan di cabang. Setelah tagihan terbit, cucian mulai dirawat tanpa menunggu persetujuan atau pembayaran. Cek rinciannya di pesananmu.', keywords: 'berat timbang tagihan invoice biaya kilo harga berubah', action: { label: 'Lihat tagihan pesanan', target: 'orders' } },
  { id: 'pay', topic: 'payment', question: 'Kapan dan bagaimana saya membayar?', answer: 'Setelah tagihan terbit, buka pesanan dan pilih Bayar tagihan. Kamu bisa membayar selama cucian dirawat. Lunasi sebelum diantar atau diambil di cabang. Setelah seluruh cucian siap dan tagihan lunas, cabang mengatur jadwal pengantaran. Pantau jadwal di pesanan dan Notifikasi. Pembayaran demo memakai simulasi lokal, tanpa transaksi uang nyata.', keywords: 'bayar pembayaran qris virtual account doku lunas invoice jadwal antar pengantaran cabang', action: { label: 'Lihat tagihan pesanan', target: 'orders' } },
  { id: 'deadline', topic: 'payment', question: 'Cucian sudah siap, tetapi belum lunas?', answer: `Lunasi dalam ${DEADLINE_HOURS} jam sejak seluruh cucian siap agar tetap bisa diantar. Jika belum lunas saat batas itu lewat, layanan antar tidak lagi tersedia untuk pesanan ini. Lunasi tagihan, lalu ambil cucian di cabang.`, keywords: '24 jam batas waktu deadline kirim ambil siap', action: { label: 'Lihat status pesanan', target: 'orders' } },
  { id: 'claim', topic: 'claim', question: 'Cucian saya hilang atau rusak', answer: 'Di Pusat bantuan, pilih Laporkan masalah pesanan. Buka pesanan yang sudah diserahkan, lalu pilih Ajukan klaim. Pilih masalah dan layanan terkait. Ceritakan yang terjadi dan tambahkan foto jika ada. Batas klaim demo 48 jam sejak serah terima; setelah itu, pilih Ajukan peninjauan lanjutan.', keywords: 'klaim komplain keluhan kurang bersih barang hilang rusak 48 jam', action: { label: 'Pilih pesanan untuk klaim', target: 'orders' } },
  { id: 'refund', topic: 'claim', question: 'Bagaimana melihat pengembalian dana?', answer: 'Buka Permintaan bantuan di Pusat bantuan untuk melihat keputusan dan membalas jika tim kami meminta informasi tambahan. Dana dikembalikan ke metode pembayaran awal setelah disetujui petugas berwenang. Status selesai muncul setelah bukti pengembalian dana tercatat.', keywords: 'refund pengembalian dana status kompensasi berapa lama', action: { label: 'Lihat permintaan bantuan', target: 'claims' } },
  { id: 'login', topic: 'account', question: 'Bagaimana cara masuk ke akun?', answer: 'Pilih Masuk pada tab Akun dan gunakan nomor telepon akunmu. Pilih kode telepon atau kata sandi jika akunmu memilikinya. Pada prototype, kode telepon disimulasikan dan tidak dikirim lewat SMS nyata.', keywords: 'login masuk daftar otp kode telepon nomor sms', action: { label: 'Buka informasi akun', target: 'profile' } },
  { id: 'recovery', topic: 'account', question: 'Lupa kata sandi atau belum verifikasi email?', answer: 'Pemulihan kata sandi memerlukan email pemulihan yang sudah diverifikasi. Tambahkan dan verifikasi email melalui Informasi akun. Jika belum punya email terverifikasi, pemulihan otomatis belum tersedia; bantuan pemeriksaan identitas perlu melalui petugas cabang.', keywords: 'lupa password kata sandi email pemulihan verifikasi', action: { label: 'Kelola email & keamanan', target: 'profile' } },
]

/** Query words may occur in different parts of an answer; ignore case and accents. */
export function searchHelp(query: string): HelpAnswer[] {
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('id-ID')
  const words = normalize(query).trim().split(/\s+/).filter(Boolean)
  if (!words.length) return helpAnswers
  return helpAnswers.filter(item => {
    const text = normalize(`${item.question} ${item.answer} ${item.keywords} ${helpTopics.find(topic => topic.id === item.topic)?.title}`)
    return words.every(word => text.includes(word))
  })
}
