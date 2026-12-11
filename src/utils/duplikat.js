// Deteksi kemungkinan usulan duplikat untuk peringatan saat verifikasi.
// Membandingkan judul (kemiripan kata), DOI, dan ISBN antar-record agar
// Tim Publikasi Ilmiah tidak menerbitkan bantuan ganda untuk karya yang
// sama. Ini alat bantu peringatan, bukan penentu otomatis: keputusan
// tetap pada verifikator setelah memeriksa kedua usulan.

const KATA_UMUM = new Set([
  'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'dalam', 'yang',
  'the', 'of', 'and', 'in', 'a', 'an', 'for', 'with', 'on', 'to',
])

export function normalisasiTeks(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenJudul(s) {
  return new Set(normalisasiTeks(s).split(' ').filter((k) => k && !KATA_UMUM.has(k)))
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0
  let sama = 0
  for (const k of a) if (b.has(k)) sama++
  return sama / (a.size + b.size - sama)
}

function normalisasiId(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
}

// DOI dapat tersimpan sebagai DOI polos atau URL doi.org — samakan.
function doiRecord(rec) {
  const mentah = String(rec?.data?.doi || '').trim()
  if (!mentah) return ''
  return normalisasiId(mentah.replace(/^https?:\/\/(dx\.)?doi\.org\//i, ''))
}

function isbnRecord(rec) {
  const d = rec?.data || {}
  for (const kunci of ['isbn', 'isbnBuku', 'isbnProsiding']) {
    const v = normalisasiId(d[kunci])
    if (v.length >= 10) return v
  }
  return ''
}

function pengusulSama(a, b) {
  const ea = String(a?.email || '').trim().toLowerCase()
  const eb = String(b?.email || '').trim().toLowerCase()
  if (ea && eb && ea === eb) return true
  const na = normalisasiTeks(a?.nama)
  const nb = normalisasiTeks(b?.nama)
  return !!na && na === nb
}

const URUT_TINGKAT = { sama: 0, 'sangat-mirip': 1, mirip: 2 }
const URUT_STATUS = { diterima: 0, terkirim: 1, diperbaiki: 2, ditolak: 3, draft: 4 }

export const LABEL_TINGKAT_DUPLIKAT = {
  sama: 'Sama persis',
  'sangat-mirip': 'Sangat mirip',
  mirip: 'Mirip (pengusul sama)',
}

// Daftar kandidat duplikat untuk satu record, terkuat lebih dulu.
// Setiap item: { rec, tingkat, alasan }.
export function cariKemungkinanDuplikat(rec, semua) {
  if (!rec || !Array.isArray(semua)) return []
  const judulNorm = normalisasiTeks(rec.judul)
  const token = tokenJudul(rec.judul)
  const doi = doiRecord(rec)
  const isbn = isbnRecord(rec)
  const hasil = []
  for (const lain of semua) {
    if (!lain || lain.id === rec.id || lain.status === 'draft') continue
    let tingkat = null
    let alasan = ''
    if (doi && doi === doiRecord(lain)) {
      tingkat = 'sama'; alasan = 'DOI sama'
    } else if (isbn && isbn === isbnRecord(lain)) {
      tingkat = 'sama'; alasan = 'ISBN sama'
    } else if (judulNorm && judulNorm === normalisasiTeks(lain.judul)) {
      tingkat = 'sama'; alasan = 'Judul sama persis'
    } else {
      const skor = jaccard(token, tokenJudul(lain.judul))
      if (skor >= 0.8) {
        tingkat = 'sangat-mirip'; alasan = 'Judul sangat mirip'
      } else if (skor >= 0.55 && pengusulSama(rec, lain)) {
        tingkat = 'mirip'; alasan = 'Judul mirip, pengusul sama'
      }
    }
    if (tingkat) hasil.push({ rec: lain, tingkat, alasan })
  }
  hasil.sort((x, y) =>
    URUT_TINGKAT[x.tingkat] - URUT_TINGKAT[y.tingkat] ||
    (URUT_STATUS[x.rec.status] ?? 9) - (URUT_STATUS[y.rec.status] ?? 9) ||
    String(x.rec.nomor).localeCompare(String(y.rec.nomor)))
  return hasil.slice(0, 5)
}

// Himpunan id record yang memiliki kandidat duplikat kuat (sama /
// sangat mirip) — untuk penanda ringkas pada daftar antrean.
export function idDuplikatKuat(semua) {
  const kuat = new Set()
  if (!Array.isArray(semua)) return kuat
  const aktif = semua.filter((r) => r && r.status !== 'draft')
  const info = aktif.map((r) => ({
    r,
    judulNorm: normalisasiTeks(r.judul),
    token: tokenJudul(r.judul),
    doi: doiRecord(r),
    isbn: isbnRecord(r),
  }))
  for (let i = 0; i < info.length; i++) {
    for (let j = i + 1; j < info.length; j++) {
      const a = info[i]
      const b = info[j]
      const samaKuat =
        (a.doi && a.doi === b.doi) ||
        (a.isbn && a.isbn === b.isbn) ||
        (a.judulNorm && a.judulNorm === b.judulNorm) ||
        jaccard(a.token, b.token) >= 0.8
      if (samaKuat) {
        kuat.add(a.r.id)
        kuat.add(b.r.id)
      }
    }
  }
  return kuat
}
