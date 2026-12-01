// Layanan data master & pengaturan (mode lokal: localStorage).
// - Master Jurusan/Prodi: nilai awal dari src/data/jurusanProdi.js
//   (daftar resmi POLNES), kemudian dapat diubah namanya oleh Admin
//   P3M melalui menu Master > Jurusan / Master > Prodi. Perubahan
//   tersimpan lokal dan langsung dipakai select pada Update Profile
//   dan Master Users.
// - Pengaturan Waktu Submisi: batas periode pengusul dapat mengirim
//   usulan, diatur Admin melalui menu Atur Waktu Submisi.
import { JURUSAN_PRODI } from '../data/jurusanProdi.js'
import { catatOperasi } from './outbox.js'
import { cerminkanMaster, cerminkanPengaturan } from '../db/dbTerbit.js'

const KUNCI_MASTER = 'p3m-master-jurusan-prodi'
const KUNCI_WAKTU = 'p3m-pengaturan-submisi'

const memori = {}
function bacaKunci(kunci) {
  try { return localStorage.getItem(kunci) } catch (e) { return memori[kunci] ?? null }
}
function simpanKunci(kunci, nilai) {
  try { localStorage.setItem(kunci, nilai) } catch (e) { memori[kunci] = nilai }
}

// ---------- Master Jurusan / Prodi ----------
export function ambilMasterJurusanProdi() {
  const mentah = bacaKunci(KUNCI_MASTER)
  if (mentah) {
    try { return JSON.parse(mentah) } catch (e) { /* lanjut ke bawaan */ }
  }
  return JSON.parse(JSON.stringify(JURUSAN_PRODI))
}

export function simpanMasterJurusanProdi(data) {
  simpanKunci(KUNCI_MASTER, JSON.stringify(data))
  cerminkanMaster(data)
  void catatOperasi('master', 'update', { kunci: 'jurusanProdi', nilai: data }, { entitasId: 'jurusanProdi' })
}

/** Master > Jurusan: hanya mengubah nama jurusan. */
export function ubahNamaJurusan(namaLama, namaBaru) {
  const baru = String(namaBaru || '').trim()
  if (!baru) return { ok: false, pesan: 'Nama jurusan tidak boleh kosong.' }
  const data = ambilMasterJurusanProdi()
  if (data.some((j) => j.jurusan === baru && baru !== namaLama)) {
    return { ok: false, pesan: 'Nama jurusan tersebut sudah ada.' }
  }
  const target = data.find((j) => j.jurusan === namaLama)
  if (!target) return { ok: false, pesan: 'Jurusan tidak ditemukan.' }
  target.jurusan = baru
  simpanMasterJurusanProdi(data)
  return { ok: true }
}

/** Master > Prodi: hanya mengubah nama prodi di dalam jurusannya. */
export function ubahNamaProdi(jurusan, namaLama, namaBaru) {
  const baru = String(namaBaru || '').trim()
  if (!baru) return { ok: false, pesan: 'Nama program studi tidak boleh kosong.' }
  const data = ambilMasterJurusanProdi()
  const j = data.find((x) => x.jurusan === jurusan)
  if (!j) return { ok: false, pesan: 'Jurusan tidak ditemukan.' }
  if (j.prodi.some((p) => p === baru && baru !== namaLama)) {
    return { ok: false, pesan: 'Nama program studi tersebut sudah ada pada jurusan ini.' }
  }
  const idx = j.prodi.indexOf(namaLama)
  if (idx === -1) return { ok: false, pesan: 'Program studi tidak ditemukan.' }
  j.prodi[idx] = baru
  simpanMasterJurusanProdi(data)
  return { ok: true }
}

export function prodiDariMaster(master, jurusan) {
  const j = (master || []).find((x) => x.jurusan === jurusan)
  return j ? j.prodi : []
}

// ---------- Pengaturan Waktu Submisi ----------
export function ambilPengaturanSubmisi() {
  const mentah = bacaKunci(KUNCI_WAKTU)
  if (!mentah) return null
  try { return JSON.parse(mentah) } catch (e) { return null }
}

export function simpanPengaturanSubmisi(pengaturan) {
  simpanKunci(KUNCI_WAKTU, JSON.stringify(pengaturan))
  cerminkanPengaturan('periode', pengaturan)
  void catatOperasi('periode', 'update', { kunci: 'periode', nilai: pengaturan }, { entitasId: 'periode' })
}

export function tanggalLokal(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

/**
 * Keadaan jendela submisi untuk pengusul.
 * Tanpa pengaturan / tidak aktif -> terbuka tanpa batas.
 */
export function statusJendelaSubmisi(pengaturan, hariIni = tanggalLokal()) {
  if (!pengaturan || !pengaturan.aktif) {
    return { keadaan: 'tanpa-batas', bolehSubmit: true, pesan: 'Submisi terbuka tanpa batas waktu.' }
  }
  if (pengaturan.mulai && hariIni < pengaturan.mulai) {
    return { keadaan: 'belum-mulai', bolehSubmit: false, pesan: 'Periode submisi belum dibuka. Submisi dibuka mulai ' + pengaturan.mulai + '.' }
  }
  if (pengaturan.selesai && hariIni > pengaturan.selesai) {
    return { keadaan: 'berakhir', bolehSubmit: false, pesan: 'Waktu submisi telah habis. Periode submisi berakhir pada ' + pengaturan.selesai + '.' }
  }
  return { keadaan: 'dibuka', bolehSubmit: true, pesan: 'Submisi dibuka' + (pengaturan.selesai ? ' sampai ' + pengaturan.selesai : '') + '.' }
}
