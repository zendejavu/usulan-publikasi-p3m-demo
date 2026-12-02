// Layanan autentikasi SPA P3M POLNES (sisi klien, untuk UI & pengujian).
// Ketentuan login:
//   Username = email terdaftar pada dataset (utamanya @polnes.ac.id;
//              pengusul yang mendaftar lewat Google Form dengan email
//              lain, mis. Gmail, tetap masuk dengan email itu).
//   Password = NIDN pengguna (sesuai dataset src/data/users.js),
//              atau password baru bila pengguna sudah menggantinya
//              melalui halaman Update Password.
//
// Perubahan profil (Update Profile) dan password (Update Password)
// disimpan sebagai "override" lokal di localStorage peramban, menimpa
// dataset bawaan tanpa mengubah file users.js. Pada versi produksi,
// seluruh mekanisme ini WAJIB dipindah ke server (backend P3M).
import { USERS } from '../data/users.js'
import { catatOperasi } from './outbox.js'

const KUNCI_SESI = 'p3m-user-aktif'
const KUNCI_PROFIL = 'p3m-profil-override'
const KUNCI_SANDI = 'p3m-password-override'
const KUNCI_PERAN = 'p3m-peran-override'
const KUNCI_STATUS = 'p3m-status-override'
const KUNCI_TAMBAHAN = 'p3m-user-tambahan'
const KUNCI_HAPUS = 'p3m-user-dihapus'
const FIELD_PROFIL = ['nama', 'nip', 'jurusan', 'programStudi', 'nomorHp']
const PERAN_VALID = ['pengusul', 'admin', 'ketua']

const petaMemori = {}
function bacaPeta(kunci) {
  try {
    return JSON.parse(localStorage.getItem(kunci) || '{}')
  } catch (e) { return petaMemori[kunci] || {} }
}
function simpanPeta(kunci, peta) {
  try { localStorage.setItem(kunci, JSON.stringify(peta)) } catch (e) { petaMemori[kunci] = peta }
}

/** Semua user mentah: dataset users.js + user tambahan lokal (Admin). */
function semuaUserMentah() {
  const tambahan = Object.values(bacaPeta(KUNCI_TAMBAHAN))
  return [...USERS, ...tambahan]
}

export function apakahUserTambahan(email) {
  const e = String(email || '').trim().toLowerCase()
  return bacaPeta(KUNCI_TAMBAHAN)[e] !== undefined
}

export function cariUser(email) {
  const e = String(email || '').trim().toLowerCase()
  if (bacaPeta(KUNCI_HAPUS)[e]) return null
  const dasar = semuaUserMentah().find((u) => u.email.toLowerCase() === e)
  if (!dasar) return null
  const timpa = bacaPeta(KUNCI_PROFIL)[e] || {}
  const gabungan = { ...dasar }
  for (const f of FIELD_PROFIL) {
    if (timpa[f] !== undefined) gabungan[f] = timpa[f]
  }
  const peranTimpa = bacaPeta(KUNCI_PERAN)[e]
  const statusTimpa = bacaPeta(KUNCI_STATUS)[e]
  const peran = PERAN_VALID.includes(peranTimpa) ? peranTimpa : (dasar.peran || 'pengusul')
  // Seluruh hak akses yang dimiliki akun (multi-peran). Berasal dari
  // field peranList dataset; peran aktif selalu termasuk di dalamnya.
  let peranList = Array.isArray(dasar.peranList)
    ? dasar.peranList.filter((p) => PERAN_VALID.includes(p))
    : []
  if (!peranList.length) peranList = [peran]
  if (!peranList.includes(peran)) peranList = [peran, ...peranList]
  return {
    ...gabungan,
    peran,
    peranList,
    statusAkun: statusTimpa === 'nonaktif' ? 'nonaktif' : (dasar.statusAkun || 'aktif'),
  }
}

export function ambilSemuaUser() {
  return semuaUserMentah().map((u) => cariUser(u.email)).filter(Boolean)
}

/** Ubah peran (hak akses) seorang user — override lokal oleh Admin. */
export function setPeranUser(email, peran) {
  if (!PERAN_VALID.includes(peran)) return { ok: false, pesan: 'Peran tidak valid.' }
  const e = String(email || '').trim().toLowerCase()
  if (!cariUser(e)) return { ok: false, pesan: 'Pengguna tidak ditemukan.' }
  const peta = bacaPeta(KUNCI_PERAN)
  peta[e] = peran
  simpanPeta(KUNCI_PERAN, peta)
  void catatOperasi('users', 'update', { email: e, peran }, { entitasId: e })
  return { ok: true, user: cariUser(e) }
}

/** Aktifkan / nonaktifkan akun — akun nonaktif tidak dapat login. */
export function setStatusUser(email, status) {
  if (!['aktif', 'nonaktif'].includes(status)) return { ok: false, pesan: 'Status tidak valid.' }
  const e = String(email || '').trim().toLowerCase()
  if (!cariUser(e)) return { ok: false, pesan: 'Pengguna tidak ditemukan.' }
  const peta = bacaPeta(KUNCI_STATUS)
  peta[e] = status
  simpanPeta(KUNCI_STATUS, peta)
  void catatOperasi('users', 'update', { email: e, status }, { entitasId: e })
  return { ok: true, user: cariUser(e) }
}

/** Tambah user baru oleh Admin (tersimpan lokal, langsung dapat login). */
export function tambahUserBaru(data) {
  const nama = String(data?.nama || '').trim()
  const email = String(data?.email || '').trim().toLowerCase()
  const nidn = String(data?.nidn || '').replace(/\s+/g, '')
  const peran = PERAN_VALID.includes(data?.peran) ? data.peran : 'pengusul'
  if (!nama) return { ok: false, pesan: 'Nama lengkap wajib diisi.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, pesan: 'Email tidak valid. Gunakan alamat email yang terdaftar.' }
  if (!/^\d{10}$/.test(nidn)) return { ok: false, pesan: 'NIDN/NUPTK harus tepat 10 digit angka.' }
  if (semuaUserMentah().some((u) => u.email.toLowerCase() === email) && !bacaPeta(KUNCI_HAPUS)[email]) {
    return { ok: false, pesan: 'Email sudah terdaftar.' }
  }
  const user = {
    nama, email, nidn, nip: String(data?.nip || '').trim(),
    jurusan: String(data?.jurusan || ''), programStudi: String(data?.programStudi || ''),
    sintaId: '', nomorHp: String(data?.nomorHp || ''), peran, tambahanLokal: true,
  }
  const peta = bacaPeta(KUNCI_TAMBAHAN)
  peta[email] = user
  simpanPeta(KUNCI_TAMBAHAN, peta)
  const hapus = bacaPeta(KUNCI_HAPUS)
  if (hapus[email]) { delete hapus[email]; simpanPeta(KUNCI_HAPUS, hapus) }
  void catatOperasi('users', 'create', { ...user }, { entitasId: email })
  return { ok: true, user: cariUser(email) }
}

/**
 * Hapus user dari daftar (oleh Admin). User tambahan lokal terhapus
 * permanen dari penyimpanan lokal; user dataset ditandai terhapus
 * (override) sehingga hilang dari daftar dan tidak dapat login —
 * pulih bila file users.js disunting atau override dibersihkan.
 */
export function hapusUser(email) {
  const e = String(email || '').trim().toLowerCase()
  if (!cariUser(e)) return { ok: false, pesan: 'Pengguna tidak ditemukan.' }
  if (apakahUserTambahan(e)) {
    const peta = bacaPeta(KUNCI_TAMBAHAN)
    delete peta[e]
    simpanPeta(KUNCI_TAMBAHAN, peta)
  } else {
    const peta = bacaPeta(KUNCI_HAPUS)
    peta[e] = true
    simpanPeta(KUNCI_HAPUS, peta)
  }
  void catatOperasi('users', 'delete', { email: e }, { entitasId: e })
  return { ok: true }
}

export function kataSandiEfektif(user) {
  const timpa = bacaPeta(KUNCI_SANDI)[String(user.email || '').toLowerCase()]
  return timpa !== undefined ? timpa : String(user.nidn)
}

/** Mengembalikan { ok, user, pesan } */
export function verifikasiLogin(email, password) {
  const e = String(email || '').trim().toLowerCase()
  const p = String(password || '').replace(/\s+/g, '')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
    return { ok: false, pesan: 'Username harus berupa alamat email yang valid.' }
  }
  const user = cariUser(e)
  if (!user) {
    return { ok: false, pesan: 'Email tidak terdaftar pada data pengguna. Pastikan email sesuai data SINTA / hubungi Tim Publikasi Ilmiah untuk pendaftaran akun.' }
  }
  if (user.statusAkun === 'nonaktif') {
    return { ok: false, pesan: 'Akun Anda sedang dinonaktifkan oleh Tim Publikasi Ilmiah. Silakan hubungi Tim Publikasi Ilmiah POLNES untuk pengaktifan kembali.' }
  }
  if (kataSandiEfektif(user).replace(/\s+/g, '') !== p) {
    return { ok: false, pesan: 'Password salah. Password bawaan adalah NIDN/NUPTK Anda (tanpa spasi), atau password baru bila sudah pernah diganti.' }
  }
  return { ok: true, user }
}

/** Simpan perubahan profil; mengembalikan user terbaru. */
export function perbaruiProfil(email, data) {
  const e = String(email || '').trim().toLowerCase()
  const peta = bacaPeta(KUNCI_PROFIL)
  const bersih = {}
  for (const f of FIELD_PROFIL) {
    if (data[f] !== undefined) bersih[f] = String(data[f]).trim()
  }
  peta[e] = { ...(peta[e] || {}), ...bersih }
  simpanPeta(KUNCI_PROFIL, peta)
  void catatOperasi('users', 'update', { email: e, ...bersih }, { entitasId: e })
  return cariUser(e)
}

/** Ganti password setelah memverifikasi password saat ini. */
export function gantiPassword(email, lama, baru, konfirmasi) {
  const user = cariUser(email)
  if (!user) return { ok: false, pesan: 'Pengguna tidak ditemukan.' }
  if (String(lama || '') !== kataSandiEfektif(user)) {
    return { ok: false, pesan: 'Password saat ini salah.' }
  }
  if (String(baru || '').length < 6) {
    return { ok: false, pesan: 'Password baru minimal 6 karakter.' }
  }
  if (String(baru) !== String(konfirmasi || '')) {
    return { ok: false, pesan: 'Konfirmasi password baru tidak sama.' }
  }
  if (String(baru) === String(lama)) {
    return { ok: false, pesan: 'Password baru harus berbeda dari password saat ini.' }
  }
  const peta = bacaPeta(KUNCI_SANDI)
  peta[String(email).trim().toLowerCase()] = String(baru)
  simpanPeta(KUNCI_SANDI, peta)
  return { ok: true, pesan: 'Password berhasil diperbarui. Gunakan password baru pada login berikutnya.' }
}

/** Kembalikan password ke bawaan (NIDN/NUPTK). */
export function resetPasswordKeNidn(email) {
  const peta = bacaPeta(KUNCI_SANDI)
  delete peta[String(email || '').trim().toLowerCase()]
  simpanPeta(KUNCI_SANDI, peta)
}

export function sudahGantiPassword(email) {
  return bacaPeta(KUNCI_SANDI)[String(email || '').trim().toLowerCase()] !== undefined
}

export function simpanSesi(user) {
  try { sessionStorage.setItem(KUNCI_SESI, JSON.stringify(user)) } catch (e) { /* abaikan */ }
}

export function userAktif() {
  try {
    const mentah = sessionStorage.getItem(KUNCI_SESI)
    return mentah ? JSON.parse(mentah) : null
  } catch (e) { return null }
}

export function logout() {
  try { sessionStorage.removeItem(KUNCI_SESI) } catch (e) { /* abaikan */ }
}
