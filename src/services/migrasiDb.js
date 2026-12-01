// =====================================================================
// TERBIT Fase 2 — Migrasi sekali jalan localStorage → IndexedDB.
// Data yang sudah ada (termasuk 96 usulan hasil impor + penanda
// duplikat) dipindahkan ke Dexie TANPA kehilangan record: jumlah
// record diverifikasi sebelum penanda selesai ditulis. Kunci
// localStorage lama TIDAK dihapus — hanya ditandai selesai-migrasi
// lewat kunci penanda di bawah, agar dapat diaudit/di-roll back.
// =====================================================================
import { db } from '../db/dbTerbit.js'
import { ambilSemuaUsulan } from './usulanService.js'
import { ambilSemuaUser } from './authService.js'
import { ambilMasterJurusanProdi, ambilPengaturanSubmisi } from './masterService.js'
import { ambilAnggaran, ambilBesaran } from './anggaranService.js'

const KUNCI_PENANDA = 'terbit-migrasi-db'

export function migrasiSudahSelesai() {
  try { return !!localStorage.getItem(KUNCI_PENANDA) } catch (e) { return false }
}

export async function migrasiSekali() {
  if (migrasiSudahSelesai()) return { sudah: true }
  const usulan = ambilSemuaUsulan()
  const users = ambilSemuaUser()
  const master = ambilMasterJurusanProdi()
  const anggaran = ambilAnggaran()
  const besaran = ambilBesaran()
  const periode = ambilPengaturanSubmisi()

  const barisUsulan = usulan.map((r) => ({
    ...r,
    uuid: r.uuid || r.id,
    version: r.version || 1,
    createdAt: r.dibuat || null,
    updatedAt: r.diubah || null,
    deletedAt: r.deletedAt || null,
  }))
  const barisUsers = users.map((u) => ({
    ...u, uuid: u.uuid || u.email, version: u.version || 1, deletedAt: u.deletedAt || null,
  }))
  const barisRiwayat = []
  for (const r of usulan) {
    for (const rw of r.riwayat || []) barisRiwayat.push({ ...rw, usulanId: r.id })
  }

  await db.transaction('rw', db.usulan, db.users, db.riwayat, db.master, db.pengaturan, db.meta, async () => {
    await db.usulan.bulkPut(barisUsulan)
    await db.users.bulkPut(barisUsers)
    if (barisRiwayat.length) await db.riwayat.bulkAdd(barisRiwayat)
    await db.master.put({ kunci: 'jurusanProdi', nilai: master, updatedAt: new Date().toISOString() })
    await db.pengaturan.bulkPut([
      { kunci: 'anggaran', nilai: anggaran, updatedAt: new Date().toISOString() },
      { kunci: 'besaran', nilai: besaran, updatedAt: new Date().toISOString() },
      { kunci: 'periode', nilai: periode, updatedAt: new Date().toISOString() },
    ])
  })

  // Verifikasi jumlah SEBELUM menandai selesai.
  const [nUsulan, nUsers, nRiwayat] = await Promise.all([db.usulan.count(), db.users.count(), db.riwayat.count()])
  const cocok = nUsulan === barisUsulan.length && nUsers === barisUsers.length && nRiwayat === barisRiwayat.length
  if (!cocok) {
    throw new Error(`Migrasi DB tidak cocok: usulan ${nUsulan}/${barisUsulan.length}, users ${nUsers}/${barisUsers.length}, riwayat ${nRiwayat}/${barisRiwayat.length}`)
  }
  const laporan = {
    selesai: true, waktu: new Date().toISOString(),
    jumlah: { usulan: nUsulan, users: nUsers, riwayat: nRiwayat },
  }
  await db.meta.put({ kunci: 'migrasi', ...laporan })
  try { localStorage.setItem(KUNCI_PENANDA, JSON.stringify(laporan)) } catch (e) { /* abaikan */ }
  return laporan
}
