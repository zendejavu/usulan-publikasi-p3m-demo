// Lapisan data usulan.
// - Bila VITE_API_URL diisi (backend P3M), pengiriman memakai POST JSON.
// - Bila kosong, MODE LOKAL: seluruh data usulan (termasuk draft dan
//   perubahan status oleh Admin/Ketua) disimpan sebagai "record" di
//   localStorage peramban, diawali data contoh agar Beranda, Verifikasi,
//   dan Persetujuan langsung dapat diuji.
//
// Bentuk record:
// { id, nomor, email, nama, kategori, kategoriId, judul, status,
//   catatan, disetujuiKetua, tanggalKetua, dibuat, diubah, data }
// Status: draft | terkirim | diperbaiki | diterima | ditolak.

const API_URL = import.meta.env?.VITE_API_URL
const KUNCI = 'usulan-p3m-polnes-v2'

import { kirimNotifikasi } from './notifikasiService.js'
import { catatOperasi } from './outbox.js'
import { cerminkanUsulan } from '../db/dbTerbit.js'

const rpRingkas = (n) => 'Rp' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')

let memoriCadangan = null
const penyimpanan = {
  get() {
    try { return localStorage.getItem(KUNCI) } catch (e) { return memoriCadangan }
  },
  set(v) {
    try { localStorage.setItem(KUNCI, v) } catch (e) { memoriCadangan = v }
  },
}

function ringkasanDari(payload) {
  return {
    email: payload.email || '',
    nama: payload.namaLengkap || '',
    kategori: payload.kategori || '',
    kategoriId: payload.kategoriId || '',
    judul: payload.judulArtikel || payload.judulBuku || payload.judulMakalah ||
      payload.namaJurnalOjs || '(belum ada judul)',
  }
}

function normalisasi(r) {
  if (r && r.status && r.data) return r
  // Format lama: payload mentah + nomorRegistrasi + waktuKirim.
  const { nomorRegistrasi, waktuKirim, ...payload } = r || {}
  const now = waktuKirim || new Date().toISOString()
  return {
    id: payload.idDokumen || ('LOKAL-' + now),
    nomor: nomorRegistrasi || '-',
    ...ringkasanDari(payload),
    status: 'terkirim', catatan: '', disetujuiKetua: false, tanggalKetua: '',
    dibuat: now, diubah: now, data: payload,
    riwayat: [{ waktu: now, status: 'terkirim', oleh: payload.namaLengkap || payload.email || 'Pengusul', catatan: 'Usulan dikirim.' }],
  }
}

function tambahRiwayat(rec, status, oleh, catatan) {
  rec.riwayat = Array.isArray(rec.riwayat) ? rec.riwayat : []
  rec.riwayat.push({ waktu: new Date().toISOString(), status, oleh: oleh || '-', catatan: catatan || '' })
}

function contohData(dasar) {
  return {
    namaLengkap: '', nip: '', nidn: '', email: '', nomorHp: '081200000000',
    jurusan: 'Teknologi Informasi', programStudi: 'D4 - Teknologi Rekayasa Komputer',
    ...dasar,
  }
}

const SEED = [
  {
    id: 'SEED-1', nomor: 'USL-2026-1001', status: 'diperbaiki', disetujuiKetua: false, tanggalKetua: '',
    riwayat: [
      { waktu: '2026-11-10T08:00:00.000Z', status: 'terkirim', oleh: 'Pengguna Demo P3M', catatan: 'Usulan dikirim.' },
      { waktu: '2026-11-12T08:00:00.000Z', status: 'diperbaiki', oleh: 'Tim Publikasi Ilmiah (Demo)', catatan: 'Tautan DOI belum aktif saat diverifikasi. Mohon perbarui tautan artikel lalu kirim ulang.' },
    ],
    catatan: 'Tautan DOI belum aktif saat diverifikasi. Mohon perbarui tautan artikel lalu kirim ulang.',
    dibuat: '2026-11-10T08:00:00.000Z', diubah: '2026-11-12T08:00:00.000Z',
    data: contohData({
      namaLengkap: 'Pengguna Demo P3M', email: 'demo@polnes.ac.id', nidn: '1234567890',
      kategori: 'Jurnal - Penulis Artikel', kategoriId: 'jurnal', idDokumen: 'SPB-P3M-2026-JURNAL-DEMO01',
      judulArtikel: 'Penerapan IoT untuk Monitoring Kualitas Air pada Budidaya Hidroponik (Contoh)',
      namaJurnal: 'Jurnal Contoh Nasional', penerbitJurnal: 'Contoh Press', peringkatJurnal: 'Jurnal Nasional Terakreditasi Sinta 4',
      volumeNomorHalaman: 'Vol. 5 No. 2, hlm. 10-18', issn: '1234-5678', doi: '10.0000/contoh.2026.1',
      tautanArtikel: 'https://contoh.ac.id/artikel/1', tanggalTerbit: '2026-08-14',
      posisiPenulis: 'Penulis Pertama dan Corresponding Author', penulisArtikel: 'Pengguna Demo P3M',
      lembagaPengindeks: 'SINTA, GARUDA', cakupanBidangIlmu: 'Teknologi Informasi',
    }),
  },
  {
    id: 'SEED-2', nomor: 'USL-2026-1002', status: 'diterima', disetujuiKetua: false, tanggalKetua: '',
    riwayat: [
      { waktu: '2026-11-08T08:00:00.000Z', status: 'terkirim', oleh: 'Pengguna Demo P3M', catatan: 'Usulan dikirim.' },
      { waktu: '2026-11-11T08:00:00.000Z', status: 'diterima', oleh: 'Tim Publikasi Ilmiah (Demo)', catatan: 'Berkas lengkap dan memenuhi syarat.' },
    ],
    catatan: '', dibuat: '2026-11-08T08:00:00.000Z', diubah: '2026-11-11T08:00:00.000Z',
    data: contohData({
      namaLengkap: 'Pengguna Demo P3M', email: 'demo@polnes.ac.id', nidn: '1234567890',
      kategori: 'Seminar', kategoriId: 'seminar', idDokumen: 'SPB-P3M-2026-SEMINAR-DEMO02',
      judulMakalah: 'Deteksi Pelanggaran Lalu Lintas Berbasis Computer Vision (Contoh)',
      namaSeminar: 'Seminar Nasional Contoh 2026', tanggalPelaksanaan: '2026-10-24',
      isbnProsiding: '978-602-0000-00-0', urlSeminar: 'https://seminar.contoh.ac.id',
      penyelenggaraSeminar: 'Universitas Contoh', penulisPertama: 'Pengguna Demo P3M',
      seluruhPenulisSeminar: 'Pengguna Demo P3M', biayaPendaftaran: '1500000',
      cakupanBidangIlmuSeminar: 'Teknologi Informasi',
    }),
  },
  {
    id: 'SEED-3', nomor: '-', status: 'draft', disetujuiKetua: false, tanggalKetua: '',
    riwayat: [
      { waktu: '2026-11-15T08:00:00.000Z', status: 'draft', oleh: 'Pengguna Demo P3M', catatan: 'Draft disimpan.' },
    ],
    catatan: '', dibuat: '2026-11-15T08:00:00.000Z', diubah: '2026-11-15T08:00:00.000Z',
    data: contohData({
      namaLengkap: 'Pengguna Demo P3M', email: 'demo@polnes.ac.id', nidn: '1234567890',
      kategori: 'Buku', kategoriId: 'buku', idDokumen: 'SPB-P3M-2026-BUKU-DEMO03',
      judulBuku: 'Dasar Jaringan Komputer untuk Pemula (Contoh - Draft)',
      jenisBuku: 'Buku Ajar', isbnBuku: '', penerbitBuku: '', alamatUrlBuku: '', cakupanBidangIlmuBuku: 'Teknologi Informasi',
    }),
  },
  {
    id: 'SEED-4', nomor: 'USL-2026-1003', status: 'terkirim', disetujuiKetua: false, tanggalKetua: '',
    riwayat: [
      { waktu: '2026-11-16T08:00:00.000Z', status: 'terkirim', oleh: 'Dosen Contoh Satu', catatan: 'Usulan dikirim.' },
    ],
    catatan: '', dibuat: '2026-11-16T08:00:00.000Z', diubah: '2026-11-16T08:00:00.000Z',
    data: contohData({
      namaLengkap: 'Dosen Contoh Satu', email: 'contoh1@polnes.ac.id', nidn: '1111111111',
      kategori: 'Jurnal - Penulis Artikel', kategoriId: 'jurnal', idDokumen: 'SPB-P3M-2026-JURNAL-CTH104',
      judulArtikel: 'Klasifikasi Citra Menggunakan Deep Learning (Contoh)',
      namaJurnal: 'Jurnal Contoh Internasional', penerbitJurnal: 'Contoh Publisher', peringkatJurnal: 'Jurnal Internasional Bereputasi (Scopus Q2)',
      volumeNomorHalaman: 'Vol. 12, hlm. 100-110', issn: '9876-5432', doi: '10.0000/contoh.2026.2',
      tautanArtikel: 'https://contoh.ac.id/artikel/2', tanggalTerbit: '2026-09-01',
      posisiPenulis: 'Penulis Pertama', penulisArtikel: 'Dosen Contoh Satu',
      lembagaPengindeks: 'Scopus', cakupanBidangIlmu: 'Teknologi Informasi',
    }),
  },
  {
    id: 'SEED-5', nomor: 'USL-2026-1004', status: 'diterima', disetujuiKetua: true, tanggalKetua: '2026-11-13',
    riwayat: [
      { waktu: '2026-11-05T08:00:00.000Z', status: 'terkirim', oleh: 'Dosen Contoh Dua', catatan: 'Usulan dikirim.' },
      { waktu: '2026-11-08T08:00:00.000Z', status: 'diterima', oleh: 'Tim Publikasi Ilmiah (Demo)', catatan: 'Berkas lengkap dan memenuhi syarat.' },
      { waktu: '2026-11-13T08:00:00.000Z', status: 'disetujui', oleh: 'Ketua P3M (Demo)', catatan: 'Disetujui Ketua P3M.' },
    ],
    catatan: '', dibuat: '2026-11-05T08:00:00.000Z', diubah: '2026-11-13T08:00:00.000Z',
    data: contohData({
      namaLengkap: 'Dosen Contoh Dua', email: 'contoh2@polnes.ac.id', nidn: '2222222222',
      kategori: 'Jurnal - Penulis Artikel', kategoriId: 'jurnal', idDokumen: 'SPB-P3M-2026-JURNAL-CTH205',
      judulArtikel: 'Analisis Sentimen Media Sosial Bahasa Indonesia (Contoh)',
      namaJurnal: 'Jurnal Contoh Nasional', penerbitJurnal: 'Contoh Press', peringkatJurnal: 'Jurnal Nasional Terakreditasi Sinta 2',
      volumeNomorHalaman: 'Vol. 9 No. 1, hlm. 1-9', issn: '1111-2222', doi: '10.0000/contoh.2026.3',
      tautanArtikel: 'https://contoh.ac.id/artikel/3', tanggalTerbit: '2026-07-20',
      posisiPenulis: 'Penulis Pertama dan Corresponding Author', penulisArtikel: 'Dosen Contoh Dua',
      lembagaPengindeks: 'SINTA, GARUDA', cakupanBidangIlmu: 'Teknologi Informasi',
    }),
  },
  {
    id: 'SEED-6', nomor: 'USL-2026-1005', status: 'ditolak', disetujuiKetua: false, tanggalKetua: '',
    riwayat: [
      { waktu: '2026-11-06T08:00:00.000Z', status: 'terkirim', oleh: 'Dosen Contoh Tiga', catatan: 'Usulan dikirim.' },
      { waktu: '2026-11-09T08:00:00.000Z', status: 'ditolak', oleh: 'Tim Publikasi Ilmiah (Demo)', catatan: 'Bukti pembayaran registrasi seminar tidak terlampir.' },
    ],
    catatan: 'Bukti pembayaran registrasi seminar tidak terlampir.',
    dibuat: '2026-11-06T08:00:00.000Z', diubah: '2026-11-09T08:00:00.000Z',
    data: contohData({
      namaLengkap: 'Dosen Contoh Tiga', email: 'contoh3@polnes.ac.id', nidn: '3333333333',
      kategori: 'Seminar', kategoriId: 'seminar', idDokumen: 'SPB-P3M-2026-SEMINAR-CTH306',
      judulMakalah: 'Smart Farming Berbasis Sensor Nirkabel (Contoh)',
      namaSeminar: 'Seminar Internasional Contoh 2026', tanggalPelaksanaan: '2026-10-10',
      isbnProsiding: '', urlSeminar: 'https://seminar.contoh.ac.id',
      penyelenggaraSeminar: 'Universitas Contoh', penulisPertama: 'Dosen Contoh Tiga',
      seluruhPenulisSeminar: 'Dosen Contoh Tiga', biayaPendaftaran: '2500000',
      cakupanBidangIlmuSeminar: 'Teknologi Informasi',
    }),
  },
  {
    id: 'SEED-7', nomor: 'USL-2026-1006', status: 'diterima', disetujuiKetua: false, tanggalKetua: '',
    riwayat: [
      { waktu: '2026-11-07T08:00:00.000Z', status: 'terkirim', oleh: 'Dosen Contoh Satu', catatan: 'Usulan dikirim.' },
      { waktu: '2026-11-10T08:00:00.000Z', status: 'diterima', oleh: 'Tim Publikasi Ilmiah (Demo)', catatan: 'Berkas lengkap dan memenuhi syarat.' },
    ],
    catatan: '', dibuat: '2026-11-07T08:00:00.000Z', diubah: '2026-11-10T08:00:00.000Z',
    data: contohData({
      namaLengkap: 'Dosen Contoh Satu', email: 'contoh1@polnes.ac.id', nidn: '1111111111',
      kategori: 'Jurnal - Pengelola OJS', kategoriId: 'ojs', idDokumen: 'SPB-P3M-2026-OJS-CTH107',
      namaJurnalOjs: 'Jurnal Contoh POLNES', volumeNomorTahunOjs: 'Vol. 7 No. 2, Tahun 2026',
      issnOjs: '2222-3333', akreditasiOjs: 'Sinta 3', tautanTerbitanOjs: 'https://jurnal.contoh.ac.id',
      cakupanBidangIlmuOjs: 'Teknologi Informasi',
    }),
  },
].map((r) => ({ ...r, ...ringkasanDari(r.data) }))

function bacaSemua() {
  const mentah = penyimpanan.get()
  if (mentah === null || mentah === undefined) {
    penyimpanan.set(JSON.stringify(SEED))
    return [...SEED]
  }
  try {
    return JSON.parse(mentah).map(normalisasi)
      .sort((a, b) => String(b.diubah).localeCompare(String(a.diubah)))
  } catch (e) { return [] }
}

function tulisSemua(records) {
  penyimpanan.set(JSON.stringify(records))
}

function buatNomor(records) {
  return 'USL-' + new Date().getFullYear() + '-' + String(1000 + records.length + 1)
}

/** Kirim usulan baru, atau kirim ulang record yang sudah ada (draft/diperbaiki). */
export async function kirimUsulan(payload, idAda = null) {
  if (API_URL) {
    const res = await fetch(API_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error('Server menjawab ' + res.status)
    return res.json()
  }
  await new Promise((r) => setTimeout(r, 400))
  const records = bacaSemua()
  const now = new Date().toISOString()
  if (idAda) {
    const rec = records.find((r) => r.id === idAda)
    if (rec) {
      const kirimPertama = !rec.nomor || rec.nomor === '-'
      if (kirimPertama) rec.nomor = buatNomor(records)
      Object.assign(rec, ringkasanDari(payload), {
        data: payload, status: 'terkirim', catatan: '', diubah: now,
      })
      rec.version = (rec.version || 1) + 1
      tambahRiwayat(rec, 'terkirim', payload.namaLengkap || payload.email, 'Usulan dikirim' + (kirimPertama ? '.' : ' ulang setelah perbaikan.'))
      tulisSemua(records)
      cerminkanUsulan(rec)
      void catatOperasi('usulan', 'status', { ...rec, statusBaru: 'terkirim', catatanRiwayat: { status: 'terkirim', oleh: payload.namaLengkap || payload.email, catatan: '' } }, { entitasId: rec.id, versiBasis: rec.version - 1 })
      void kirimNotifikasi('terkirim', rec)
      return { nomorRegistrasi: rec.nomor, status: 'Menunggu Verifikasi Administrasi' }
    }
  }
  const rec = {
    id: payload.idDokumen || ('LOKAL-' + Date.now().toString(36)),
    nomor: buatNomor(records),
    ...ringkasanDari(payload),
    status: 'terkirim', catatan: '', disetujuiKetua: false, tanggalKetua: '',
    dibuat: now, diubah: now, data: payload, riwayat: [],
  }
  tambahRiwayat(rec, 'terkirim', payload.namaLengkap || payload.email, 'Usulan dikirim.')
  rec.version = 1
  records.push(rec)
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'create', { ...rec }, { entitasId: rec.id, versiBasis: 0 })
  void kirimNotifikasi('terkirim', rec)
  return { nomorRegistrasi: rec.nomor, status: 'Menunggu Verifikasi Administrasi' }
}

export const submitUsulan = (payload) => kirimUsulan(payload, null)

/** Simpan sebagai draft (baru) atau perbarui data record tanpa mengubah statusnya. */
export function simpanDraft(payload, idAda = null) {
  const records = bacaSemua()
  const now = new Date().toISOString()
  if (idAda) {
    const rec = records.find((r) => r.id === idAda)
    if (rec) {
      Object.assign(rec, ringkasanDari(payload), { data: payload, diubah: now })
      rec.version = (rec.version || 1) + 1
      tambahRiwayat(rec, rec.status, payload.namaLengkap || payload.email, 'Perubahan disimpan.')
      tulisSemua(records)
      cerminkanUsulan(rec)
      void catatOperasi('usulan', 'update', { ...rec }, { entitasId: rec.id, versiBasis: rec.version - 1 })
      return rec
    }
  }
  const rec = {
    id: payload.idDokumen || ('DRAFT-' + Date.now().toString(36)),
    nomor: '-',
    ...ringkasanDari(payload),
    status: 'draft', catatan: '', disetujuiKetua: false, tanggalKetua: '',
    dibuat: now, diubah: now, data: payload,
    riwayat: [{ waktu: now, status: 'draft', oleh: payload.namaLengkap || payload.email || 'Pengusul', catatan: 'Draft disimpan.' }],
  }
  rec.version = 1
  records.push(rec)
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'create', { ...rec }, { entitasId: rec.id, versiBasis: 0 })
  return rec
}

export function ambilSemuaUsulan() {
  // Record terhapus lunak (deletedAt terisi) tidak ditampilkan — Fase 2.
  return bacaSemua().filter((r) => !r.deletedAt)
}

// Terapkan perubahan dari server (hasil Sync pull) ke penyimpanan
// lokal TANPA mencatat operasi Outbox (mencegah gema sinkronisasi).
export function terapkanPerubahanServer(daftarServer) {
  if (!Array.isArray(daftarServer) || !daftarServer.length) return
  const records = bacaSemua()
  for (const srv of daftarServer) {
    const id = srv.kode_record || srv.id
    if (!id) continue
    const lokal = {
      ...srv, id,
      deletedAt: srv.deleted_at || srv.deletedAt || null,
      version: srv.version || 1,
      diubah: srv.updated_at || srv.diubah || new Date().toISOString(),
    }
    const i = records.findIndex((r) => r.id === id)
    if (i >= 0) records[i] = { ...records[i], ...lokal }
    else records.push(lokal)
  }
  tulisSemua(records)
}

// Menandai usulan sedang diperiksa seorang admin/verifikator (status
// kerja "Sedang Diperiksa" pada Portal Admin) tanpa mengubah status
// resmi usulan. Tanda hilang otomatis saat keputusan disimpan.
export function tandaiDiperiksa(id, oleh) {
  const records = bacaSemua()
  const rec = records.find((r) => r.id === id)
  if (!rec) return
  rec.diperiksa = { oleh: oleh || 'Tim Publikasi Ilmiah', waktu: new Date().toISOString() }
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'update', { ...rec }, { entitasId: rec.id, versiBasis: rec.version || 1 })
}

export function ubahStatusUsulan(id, status, catatan, oleh) {
  const records = bacaSemua()
  const rec = records.find((r) => r.id === id)
  if (!rec) return
  delete rec.diperiksa
  rec.status = status
  rec.catatan = catatan || ''
  if (status !== 'diterima') { rec.disetujuiKetua = false; rec.tanggalKetua = '' }
  rec.diubah = new Date().toISOString()
  rec.version = (rec.version || 1) + 1
  tambahRiwayat(rec, status, oleh || 'Tim Publikasi Ilmiah', catatan || '')
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'status', { ...rec, statusBaru: status, catatanRiwayat: { status, oleh: oleh || 'Tim Publikasi Ilmiah', catatan: catatan || '' } }, { entitasId: rec.id, versiBasis: rec.version - 1 })
  void kirimNotifikasi(status, rec, { catatan: catatan || '' })
}

export function setujuiUsulanKetua(id, oleh) {
  const records = bacaSemua()
  const rec = records.find((r) => r.id === id)
  if (!rec) return
  delete rec.diperiksa
  rec.disetujuiKetua = true
  rec.tanggalKetua = new Date().toISOString().slice(0, 10)
  rec.diubah = new Date().toISOString()
  rec.version = (rec.version || 1) + 1
  tambahRiwayat(rec, 'disetujui', oleh || 'Ketua P3M', 'Disetujui Ketua P3M.')
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'status', { ...rec, statusBaru: 'disetujui', catatanRiwayat: { status: 'disetujui', oleh: oleh || 'Ketua P3M', catatan: 'Disetujui Ketua P3M.' } }, { entitasId: rec.id, versiBasis: rec.version - 1 })
  void kirimNotifikasi('disetujui', rec)
}

export function tolakUsulanKetua(id, catatan, oleh) {
  ubahStatusUsulan(id, 'ditolak', catatan || 'Ditolak oleh Ketua P3M.', oleh || 'Ketua P3M')
}

// Menerbitkan SK Direktur untuk sekelompok usulan yang telah diterima
// dan disetujui Ketua P3M: mencatat nomor/tanggal/batch SK dan nominal
// bantuan final pada tiap record (rec.sk) serta menambah riwayat 'sk'.
// Status resmi usulan tetap 'diterima'. Mengembalikan jumlah record
// yang berhasil ditandai.
export function terbitkanSk(ids, info, oleh) {
  const records = bacaSemua()
  const tertandai = []
  let n = 0
  for (const rec of records) {
    if (!ids.includes(rec.id)) continue
    if (!(rec.status === 'diterima' && rec.disetujuiKetua) || rec.sk) continue
    rec.sk = {
      nomor: info.nomor || '',
      tanggal: info.tanggal || '',
      batch: info.batch || '',
      nominal: Number(info.nominal?.[rec.id]) || 0,
      oleh: oleh || 'Tim Publikasi Ilmiah',
      waktu: new Date().toISOString(),
    }
    rec.diubah = new Date().toISOString()
    tambahRiwayat(rec, 'sk', oleh || 'Tim Publikasi Ilmiah',
      'SK Direktur diterbitkan: ' + (info.nomor || '-') + ' (' + (info.batch || '-') + ').')
    rec.version = (rec.version || 1) + 1
    tertandai.push(rec)
    n++
  }
  tulisSemua(records)
  for (const rec of tertandai) {
    cerminkanUsulan(rec)
    void catatOperasi('usulan', 'status', { ...rec, statusBaru: 'sk', catatanRiwayat: { status: 'sk', oleh: oleh || 'Tim Publikasi Ilmiah', catatan: 'SK Direktur diterbitkan: ' + (info.nomor || '-') } }, { entitasId: rec.id, versiBasis: rec.version - 1 })
  }
  for (const rec of tertandai) {
    void kirimNotifikasi('sk', rec, {
      nomorSk: rec.sk.nomor, batch: rec.sk.batch, nominal: rpRingkas(rec.sk.nominal),
    })
  }
  return n
}

// Menandai sekelompok usulan ber-SK sebagai "Sudah di Keuangan"
// (tahap akhir alur: proses keuangan & pencairan). Hanya usulan
// diterima + ber-SK + belum ditandai keuangan yang diproses.
// Mengembalikan jumlah record yang berhasil ditandai.
export function tandaiKeuangan(ids, tanggal, oleh) {
  const records = bacaSemua()
  const tertandai = []
  let n = 0
  for (const rec of records) {
    if (!ids.includes(rec.id)) continue
    if (!(rec.status === 'diterima' && rec.sk) || rec.keuangan) continue
    rec.keuangan = {
      waktu: tanggal || new Date().toISOString().slice(0, 10),
      oleh: oleh || 'Tim Publikasi Ilmiah',
      dicatat: new Date().toISOString(),
    }
    rec.diubah = new Date().toISOString()
    tambahRiwayat(rec, 'keuangan', oleh || 'Tim Publikasi Ilmiah',
      'Sudah di Keuangan / pencairan.')
    rec.version = (rec.version || 1) + 1
    tertandai.push(rec)
    n++
  }
  tulisSemua(records)
  for (const rec of tertandai) {
    cerminkanUsulan(rec)
    void catatOperasi('usulan', 'status', { ...rec, statusBaru: 'keuangan', catatanRiwayat: { status: 'keuangan', oleh: oleh || 'Tim Publikasi Ilmiah', catatan: 'Sudah di Keuangan / pencairan.' } }, { entitasId: rec.id, versiBasis: rec.version - 1 })
  }
  return n
}

// Membatalkan tanda "Sudah di Keuangan" (koreksi administrasi bila
// penandaan keliru). Pembatalan dicatat pada riwayat agar tetap
// dapat ditelusuri.
export function batalkanKeuangan(id, oleh) {
  const records = bacaSemua()
  const rec = records.find((r) => r.id === id)
  if (!rec || !rec.keuangan) return
  delete rec.keuangan
  rec.diubah = new Date().toISOString()
  tambahRiwayat(rec, 'keuangan-batal', oleh || 'Tim Publikasi Ilmiah',
    'Tanda Sudah di Keuangan dibatalkan (koreksi administrasi).')
  rec.version = (rec.version || 1) + 1
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'status', { ...rec, statusBaru: 'keuangan-batal', catatanRiwayat: { status: 'keuangan-batal', oleh: oleh || 'Tim Publikasi Ilmiah', catatan: 'Tanda Sudah di Keuangan dibatalkan (koreksi administrasi).' } }, { entitasId: rec.id, versiBasis: rec.version - 1 })
}

const KUNCI_JUDUL = {
  jurnal: 'judulArtikel', buku: 'judulBuku',
  seminar: 'judulMakalah', ojs: 'namaJurnalOjs',
}

// Menghubungkan usulan ke akun pengusul yang benar (mengisi email
// record dengan email akun terdaftar) agar usulan terlihat oleh
// pemiliknya. Tercatat pada riwayat sebagai koreksi data.
export function hubungkanUsulan(id, email, oleh) {
  const records = bacaSemua()
  const rec = records.find((r) => r.id === id)
  if (!rec) return
  const lama = rec.email || '— kosong —'
  rec.email = email
  if (rec.data) rec.data = { ...rec.data, email }
  rec.diubah = new Date().toISOString()
  tambahRiwayat(rec, 'koreksi-data', oleh || 'Tim Publikasi Ilmiah',
    'Usulan dihubungkan ke akun ' + email + ' (email sebelumnya: ' + lama + ').')
  rec.version = (rec.version || 1) + 1
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'status', { ...rec, statusBaru: 'koreksi-data', catatanRiwayat: { status: 'koreksi-data', oleh: oleh || 'Tim Publikasi Ilmiah', catatan: 'Usulan dihubungkan ke akun ' + email + '.' } }, { entitasId: rec.id, versiBasis: rec.version - 1 })
}

// Mengoreksi data dasar usulan oleh admin (nama, email, judul,
// jurusan, program studi). Ringkasan perubahan dicatat pada riwayat.
export function editDataUsulan(id, perubahan, oleh) {
  const records = bacaSemua()
  const rec = records.find((r) => r.id === id)
  if (!rec) return
  const ringkas = []
  const data = { ...(rec.data || {}) }
  if (perubahan.nama !== undefined && perubahan.nama !== rec.nama) {
    ringkas.push('nama: ' + (rec.nama || '—') + ' → ' + perubahan.nama)
    rec.nama = perubahan.nama
    data.namaLengkap = perubahan.nama
  }
  if (perubahan.email !== undefined && perubahan.email !== rec.email) {
    ringkas.push('email: ' + (rec.email || '— kosong —') + ' → ' + (perubahan.email || '— kosong —'))
    rec.email = perubahan.email
    data.email = perubahan.email
  }
  if (perubahan.judul !== undefined && perubahan.judul !== rec.judul) {
    ringkas.push('judul diperbarui')
    rec.judul = perubahan.judul
    const kunci = KUNCI_JUDUL[rec.kategoriId]
    if (kunci) data[kunci] = perubahan.judul
  }
  if (perubahan.jurusan !== undefined && perubahan.jurusan !== (data.jurusan || '')) {
    ringkas.push('jurusan: ' + (data.jurusan || '—') + ' → ' + (perubahan.jurusan || '—'))
    data.jurusan = perubahan.jurusan
  }
  if (perubahan.programStudi !== undefined && perubahan.programStudi !== (data.programStudi || '')) {
    ringkas.push('program studi: ' + (data.programStudi || '—') + ' → ' + (perubahan.programStudi || '—'))
    data.programStudi = perubahan.programStudi
  }
  rec.data = data
  rec.diubah = new Date().toISOString()
  tambahRiwayat(rec, 'koreksi-data', oleh || 'Tim Publikasi Ilmiah',
    'Koreksi data administrasi' + (ringkas.length ? ': ' + ringkas.join('; ') + '.' : ' (tanpa perubahan nilai).'))
  rec.version = (rec.version || 1) + 1
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'status', { ...rec, statusBaru: 'koreksi-data', catatanRiwayat: { status: 'koreksi-data', oleh: oleh || 'Tim Publikasi Ilmiah', catatan: 'Koreksi data administrasi.' } }, { entitasId: rec.id, versiBasis: rec.version - 1 })
}

// Hapus LUNAK (Fase 2): record ditandai deletedAt dan tetap
// tersimpan agar penghapusan ikut tersinkron ke server/perangkat
// lain; ambilSemuaUsulan menyaringnya dari tampilan.
export function hapusUsulan(id) {
  const records = bacaSemua()
  const rec = records.find((r) => r.id === id)
  if (!rec) return
  rec.deletedAt = new Date().toISOString()
  rec.version = (rec.version || 1) + 1
  rec.diubah = new Date().toISOString()
  tulisSemua(records)
  cerminkanUsulan(rec)
  void catatOperasi('usulan', 'delete', { ...rec }, { entitasId: rec.id, versiBasis: rec.version - 1 })
}

// Menyimpan 7 field IKU 6 satu usulan (menu khusus Tim Publikasi
// Ilmiah / Ketua P3M). Tidak mengubah status, tanpa notifikasi.
export async function simpanIku6(id, iku6, oleh) {
  const records = bacaSemua()
  const rec = records.find((r) => r.id === id)
  if (!rec) return null
  rec.iku6 = { ...iku6, oleh: oleh || 'Tim Publikasi Ilmiah', diperbarui: new Date().toISOString() }
  rec.diubah = new Date().toISOString()
  tambahRiwayat(rec, 'iku6', oleh || 'Tim Publikasi Ilmiah', 'Field IKU 6 diperbarui.')
  tulisSemua(records)
  return rec
}

export function updateSkBatch(ids, info, oleh) {
  const records = bacaSemua(); let n = 0
  for (const rec of records) {
    if (!ids.includes(rec.id) || !rec.sk) continue
    const nom = Number(info.nominal?.[rec.id]) || 0
    rec.sk = { ...rec.sk, nomor: info.nomor || rec.sk.nomor, tanggal: info.tanggal || rec.sk.tanggal, batch: info.batch || rec.sk.batch, nominal: nom > 0 ? nom : rec.sk.nominal }
    rec.diubah = new Date().toISOString()
    tambahRiwayat(rec, 'koreksi-data', oleh || 'Tim Publikasi Ilmiah', 'Data SK Direktur diperbarui: ' + rec.sk.nomor + ' (' + rec.sk.batch + ').')
    rec.version = (rec.version || 1) + 1; cerminkanUsulan(rec); n++
  }
  tulisSemua(records); return n
}

export function hapusSkBatch(ids, oleh) {
  const records = bacaSemua()
  const target = records.filter((r) => ids.includes(r.id) && r.sk)
  if (target.some((r) => r.keuangan)) throw new Error('Ada usulan batch ini yang sudah ditandai Sudah di Keuangan; batalkan tanda keuangan terlebih dahulu.')
  let n = 0
  for (const rec of target) {
    tambahRiwayat(rec, 'koreksi-data', oleh || 'Tim Publikasi Ilmiah', 'Tanda SK Direktur dihapus: ' + (rec.sk.nomor || '-') + ' (' + (rec.sk.batch || '-') + '). Usulan kembali siap terbit SK.')
    delete rec.sk; rec.diubah = new Date().toISOString()
    rec.version = (rec.version || 1) + 1; cerminkanUsulan(rec); n++
  }
  tulisSemua(records); return n
}
