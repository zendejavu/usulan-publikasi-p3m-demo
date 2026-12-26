// Agenda Tahunan Tim Publikasi Ilmiah (Fase 1).
// Mode backend (VITE_API_URL terisi): data di server lewat /api/agenda.
// Mode lokal/demo: localStorage, diisi seed Timeline P3M 2026.
const API_URL = import.meta.env?.VITE_API_URL
const KUNCI = 'p3m-agenda-v1'

export const SEED_AGENDA = [
 {
  "id": "agenda-seed-01",
  "kategori": "Publikasi Ilmiah",
  "judul": "Sosialisasi Akses Jurnal ScienceDirect 2026",
  "tahapan": "Pelaksanaan",
  "waktuTeks": "23 Feb 2026",
  "tanggalMulai": "2026-02-23",
  "tanggalSelesai": "2026-02-23",
  "tautan": "via Google Drive",
  "catatan": ""
 },
 {
  "id": "agenda-seed-02",
  "kategori": "Publikasi Ilmiah",
  "judul": "Klinik Draft Jurnal Internasional Bereputasi (4 hari)",
  "tahapan": "Pendaftaran / undangan dosen eligible LK/GB",
  "waktuTeks": "6 Apr 2026",
  "tanggalMulai": "2026-04-06",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": "Undangan dosen Jafung Lektor & Lektor Kepala; bidang Rekayasa dan Sosial Humaniora; tujuan kenaikan jafung"
 },
 {
  "id": "agenda-seed-03",
  "kategori": "Publikasi Ilmiah",
  "judul": "Klinik Draft Jurnal Internasional Bereputasi (4 hari)",
  "tahapan": "Pelaksanaan",
  "waktuTeks": "Sesuaikan Kalender Akademik",
  "tanggalMulai": "",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": "Tanggal belum ditetapkan di worksheet"
 },
 {
  "id": "agenda-seed-04",
  "kategori": "Publikasi Ilmiah",
  "judul": "Bantuan Publikasi Jurnal Internasional Terindeks",
  "tahapan": "Pengajuan usulan; pemeriksaan artikel",
  "waktuTeks": "10 Mei 2026 (pemeriksaan artikel)",
  "tanggalMulai": "2026-05-10",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": ""
 },
 {
  "id": "agenda-seed-05",
  "kategori": "Publikasi Ilmiah",
  "judul": "Bantuan Publikasi Jurnal Internasional Terindeks",
  "tahapan": "Penerbitan SK",
  "waktuTeks": "",
  "tanggalMulai": "",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": "Tanggal belum diisi"
 },
 {
  "id": "agenda-seed-06",
  "kategori": "Publikasi Ilmiah",
  "judul": "Bantuan Publikasi Jurnal Nasional Terakreditasi",
  "tahapan": "Pengajuan usulan; pemeriksaan artikel",
  "waktuTeks": "10 Mei 2026 (pemeriksaan artikel)",
  "tanggalMulai": "2026-05-10",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": ""
 },
 {
  "id": "agenda-seed-07",
  "kategori": "Publikasi Ilmiah",
  "judul": "Bantuan Publikasi Jurnal Nasional Terakreditasi",
  "tahapan": "Penerbitan SK",
  "waktuTeks": "",
  "tanggalMulai": "",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": "Tanggal belum diisi"
 },
 {
  "id": "agenda-seed-08",
  "kategori": "Publikasi Ilmiah",
  "judul": "Bantuan Registrasi Seminar Internasional",
  "tahapan": "Pengajuan usulan; penerbitan SK",
  "waktuTeks": "",
  "tanggalMulai": "",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": "Tanggal belum diisi"
 },
 {
  "id": "agenda-seed-09",
  "kategori": "Publikasi Ilmiah",
  "judul": "Bantuan Registrasi Seminar Nasional",
  "tahapan": "Pengajuan usulan; penerbitan SK",
  "waktuTeks": "",
  "tanggalMulai": "",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": "Tanggal belum diisi"
 },
 {
  "id": "agenda-seed-10",
  "kategori": "Publikasi Ilmiah",
  "judul": "Pembayaran DOI",
  "tahapan": "Pembayaran",
  "waktuTeks": "29 Apr 2026",
  "tanggalMulai": "2026-04-29",
  "tanggalSelesai": "2026-04-29",
  "tautan": "",
  "catatan": ""
 },
 {
  "id": "agenda-seed-11",
  "kategori": "Publikasi Ilmiah",
  "judul": "Bantuan Penerbitan Buku ber-ISBN",
  "tahapan": "",
  "waktuTeks": "",
  "tanggalMulai": "",
  "tanggalSelesai": "",
  "tautan": "",
  "catatan": "Tanggal/tahapan belum diisi"
 },
 {
  "id": "agenda-seed-12",
  "kategori": "Publikasi Ilmiah",
  "judul": "Call for Papers iCAST 2026 (Surabaya)",
  "tahapan": "Submission deadline",
  "waktuTeks": "8 Jul 2026; extended 23 Jul 2026",
  "tanggalMulai": "2026-07-08",
  "tanggalSelesai": "2026-07-23",
  "tautan": "https://icast-es.isas.or.id/2026/ ; https://icast-ss.isas.or.id/2026/",
  "catatan": ""
 },
 {
  "id": "agenda-seed-13",
  "kategori": "Publikasi Ilmiah",
  "judul": "Call for Papers iCAST 2026 (Surabaya)",
  "tahapan": "Conference day",
  "waktuTeks": "9 Okt 2026",
  "tanggalMulai": "2026-10-09",
  "tanggalSelesai": "2026-10-09",
  "tautan": "",
  "catatan": ""
 },
 {
  "id": "agenda-seed-14",
  "kategori": "Publikasi Ilmiah",
  "judul": "Call for Papers SENTRINOV 11th 2026 (Surabaya)",
  "tahapan": "Submission deadline",
  "waktuTeks": "15 Jun 2026",
  "tanggalMulai": "2026-06-15",
  "tanggalSelesai": "2026-06-15",
  "tautan": "https://sentrinov.isas.or.id/2026/",
  "catatan": ""
 },
 {
  "id": "agenda-seed-15",
  "kategori": "Publikasi Ilmiah",
  "judul": "Call for Papers SENTRINOV 11th 2026 (Surabaya)",
  "tahapan": "Conference day",
  "waktuTeks": "8 Okt 2026",
  "tanggalMulai": "2026-10-08",
  "tanggalSelesai": "2026-10-08",
  "tautan": "",
  "catatan": ""
 },
 {
  "id": "agenda-seed-16",
  "kategori": "Publikasi Ilmiah",
  "judul": "Call for Papers ICIST 2026 (Semarang)",
  "tahapan": "Deadline 1st call / 2nd call",
  "waktuTeks": "30 Jun 2026 / 31 Jul 2026",
  "tanggalMulai": "2026-06-30",
  "tanggalSelesai": "2026-07-31",
  "tautan": "https://icist.id/2026",
  "catatan": ""
 },
 {
  "id": "agenda-seed-17",
  "kategori": "Publikasi Ilmiah",
  "judul": "Call for Papers ICIST 2026 (Semarang)",
  "tahapan": "Conference day",
  "waktuTeks": "8 Des 2026",
  "tanggalMulai": "2026-12-08",
  "tanggalSelesai": "2026-12-08",
  "tautan": "",
  "catatan": ""
 },
 {
  "id": "agenda-seed-18",
  "kategori": "Publikasi Ilmiah",
  "judul": "Call for Papers ABRIC 2026 (Bandung)",
  "tahapan": "Article submission deadline",
  "waktuTeks": "15 Jun 2026; extended 15 Aug 2026",
  "tanggalMulai": "2026-06-15",
  "tanggalSelesai": "2026-08-15",
  "tautan": "https://fbm.uitm.edu.my/abric/",
  "catatan": "Undangan co-host 28 Apr 2026"
 },
 {
  "id": "agenda-seed-19",
  "kategori": "Publikasi Ilmiah",
  "judul": "Call for Papers ABRIC 2026 (Bandung)",
  "tahapan": "Conference day",
  "waktuTeks": "9 Okt 2026",
  "tanggalMulai": "2026-10-09",
  "tanggalSelesai": "2026-10-09",
  "tautan": "",
  "catatan": ""
 }
]

function token() {
  try { return sessionStorage.getItem('p3m-token') } catch (e) { return null }
}

async function api(path, opsi = {}) {
  const res = await fetch(API_URL.replace(/\/$/, '') + path, {
    ...opsi,
    headers: { 'Content-Type': 'application/json',
      ...(token() ? { Authorization: 'Bearer ' + token() } : {}),
      ...(opsi.headers || {}) },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.pesan || 'Permintaan gagal (' + res.status + ').')
  return data
}

function bacaLokal() {
  try {
    const raw = localStorage.getItem(KUNCI)
    if (raw) return JSON.parse(raw)
  } catch (e) { /* abaikan */ }
  simpanLokal(SEED_AGENDA)
  return SEED_AGENDA
}
function simpanLokal(daftar) {
  try { localStorage.setItem(KUNCI, JSON.stringify(daftar)) } catch (e) { /* abaikan */ }
}

export async function ambilAgenda() {
  if (API_URL) return (await api('/agenda')).agenda || []
  return bacaLokal()
}

export async function simpanAgenda(item) {
  if (API_URL) {
    if (item.id) return (await api('/agenda/' + item.id, { method: 'PUT', body: JSON.stringify(item) })).agenda
    return (await api('/agenda', { method: 'POST', body: JSON.stringify(item) })).agenda
  }
  const daftar = bacaLokal()
  if (item.id) {
    const i = daftar.findIndex((a) => a.id === item.id)
    if (i >= 0) daftar[i] = { ...daftar[i], ...item }
  } else {
    item = { ...item, id: 'agenda-' + Date.now() }
    daftar.push(item)
  }
  simpanLokal(daftar)
  return item
}

export async function hapusAgenda(id) {
  if (API_URL) return api('/agenda/' + id, { method: 'DELETE' })
  simpanLokal(bacaLokal().filter((a) => a.id !== id))
  return { ok: true }
}

// Pengingat manual Fase 1: kirim email ke seluruh akun aktif
// (deduplikasi per email di server). Hanya mode backend.
export async function kirimPengingatAgenda(id) {
  if (!API_URL) throw new Error('Pengingat email hanya tersedia di mode backend (produksi).')
  return api('/agenda/' + id + '/pengingat', { method: 'POST', body: '{}' })
}
