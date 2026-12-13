// Layanan notifikasi usulan — membaca konfigurasi tunggal pada
// src/config/notifikasi.js, menyusun pesan per kejadian proses, lalu:
// - Bila backend P3M aktif (VITE_API_URL terisi): POST /notifikasi ke
//   server; server yang mengirim email SMTP dan WhatsApp Cloud API
//   memakai kredensial dari variabel lingkungan server.
// - Bila backend belum aktif (mode lokal saat ini): MODE SIMULASI —
//   pesan tersusun lengkap dan tercatat pada log lokal
//   (localStorage 'p3m-log-notifikasi', maks. 100 entri) agar dapat
//   diperiksa, dan untuk WhatsApp dihasilkan tautan wa.me siap klik.
// Tidak ada kredensial apa pun di berkas ini maupun di konfigurasi.

import {
  NOTIF_AKTIF, NOTIF_EMAIL, NOTIF_WHATSAPP, NOTIF_KEJADIAN,
} from '../config/notifikasi.js'
import { statusInfo } from '../data/akses.js'
import { buatTautanWa } from '../utils/whatsapp.js'

const API_URL = import.meta.env?.VITE_API_URL
const KUNCI_LOG = 'p3m-log-notifikasi'

function bacaLog() {
  try {
    const v = JSON.parse(localStorage.getItem(KUNCI_LOG) || '[]')
    return Array.isArray(v) ? v : []
  } catch (e) { return [] }
}
function catatLog(entri) {
  try {
    const log = bacaLog()
    log.unshift(entri)
    localStorage.setItem(KUNCI_LOG, JSON.stringify(log.slice(0, 100)))
  } catch (e) { /* mode tanpa localStorage: abaikan */ }
}
export function ambilLogNotifikasi() { return bacaLog() }

function isiTemplate(teks, nilai) {
  return String(teks || '').replace(/\{(\w+)\}/g, (m, k) => {
    const v = nilai[k]
    return v === undefined || v === null || v === '' ? '-' : String(v)
  })
}

/** Susun paket notifikasi (email + WhatsApp) untuk satu kejadian. */
export function susunNotifikasi(kejadian, rec, ekstra = {}) {
  const aturan = NOTIF_KEJADIAN[kejadian]
  if (!aturan || !rec) return null
  const nilai = {
    nama: rec.nama,
    nomor: rec.nomor,
    judul: rec.judul,
    kategori: rec.kategori,
    status: statusInfo(rec.status).label,
    catatan: ekstra.catatan ?? rec.catatan ?? '',
    nomorSk: ekstra.nomorSk ?? rec.sk?.nomor ?? '',
    batch: ekstra.batch ?? rec.sk?.batch ?? '',
    nominal: ekstra.nominal ?? '',
  }
  const paket = { kejadian, idUsulan: rec.id, nomor: rec.nomor }
  // Tautan aplikasi TERBIT dicantumkan pada setiap notifikasi proses
  // agar pengusul dapat langsung membuka usulannya.
  const tautanTerbit = 'https://terbit.polnes.ac.id'
  if (aturan.email && NOTIF_EMAIL.aktif && rec.email) {
    paket.email = {
      dari: NOTIF_EMAIL.namaPengirim + ' <' + NOTIF_EMAIL.alamatPengirim + '>',
      ke: rec.email,
      subjek: isiTemplate(aturan.subjek, nilai),
      isi: isiTemplate(aturan.isiEmail, nilai)
        + '\n\nPantau dan kelola usulan Anda melalui aplikasi TERBIT: '
        + tautanTerbit,
    }
  }
  if (aturan.whatsapp && NOTIF_WHATSAPP.aktif) {
    const isi = isiTemplate(aturan.isiWa, nilai)
      + '\n\nTERBIT: ' + tautanTerbit
    paket.whatsapp = {
      dari: NOTIF_WHATSAPP.nomorPengirim,
      ke: rec.data?.nomorHp || '',
      isi,
      tautan: buatTautanWa(rec.data?.nomorHp || '', isi),
    }
  }
  return paket
}

/**
 * Kirim notifikasi satu kejadian proses untuk satu record usulan.
 * Mengembalikan ringkasan { mode, paket } — mode 'backend' bila
 * diteruskan ke server, 'simulasi' bila hanya tersusun + tercatat.
 * Kegagalan pengiriman tidak pernah menggagalkan proses usulan.
 */
export async function kirimNotifikasi(kejadian, rec, ekstra = {}) {
  if (!NOTIF_AKTIF) return { mode: 'nonaktif', paket: null }
  const paket = susunNotifikasi(kejadian, rec, ekstra)
  if (!paket) return { mode: 'tanpa-aturan', paket: null }
  let mode = 'simulasi'
  if (API_URL) {
    try {
      // Server mewajibkan token login; tanpa header ini panggilan
      // ditolak 401. Token dibaca langsung dari sessionStorage agar
      // berkas ini tetap sama di proyek mode lokal (tanpa api.js).
      const headers = { 'Content-Type': 'application/json' }
      let token = null
      try { token = sessionStorage.getItem('p3m-token') } catch (e) { token = null }
      if (token) headers.Authorization = 'Bearer ' + token
      const res = await fetch(API_URL.replace(/\/$/, '') + '/notifikasi', {
        method: 'POST',
        headers,
        body: JSON.stringify(paket),
      })
      mode = res.ok ? 'backend' : 'simulasi'
    } catch (e) { mode = 'simulasi' }
  }
  catatLog({
    waktu: new Date().toISOString(),
    kejadian,
    idUsulan: rec.id,
    nomor: rec.nomor,
    emailKe: paket.email?.ke || '',
    waKe: paket.whatsapp?.ke || '',
    mode,
  })
  return { mode, paket }
}

function headerToken() {
  const headers = { 'Content-Type': 'application/json' }
  let token = null
  try { token = sessionStorage.getItem('p3m-token') } catch (e) { token = null }
  if (token) headers.Authorization = 'Bearer ' + token
  return headers
}

/**
 * Log notifikasi untuk halaman admin. Di mode backend mengambil log
 * server (GET /notifikasi/log); di mode lokal memakai log peramban.
 * Mengembalikan { sumber: 'server' | 'lokal', entri: [...] }.
 */
export async function ambilLogServer() {
  if (API_URL) {
    try {
      const res = await fetch(API_URL.replace(/\/$/, '') + '/notifikasi/log', {
        headers: headerToken(),
      })
      if (res.ok) {
        const data = await res.json()
        return { sumber: 'server', entri: data.log || [] }
      }
    } catch (e) { /* jatuh ke log lokal */ }
  }
  return {
    sumber: 'lokal',
    entri: bacaLog().map((e, i) => ({
      id: 'lokal-' + i,
      waktu: e.waktu,
      kejadian: e.kejadian,
      idUsulan: e.idUsulan,
      nomor: e.nomor,
      emailKe: e.emailKe,
      subjek: '',
      status: e.mode === 'backend' ? 'terkirim' : 'simulasi',
      keterangan: '',
      oleh: '',
    })),
  }
}

/** Kirim ulang satu entri log server yang gagal/tertunda (admin). */
export async function kirimUlangNotifikasi(id) {
  if (!API_URL) throw new Error('Kirim ulang hanya tersedia di mode backend.')
  const res = await fetch(
    API_URL.replace(/\/$/, '') + '/notifikasi/log/' + id + '/kirim-ulang',
    { method: 'POST', headers: headerToken(), body: '{}' },
  )
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.pesan || 'Pengiriman ulang gagal.')
  return data
}
