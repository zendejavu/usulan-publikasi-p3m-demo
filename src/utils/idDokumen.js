// Pembuat ID Dokumen Surat Pernyataan - modul ringan tanpa dependensi
// berat agar tidak membebani bundle utama SPA.
const HURUF_ACAK = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/** Contoh hasil: SPB-P3M-2026-JURNAL-K7QX2M */
export function buatIdDokumen(kategoriId) {
  const kode = { jurnal: 'JURNAL', ojs: 'OJS', buku: 'BUKU', seminar: 'SEMINAR' }[kategoriId] || 'UMUM'
  let acak = ''
  for (let i = 0; i < 6; i++) acak += HURUF_ACAK[Math.floor(Math.random() * HURUF_ACAK.length)]
  return 'SPB-P3M-2026-' + kode + '-' + acak
}
