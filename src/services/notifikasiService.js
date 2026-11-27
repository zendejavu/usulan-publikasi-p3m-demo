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
  if (aturan.email && NOTIF_EMAIL.aktif && rec.email) {
    paket.email = {
      dari: NOTIF_EMAIL.namaPengirim + ' <' + NOTIF_EMAIL.alamatPengirim + '>',
      ke: rec.email,
      subjek: isiTemplate(aturan.subjek, nilai),
      isi: isiTemplate(aturan.isiEmail, nilai),
    }
  }
  if (aturan.whatsapp && NOTIF_WHATSAPP.aktif) {
    const isi = isiTemplate(aturan.isiWa, nilai)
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
      const res = await fetch(API_URL.replace(/\/$/, '') + '/notifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
