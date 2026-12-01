// =====================================================================
// TERBIT Fase 2 — Lapisan penyimpanan IndexedDB (Dexie.js).
// Mengikuti Arsitektur_Backend_TERBIT.md §3.1: IndexedDB adalah
// penyimpanan utama data aplikasi di klien (menggantikan peran
// localStorage sebagai sumber data), dengan kolom standar
// sinkronisasi (uuid, createdAt, updatedAt, version, deletedAt).
// localStorage kini hanya cache baca sinkron untuk lapisan layanan
// lama + penanda migrasi; semua penulisan juga dicerminkan ke sini.
// =====================================================================
import Dexie from 'dexie'

export const db = new Dexie('terbit-db')

db.version(1).stores({
  // id = ID aplikasi saat ini (FORM-2026-xxx / SPB-...); uuid untuk sinkronisasi.
  usulan: 'id, uuid, status, kategoriId, updatedAt',
  riwayat: '++no, usulanId, waktu',
  users: 'email, uuid',
  master: 'kunci',
  pengaturan: 'kunci', // anggaran, besaran, periode
  outbox: 'operationId, dibuatPada, status',
  meta: 'kunci',
})

const abaikan = (p) => { if (p && p.catch) p.catch(() => {}); return p }

// Cermin satu record usulan ke IndexedDB (fire-and-forget; kegagalan
// penyimpanan lokal tidak pernah menggagalkan alur aplikasi).
export function cerminkanUsulan(record) {
  if (!record || !record.id) return
  const baris = {
    ...record,
    uuid: record.uuid || record.id,
    version: record.version || 1,
    createdAt: record.dibuat || null,
    updatedAt: record.diubah || new Date().toISOString(),
    deletedAt: record.deletedAt || null,
  }
  abaikan(db.usulan.put(baris))
  if (Array.isArray(record.riwayat)) {
    abaikan(db.riwayat.where('usulanId').equals(record.id).delete()
      .then(() => db.riwayat.bulkAdd(record.riwayat.map((r) => ({ ...r, usulanId: record.id })))))
  }
}

export function cerminkanUsers(daftar) {
  if (!Array.isArray(daftar)) return
  abaikan(db.users.bulkPut(daftar.map((u) => ({
    ...u, uuid: u.uuid || u.email, version: u.version || 1, deletedAt: u.deletedAt || null,
  }))))
}

export function cerminkanMaster(data) {
  abaikan(db.master.put({ kunci: 'jurusanProdi', nilai: data, updatedAt: new Date().toISOString() }))
}

export function cerminkanPengaturan(kunci, nilai) {
  abaikan(db.pengaturan.put({ kunci, nilai, updatedAt: new Date().toISOString() }))
}
