// Utilitas bukti dukung dual-mode: setiap field berkas dapat diisi
// dengan UNGGAH BERKAS atau TAUTAN/URL (mis. Google Drive).
//
// Model data kompatibel mundur: nilai tetap disimpan sebagai string
// pada data[namaField] — nama berkas untuk mode unggah, URL untuk mode
// tautan — ditambah penanda data[namaField + '_mode'] = 'file' | 'link'.
// Record lama (termasuk hasil impor Google Form yang menyimpan URL
// Drive pada field berkas) tidak memiliki penanda mode; deteksinya
// jatuh ke pola URL pada nilai, jadi tetap terbaca sebagai tautan.

// Batas ukuran berkas unggahan: 10 MB.
export const UKURAN_MAKS_BERKAS = 10 * 1024 * 1024

// True bila nilai field adalah tautan bukti: penanda mode 'link',
// atau (untuk data lama tanpa penanda) nilai diawali http:// / https://.
export function adalahTautanBukti(nilai, mode) {
  if (mode === 'link') return true
  if (mode === 'file') return false
  return /^https?:\/\//i.test(String(nilai || '').trim())
}

// Validasi tautan: harus dapat diuraikan sebagai URL http/https utuh.
export function tautanValid(nilai) {
  try {
    const u = new URL(String(nilai || '').trim())
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

// Konversi tautan Google Drive/Docs ke URL pratinjau yang dapat
// disematkan dalam <iframe>. Mengembalikan null bila tautan tidak
// mendukung penyematan (penyedia lain / X-Frame-Options).
export function urlPratinjauDrive(url) {
  const s = String(url || '').trim()
  const m = s.match(/drive\.google\.com\/file\/d\/([\w-]+)/)
    || s.match(/drive\.google\.com\/open\?id=([\w-]+)/)
    || s.match(/drive\.google\.com\/uc\?[^#]*\bid=([\w-]+)/)
  if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview'
  if (/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/[\w-]+/.test(s)) {
    return s.replace(/\/(edit|view)[^#]*$/, '/preview')
  }
  return null
}

// Kebijakan mode per field dari skema.js: atribut opsional modeBukti
// 'keduanya' (bawaan) | 'file' | 'link'.
export function kebijakanModeBukti(field) {
  const k = field?.modeBukti
  return k === 'file' || k === 'link' ? k : 'keduanya'
}

// Format ukuran berkas untuk tampilan (id-ID).
export function formatUkuran(b) {
  if (b === null || b === undefined || Number.isNaN(Number(b))) return ''
  const n = Number(b)
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return (n / 1024).toFixed(1).replace('.', ',') + ' KB'
  return (n / (1024 * 1024)).toFixed(2).replace('.', ',') + ' MB'
}

// Validasi berkas saat dipilih: ukuran maks 10 MB dan format yang
// diizinkan (PDF, gambar, .doc/.docx). Mengembalikan pesan galat,
// atau '' bila berkas diterima.
export function galatBerkas(file) {
  if (!file) return 'Berkas tidak terbaca.'
  if (file.size > UKURAN_MAKS_BERKAS) {
    return 'Ukuran berkas "' + file.name + '" adalah ' + formatUkuran(file.size) + ' — melebihi batas maks. 10 MB.'
  }
  const nama = String(file.name || '').toLowerCase()
  const ok = /\.(pdf|doc|docx|png|jpe?g|gif|webp|bmp)$/.test(nama)
    || file.type === 'application/pdf'
    || String(file.type || '').startsWith('image/')
  return ok ? '' : 'Format berkas "' + file.name + '" tidak didukung — gunakan PDF, gambar, atau dokumen Word (.doc/.docx).'
}
