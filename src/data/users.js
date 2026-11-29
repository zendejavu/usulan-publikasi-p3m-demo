// Dataset pengguna untuk Login SPA P3M POLNES.
// Username login  = field `email`  (email terdaftar; utamanya
//                   email institusi @polnes.ac.id, namun pengusul hasil
//                   impor Google Form dapat memakai email lain)
// Password login  = field `nidn`   (NIDN dosen, sesuai ketentuan P3M)
// Hak akses       = field `peran`  ('pengusul' | 'admin' | 'ketua';
//                   bila kosong dianggap 'pengusul')
// Multi-peran     = field `peranList` (opsional): seluruh hak akses yang
//                   dimiliki akun; `peran` adalah peran awal saat login.
//                   Akun dengan >1 peran dapat berpindah peran melalui
//                   tombol dropdown hak akses di topbar aplikasi.
//
// SUMBER DATA: hasil scraping halaman SINTA Author Verification
// https://sinta.kemdiktisaintek.go.id/authorverification/author/all
// menggunakan script `scripts/scrape-sinta-authors.mjs` (memerlukan
// sesi login verifikator SINTA yang sah - halaman tersebut tidak publik).
// Perbarui file ini dengan menjalankan script tersebut, atau sunting
// manual mengikuti format di bawah.
//
// CATATAN KEAMANAN: password bawaan berupa NIDN bersifat rahasia
// terbatas; pada versi produksi, ganti mekanisme ini dengan autentikasi
// sisi server (backend) dan izinkan pengguna mengganti password.

export const USERS = [
  {
    nama: 'Pengguna Demo P3M',
    email: 'demo@polnes.ac.id',
    nidn: '1234567890',
    nip: '',
    jurusan: 'Teknologi Informasi',
    programStudi: 'D4 - Teknologi Rekayasa Komputer',
    sintaId: '',
    nomorHp: '',
    peran: 'pengusul',
    demo: true,
  },
  {
    nama: 'Tim Publikasi Ilmiah (Demo)',
    email: 'admin@polnes.ac.id',
    nidn: '0987654321',
    nip: '',
    jurusan: 'P3M POLNES',
    programStudi: 'P3M POLNES',
    sintaId: '',
    nomorHp: '',
    peran: 'admin',
    peranList: ['admin', 'pengusul'],
    demo: true,
  },
  {
    nama: 'Ketua P3M (Demo)',
    email: 'ketua@polnes.ac.id',
    nidn: '1122334455',
    nip: '',
    jurusan: 'P3M POLNES',
    programStudi: 'P3M POLNES',
    sintaId: '',
    nomorHp: '',
    peran: 'ketua',
    demo: true,
  },
]
