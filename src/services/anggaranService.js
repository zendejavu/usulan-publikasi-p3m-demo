// Layanan Anggaran & Besaran Bantuan Publikasi — dikelola khusus
// oleh hak akses admin (Tim Publikasi Ilmiah). Dua data:
//   1. ANGGARAN: total dana yang tersedia per kategori bantuan,
//      diatur lewat menu Anggaran Publikasi.
//   2. BESARAN: nilai bantuan per jenis publikasi (plafon), diatur
//      lewat menu Besaran Nilai Bantuan; menjadi acuan estimasi
//      nominal (Semua Usulan, Persetujuan) dan teks plafon pada
//      Modal Kategori yang dilihat pengusul.
// Nilai awal BESARAN = plafon terverifikasi SK Bantuan Publikasi
// No. 046/PL7/PI/2026. Data tersimpan di localStorage peramban;
// perubahan tidak mengubah SK yang sudah terbit.

const KUNCI_ANGGARAN = 'p3m-anggaran-publikasi'
const KUNCI_BESARAN = 'p3m-besaran-bantuan'

export const ANGGARAN_AWAL = { jurnal: 0, buku: 0, seminar: 0, ojs: 0 }

export const BESARAN_AWAL = {
  jurnal: {
    Q1: 45000000, Q2: 40000000, Q3: 20000000,
    'Sinta 2': 8000000, 'Sinta 3': 3500000, 'Sinta 4': 2000000, 'Sinta 5': 1500000,
  },
  buku: { 'Buku Ajar': 4000000, 'Buku Monograf': 3000000, 'Buku Referensi': 3000000 },
  ojs: { min: 3500000, maks: 6500000 },
  // Seminar: reimbursement sesuai biaya pendaftaran (bukti bayar
  // resmi), tidak memakai besaran tetap sehingga tidak diatur di sini.
}

function salinDalam(o) { return JSON.parse(JSON.stringify(o)) }

function gabungDalam(awal, data) {
  const hasil = { ...awal }
  for (const k of Object.keys(awal)) {
    if (data && typeof data[k] === 'object' && data[k] !== null && typeof awal[k] === 'object') {
      hasil[k] = gabungDalam(awal[k], data[k])
    } else if (data && data[k] !== undefined) {
      hasil[k] = data[k]
    }
  }
  return hasil
}

function baca(kunci, awal) {
  try {
    const mentah = localStorage.getItem(kunci)
    if (!mentah) return salinDalam(awal)
    return gabungDalam(salinDalam(awal), JSON.parse(mentah) || {})
  } catch { return salinDalam(awal) }
}

function tulis(kunci, nilai) {
  try { localStorage.setItem(kunci, JSON.stringify(nilai)) } catch { /* abaikan */ }
}

export function ambilAnggaran() { return baca(KUNCI_ANGGARAN, ANGGARAN_AWAL) }
export function simpanAnggaran(anggaran) { tulis(KUNCI_ANGGARAN, anggaran) }
export function ambilBesaran() { return baca(KUNCI_BESARAN, BESARAN_AWAL) }
export function simpanBesaran(besaran) { tulis(KUNCI_BESARAN, besaran) }
export function resetBesaran() {
  try { localStorage.removeItem(KUNCI_BESARAN) } catch { /* abaikan */ }
  return salinDalam(BESARAN_AWAL)
}

function rp(n) { return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID') }

// Teks plafon per kategori dari BESARAN aktif (untuk Modal Kategori).
// Mengembalikan null untuk seminar — kategori itu memakai teks
// bawaan skema (reimbursement sesuai bukti bayar).
export function teksPlafon(kategoriId) {
  const b = ambilBesaran()
  if (kategoriId === 'jurnal') {
    const j = b.jurnal
    return 'Scopus Q1 ' + rp(j.Q1) + ' - Q2 ' + rp(j.Q2) + ' - Q3 ' + rp(j.Q3)
      + ' - Sinta 2 ' + rp(j['Sinta 2']) + ' - Sinta 3 ' + rp(j['Sinta 3'])
      + ' - Sinta 4 ' + rp(j['Sinta 4']) + ' - Sinta 5 ' + rp(j['Sinta 5'])
  }
  if (kategoriId === 'buku') {
    const k = b.buku
    return 'Buku Ajar ' + rp(k['Buku Ajar']) + ' - Monograf ' + rp(k['Buku Monograf'])
      + ' - Referensi ' + rp(k['Buku Referensi'])
  }
  if (kategoriId === 'ojs') {
    return rp(b.ojs.min) + '-' + rp(b.ojs.maks) + ' per terbitan (penentu nominal ditetapkan P3M)'
  }
  return null
}
