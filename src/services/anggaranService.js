import { catatOperasi } from './outbox.js'
import { cerminkanPengaturan } from '../db/dbTerbit.js'
// Layanan Anggaran & Besaran Bantuan Publikasi — dikelola khusus
// oleh hak akses admin (Tim Publikasi Ilmiah). Dua data:
//   1. ANGGARAN: total dana yang tersedia per kategori bantuan,
//      diatur lewat menu Anggaran Publikasi.
//   2. BESARAN: nilai bantuan per jenis publikasi (plafon), diatur
//      lewat menu Besaran Nilai Bantuan; menjadi acuan estimasi
//      nominal (Semua Usulan, Persetujuan) dan teks plafon pada
//      Modal Kategori yang dilihat pengusul.
// Nilai awal BESARAN = plafon terverifikasi SK Bantuan Publikasi
// No. 046/PL7/PI/2026, ditambah ketetapan Arsan 2 Des 2026 untuk
// Scopus Q4 (Rp15.000.000), Sinta 1 (Rp10.000.000), dan Sinta 6
// (Rp1.500.000) yang sebelumnya belum terverifikasi pada SK 046.
// Nilai awal ANGGARAN = ketentuan jenis
// bantuan dan total anggaran yang ditetapkan Arsan pada
// 2 Des 2026 (total keseluruhan Rp1.651.500.000). Data tersimpan
// di localStorage peramban; perubahan tidak mengubah SK yang
// sudah terbit.

const KUNCI_ANGGARAN = 'p3m-anggaran-publikasi'
const KUNCI_BESARAN = 'p3m-besaran-bantuan'

// Delapan jenis bantuan pada menu Anggaran Publikasi. Setiap jenis
// terhubung ke satu kategori usulan (kategoriId) agar kolom
// Terpakai dapat dihitung otomatis dari SK yang terbit; rincian
// pemetaan per usulan ada pada jenisBantuanDariUsulan di bawah.
export const JENIS_BANTUAN = [
  { id: 'jurnal-nasional', label: 'Hibah Publikasi Nasional Terakreditasi', kategoriId: 'jurnal' },
  { id: 'jurnal-internasional', label: 'Hibah Publikasi Internasional Terindeks', kategoriId: 'jurnal' },
  { id: 'seminar-nasional', label: 'Seminar Nasional', kategoriId: 'seminar' },
  { id: 'seminar-internasional', label: 'Seminar Internasional', kategoriId: 'seminar' },
  { id: 'jurnal-polnes', label: 'Bantuan Penerbitan Jurnal Polnes', kategoriId: 'ojs' },
  { id: 'jurnal-polnes-terakreditasi', label: 'Bantuan Penerbitan Jurnal Polnes Terakreditasi', kategoriId: 'ojs' },
  { id: 'buku-isbn', label: 'Bantuan Penerbitan Buku ber-ISBN', kategoriId: 'buku' },
  { id: 'jurnal-pengabdian', label: 'Bantuan Penerbitan Jurnal Pengabdian Masyarakat', kategoriId: 'ojs' },
]

export const ANGGARAN_AWAL = {
  'jurnal-nasional': 90000000,
  'jurnal-internasional': 625000000,
  'seminar-nasional': 27000000,
  'seminar-internasional': 575000000,
  'jurnal-polnes': 63000000,
  'jurnal-polnes-terakreditasi': 52000000,
  'buku-isbn': 200000000,
  'jurnal-pengabdian': 19500000,
}

// Memetakan satu usulan ber-SK ke jenis bantuan untuk perhitungan
// Terpakai pada halaman Anggaran Publikasi:
// - Jurnal: peringkat jurnal menentukan nasional (Sinta) atau
//   internasional (Scopus/DOAJ/WoS/terindeks lainnya).
// - Seminar: tingkat seminar pada data usulan.
// - Buku: seluruhnya Bantuan Penerbitan Buku ber-ISBN.
// - Pengelola OJS: nama jurnal yang memuat unsur pengabdian
//   masyarakat masuk Jurnal Pengabdian Masyarakat; jurnal
//   terakreditasi (selain belum terakreditasi) masuk Jurnal Polnes
//   Terakreditasi; sisanya masuk Jurnal Polnes.
// Mengembalikan null bila data usulan tidak cukup untuk
// diklasifikasikan (halaman menampilkan catatan khusus untuk itu).
export function jenisBantuanDariUsulan(u) {
  const d = (u && u.data) || {}
  if (!u) return null
  if (u.kategoriId === 'jurnal') {
    const p = String(d.peringkatJurnal || '')
    // "Internasional" memuat kata "nasional" — periksa internasional dulu.
    if (/internasional|scopus|doaj|web of science|terindeks/i.test(p)) return 'jurnal-internasional'
    if (/nasional|sinta/i.test(p)) return 'jurnal-nasional'
    return null
  }
  if (u.kategoriId === 'seminar') {
    return /internasional/i.test(String(d.tingkatSeminar || ''))
      ? 'seminar-internasional' : 'seminar-nasional'
  }
  if (u.kategoriId === 'buku') return 'buku-isbn'
  if (u.kategoriId === 'ojs') {
    const nama = String(d.namaJurnalOjs || u.judul || '')
    if (/pengabdian|abdimas|pemberdayaan/i.test(nama)) return 'jurnal-pengabdian'
    const akr = String(d.akreditasiOjs || '')
    if (akr && !/belum terakreditasi/i.test(akr)) return 'jurnal-polnes-terakreditasi'
    return 'jurnal-polnes'
  }
  return null
}

export const BESARAN_AWAL = {
  jurnal: {
    Q1: 45000000, Q2: 40000000, Q3: 20000000, Q4: 15000000,
    'Sinta 1': 10000000, 'Sinta 2': 8000000, 'Sinta 3': 3500000,
    'Sinta 4': 2000000, 'Sinta 5': 1500000, 'Sinta 6': 1500000,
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
export function simpanAnggaran(anggaran) {
  tulis(KUNCI_ANGGARAN, anggaran)
  cerminkanPengaturan('anggaran', anggaran)
  void catatOperasi('pengaturan', 'update', { kunci: 'anggaran', nilai: anggaran }, { entitasId: 'anggaran' })
}
export function ambilBesaran() { return baca(KUNCI_BESARAN, BESARAN_AWAL) }
export function simpanBesaran(besaran) {
  tulis(KUNCI_BESARAN, besaran)
  cerminkanPengaturan('besaran', besaran)
  void catatOperasi('pengaturan', 'update', { kunci: 'besaran', nilai: besaran }, { entitasId: 'besaran' })
}
export function resetBesaran() {
  try { localStorage.removeItem(KUNCI_BESARAN) } catch { /* abaikan */ }
  const awal = salinDalam(BESARAN_AWAL)
  cerminkanPengaturan('besaran', awal)
  void catatOperasi('pengaturan', 'update', { kunci: 'besaran', nilai: awal }, { entitasId: 'besaran' })
  return awal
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
      + ' - Q4 ' + rp(j.Q4)
      + ' - Sinta 1 ' + rp(j['Sinta 1']) + ' - Sinta 2 ' + rp(j['Sinta 2'])
      + ' - Sinta 3 ' + rp(j['Sinta 3']) + ' - Sinta 4 ' + rp(j['Sinta 4'])
      + ' - Sinta 5 ' + rp(j['Sinta 5']) + ' - Sinta 6 ' + rp(j['Sinta 6'])
  }
  if (kategoriId === 'buku') {
    const k = b.buku
    return 'Buku Ajar ' + rp(k['Buku Ajar']) + ' - Monograf ' + rp(k['Buku Monograf'])
      + ' - Referensi ' + rp(k['Buku Referensi'])
  }
  if (kategoriId === 'ojs') {
    // Kunci min/maks tetap dipakai di data; tampilannya memakai nama
    // jenis bantuannya (ketetapan Arsan 2 Des 2026).
    return 'Bantuan Penerbitan Jurnal Polnes ' + rp(b.ojs.min)
      + ' - Bantuan Penerbitan Jurnal Polnes Terakreditasi ' + rp(b.ojs.maks)
      + ' per terbitan (penentu nominal ditetapkan P3M)'
  }
  return null
}
