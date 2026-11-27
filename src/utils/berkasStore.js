// Penyimpanan persisten isi berkas pendukung per usulan (IndexedDB).
//
// Record usulan di localStorage hanya memuat NAMA berkas. Agar detail
// usulan dapat menampilkan dan mencetak isi berkas lintas sesi, objek
// File disimpan di IndexedDB peramban dengan kunci
// "<idRecord>::<namaField>". Penyimpanan ini bersifat lokal per
// peramban/perangkat — pada versi produksi, berkas disimpan di server.
//
// Semua fungsi aman gagal: bila IndexedDB tidak tersedia (mode privat
// dsb.), fungsi mengembalikan nilai kosong dan aplikasi tetap berjalan
// dengan cache sesi (berkasCache) sebagai cadangan.
import { ambilBerkas } from './berkasCache.js'
import { FIELD_PER_KATEGORI } from '../data/skema.js'

const DB_NAMA = 'p3m-berkas-db'
const STORE = 'berkas'

function bukaDb() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAMA, 1)
      req.onupgradeneeded = () => { req.result.createObjectStore(STORE) }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch (e) { resolve(null) }
  })
}

function janji(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const kunci = (idRecord, namaField) => String(idRecord) + '::' + namaField
const awalan = (idRecord) => String(idRecord) + '::'

/**
 * Simpan seluruh berkas sesi (dari berkasCache) milik sebuah record ke
 * IndexedDB. Dipanggil setelah draft disimpan atau usulan dikirim.
 * Mengembalikan jumlah berkas yang tersimpan.
 */
export async function simpanBerkasRecord(idRecord, data) {
  if (!idRecord || !data) return 0
  const fields = (FIELD_PER_KATEGORI[data.kategoriId] || []).filter((f) => f.type === 'file')
  const db = await bukaDb()
  if (!db) return 0
  let n = 0
  try {
    const tx = db.transaction(STORE, 'readwrite')
    const st = tx.objectStore(STORE)
    for (const f of fields) {
      const file = ambilBerkas(f.name)
      if (file && String(data[f.name] || '').trim()) {
        st.put({ blob: file, nama: file.name, tipe: file.type, ukuran: file.size }, kunci(idRecord, f.name))
        n++
      }
    }
    await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error) })
  } catch (e) { /* abaikan — cache sesi tetap dapat dipakai */ }
  return n
}

/** Ambil isi berkas: IndexedDB lebih dulu, cadangan cache sesi. */
export async function ambilBerkasRecord(idRecord, namaField) {
  const db = await bukaDb()
  if (db && idRecord) {
    try {
      const rec = await janji(db.transaction(STORE, 'readonly').objectStore(STORE).get(kunci(idRecord, namaField)))
      if (rec?.blob) return rec.blob
    } catch (e) { /* lanjut ke cadangan sesi */ }
  }
  return ambilBerkas(namaField)
}

/** Himpunan nama field yang isi berkasnya tersimpan untuk record ini. */
export async function daftarFieldTersimpan(idRecord) {
  const set = new Set()
  if (!idRecord) return set
  const db = await bukaDb()
  if (!db) return set
  try {
    const keys = await janji(db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys())
    for (const k of keys) {
      const s = String(k)
      if (s.startsWith(awalan(idRecord))) set.add(s.slice(awalan(idRecord).length))
    }
  } catch (e) { /* abaikan */ }
  return set
}

/** Hapus seluruh berkas tersimpan milik record (saat usulan dihapus). */
export async function hapusBerkasRecord(idRecord) {
  if (!idRecord) return
  const db = await bukaDb()
  if (!db) return
  try {
    const keys = await janji(db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys())
    const tx = db.transaction(STORE, 'readwrite')
    const st = tx.objectStore(STORE)
    for (const k of keys) {
      if (String(k).startsWith(awalan(idRecord))) st.delete(k)
    }
    await new Promise((resolve) => { tx.oncomplete = resolve; tx.onerror = resolve })
  } catch (e) { /* abaikan */ }
}
