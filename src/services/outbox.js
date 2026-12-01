// =====================================================================
// TERBIT Fase 2 — Pola Outbox (Arsitektur_Backend_TERBIT.md §3.2).
// Setiap operasi tulis dicatat sebagai operasi berkode idempotensi
// (operationId) di tabel outbox IndexedDB SEBELUM/SESAAT diterapkan,
// sehingga aplikasi berfungsi penuh saat offline dan Sync Engine
// dapat mengirim antrean secara FIFO saat koneksi pulih.
// Fungsi murni (buatOperasi, urutkanAntrean, terapkanHasil,
// statusSinkron) dipisahkan dari penyimpanan agar dapat diuji.
// =====================================================================
import { db } from '../db/dbTerbit.js'

export function buatUuid() {
  try { return crypto.randomUUID() } catch (e) {
    return 'op-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
  }
}

// ---------- Fungsi murni ----------
export function buatOperasi(entitas, aksi, payload, opsi = {}) {
  const sekarang = opsi.sekarang || new Date()
  return {
    operationId: opsi.operationId || buatUuid(),
    entitas,
    entitasId: opsi.entitasId || payload?.id || payload?.email || payload?.kunci || '',
    aksi, // 'create' | 'update' | 'delete' | 'status'
    payload,
    versiBasis: opsi.versiBasis ?? null,
    dibuatPada: sekarang.toISOString(), // waktu simpan klien — dasar urutan FIFO
    status: 'menunggu',
  }
}

export function urutkanAntrean(operasi) {
  return [...operasi].sort((a, b) => String(a.dibuatPada).localeCompare(String(b.dibuatPada)))
}

// Terapkan tanda terima server ke antrean lokal.
// hasil: [{ operationId, status: 'diterapkan'|'konflik'|'ditolak', keadaanServer? }]
// Mengembalikan { selesai: [operationId], konflik: [hasil], sisa: [operasi] }.
export function terapkanHasil(antrean, hasil) {
  const peta = new Map((hasil || []).map((h) => [h.operationId, h]))
  const selesai = [], konflik = [], sisa = []
  for (const op of antrean) {
    const h = peta.get(op.operationId)
    if (!h) { sisa.push(op); continue }
    if (h.status === 'diterapkan') selesai.push(op.operationId)
    else if (h.status === 'konflik') konflik.push(h)
    else sisa.push(op) // ditolak/gagal: tetap antre untuk dicoba lagi
  }
  return { selesai, konflik, sisa }
}

export function statusSinkron({ online = true, jumlahAntrean = 0, sedangKirim = false, mode = 'server' } = {}) {
  if (sedangKirim) return { kode: 'menyinkronkan', teks: 'Menyinkronkan…' }
  if (!online) {
    return jumlahAntrean > 0
      ? { kode: 'offline', teks: `Menyimpan offline (${jumlahAntrean} antrean)` }
      : { kode: 'offline', teks: 'Offline — perubahan disimpan lokal' }
  }
  if (jumlahAntrean > 0) return { kode: 'menunggu', teks: `Menunggu sinkron (${jumlahAntrean} antrean)` }
  return mode === 'server'
    ? { kode: 'tersinkron', teks: 'Tersinkron' }
    : { kode: 'lokal', teks: 'Tersimpan lokal' }
}

// ---------- Penyimpanan (Dexie) — selalu aman dipanggil (fire-and-forget) ----------
export async function catatOperasi(entitas, aksi, payload, opsi = {}) {
  const op = buatOperasi(entitas, aksi, payload, opsi)
  try { await db.outbox.put(op) } catch (e) { /* IndexedDB tak tersedia: abaikan */ }
  // Picu Sync Engine tanpa impor melingkar (dimuat dinamis, kegagalan diabaikan).
  import('./syncEngine.js').then((m) => { if (m.picuSinkron) m.picuSinkron() }).catch(() => {})
  return op
}

export async function ambilAntreanMenunggu() {
  try {
    const semua = await db.outbox.where('status').equals('menunggu').toArray()
    return urutkanAntrean(semua)
  } catch (e) { return [] }
}

export async function tandaiOperasiSelesai(operationIds) {
  try { await db.outbox.bulkDelete(operationIds) } catch (e) { /* abaikan */ }
}

export async function tandaiOperasiKonflik(operationId, keadaanServer) {
  try {
    await db.outbox.update(operationId, { status: 'konflik', keadaanServer: keadaanServer || null })
  } catch (e) { /* abaikan */ }
}

export async function jumlahAntreanMenunggu() {
  try { return await db.outbox.where('status').equals('menunggu').count() } catch (e) { return 0 }
}
