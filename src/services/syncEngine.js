// =====================================================================
// TERBIT Fase 2 — Sync Engine (Arsitektur_Backend_TERBIT.md §3.3).
// Mengirim antrean Outbox secara FIFO (urutan waktu simpan klien) ke
// Sync Service (POST /sync/push) dan menarik perubahan server
// (GET /sync/pull berbasis cursor updated_at). Idempotensi dijamin
// operationId: operasi yang sudah diterima server tidak dikirim ulang.
// Bila VITE_API_URL belum diatur, engine berjalan MODE SIMULASI:
// operasi diterima secara lokal (perilaku yang sama seperti mode
// simulasi notifikasi) — aplikasi tetap berfungsi penuh offline.
// =====================================================================
import {
  ambilAntreanMenunggu, tandaiOperasiSelesai, tandaiOperasiKonflik,
  jumlahAntreanMenunggu, terapkanHasil, statusSinkron,
} from './outbox.js'
import { db } from '../db/dbTerbit.js'

const API_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL)
  ? String(import.meta.env.VITE_API_URL).replace(/\/$/, '') : ''
export const MODE_SERVER = !!API_URL

let perangkatId = ''
try {
  perangkatId = localStorage.getItem('terbit-perangkat-id') || ''
  if (!perangkatId) {
    perangkatId = 'prk-' + Math.random().toString(36).slice(2, 10)
    localStorage.setItem('terbit-perangkat-id', perangkatId)
  }
} catch (e) { perangkatId = 'prk-tak-dikenal' }

const keadaan = {
  online: typeof navigator !== 'undefined' ? !!navigator.onLine : true,
  sedangKirim: false,
  jumlahAntrean: 0,
  terakhirSinkron: '',
  mode: MODE_SERVER ? 'server' : 'simulasi',
}
const pendengar = new Set()
let transportUji = null // hanya untuk pengujian

export function ambilStatusSinkron() {
  return { ...keadaan, ...statusSinkron(keadaan) }
}
export function langgananStatus(fn) {
  pendengar.add(fn)
  fn(ambilStatusSinkron())
  return () => pendengar.delete(fn)
}
function siarkan() { const s = ambilStatusSinkron(); pendengar.forEach((fn) => { try { fn(s) } catch (e) {} }) }

// Transport bawaan: server sungguhan, atau simulasi lokal.
async function transportPush(operasi) {
  if (transportUji) return transportUji(operasi)
  if (!MODE_SERVER) {
    // Mode simulasi: terima lokal (tertunda sekejap agar terasa nyata).
    await new Promise((r) => setTimeout(r, 60))
    return operasi.map((op) => ({ operationId: op.operationId, status: 'diterapkan' }))
  }
  const sesi = (() => { try { return JSON.parse(sessionStorage.getItem('p3m-sesi') || 'null') } catch (e) { return null } })()
  const res = await fetch(API_URL + '/sync/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(sesi?.accessToken ? { Authorization: 'Bearer ' + sesi.accessToken } : {}),
    },
    body: JSON.stringify({ perangkatId, operasi }),
  })
  if (!res.ok) throw new Error('Push gagal: HTTP ' + res.status)
  const data = await res.json()
  return data.hasil || []
}

async function transportPull() {
  if (!MODE_SERVER || transportUji) return
  let cursor = ''
  try {
    const meta = await db.meta.get('cursorPull')
    cursor = meta?.nilai || ''
  } catch (e) { /* abaikan */ }
  const sesi = (() => { try { return JSON.parse(sessionStorage.getItem('p3m-sesi') || 'null') } catch (e) { return null } })()
  const res = await fetch(API_URL + '/sync/pull?cursor=' + encodeURIComponent(cursor) + '&batas=200', {
    headers: { ...(sesi?.accessToken ? { Authorization: 'Bearer ' + sesi.accessToken } : {}) },
  })
  if (!res.ok) return
  const data = await res.json()
  const daftar = data?.perubahan?.usulan || []
  if (daftar.length) {
    const { terapkanPerubahanServer } = await import('./usulanService.js')
    terapkanPerubahanServer(daftar)
    for (const r of daftar) {
      try {
        await db.usulan.put({
          ...r, uuid: r.uuid || r.id, version: r.version || 1,
          createdAt: r.dibuat || r.created_at || null,
          updatedAt: r.diubah || r.updated_at || null,
          deletedAt: r.deletedAt || r.deleted_at || null,
        })
      } catch (e) { /* abaikan */ }
    }
  }
  if (data.cursorBaru) {
    try { await db.meta.put({ kunci: 'cursorPull', nilai: data.cursorBaru }) } catch (e) { /* abaikan */ }
  }
}

let berjalan = false
export async function jalankanSinkron() {
  if (berjalan || !keadaan.online) { siarkan(); return }
  berjalan = true
  try {
    const antrean = await ambilAntreanMenunggu()
    keadaan.jumlahAntrean = antrean.length
    if (antrean.length) {
      keadaan.sedangKirim = true; siarkan()
      const hasil = await transportPush(antrean)
      const { selesai, konflik } = terapkanHasil(antrean, hasil)
      if (selesai.length) await tandaiOperasiSelesai(selesai)
      for (const k of konflik) {
        // Last-write-wins: server menang — operasi ditutup sebagai
        // konflik dan salinan lokal ditimpa keadaan server saat pull.
        await tandaiOperasiKonflik(k.operationId, k.keadaanServer || null)
      }
      keadaan.terakhirSinkron = new Date().toISOString()
    }
    await transportPull()
    keadaan.jumlahAntrean = await jumlahAntreanMenunggu()
  } catch (e) {
    // Gagal kirim (jaringan putus di tengah): antrean tetap menunggu.
  } finally {
    keadaan.sedangKirim = false
    berjalan = false
    siarkan()
  }
}

export function picuSinkron() { jalankanSinkron() }

let sudahMulai = false
export function mulaiSinkron(opsi = {}) {
  if (opsi.transportPush) transportUji = opsi.transportPush
  if (sudahMulai) { picuSinkron(); return }
  sudahMulai = true
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => { keadaan.online = true; siarkan(); picuSinkron() })
    window.addEventListener('offline', () => { keadaan.online = false; siarkan() })
    setInterval(() => picuSinkron(), 30000) // percobaan berkala
  }
  jumlahAntreanMenunggu().then((n) => { keadaan.jumlahAntrean = n; siarkan() }).catch(() => {})
  picuSinkron()
}

// Kait khusus pengujian (mensimulasikan putus/sambung jaringan).
export function __aturOnlineUntukUji(online) { keadaan.online = !!online; siarkan() }
