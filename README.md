# TERBIT — Form Usulan Publikasi P3M POLNES (VERSI DEMO PUBLIK)

> **Repositori demo publik.** Seluruh akun dan data pada versi ini adalah
> CONTOH fiktif untuk keperluan demonstrasi dan pengujian tampilan.
> Versi kerja resmi P3M POLNES tersimpan pada repositori privat terpisah.

**Situs demo (GitHub Pages):** https://zendejavu.github.io/usulan-publikasi-p3m-demo/

## Akun Demo (username / kata sandi)

| Hak Akses | Username | Kata Sandi |
|---|---|---|
| Pengusul | demo@polnes.ac.id | 1234567890 |
| Admin P3M (juga dapat berpindah ke Pengusul) | admin@polnes.ac.id | 0987654321 |
| Ketua P3M | ketua@polnes.ac.id | 1122334455 |

Catatan: aplikasi demo ini berjalan sepenuhnya di peramban (data tersimpan
di localStorage peramban masing-masing pengunjung), sehingga data antar
pengunjung tidak saling terhubung.

---

# Form Usulan Publikasi - P3M POLNES (UI Web SPA React)

UI Web SPA **ringan** untuk Formulir Usulan Bantuan Publikasi Ilmiah
P3M Politeknik Negeri Samarinda, dibangun dengan **Vite + React** tanpa
library router/state tambahan. Isi form diselaraskan dengan Google Form
"Formulir Usulan Bantuan Publikasi Ilmiah - P3M POLNES" dan SRS Sistem
Usulan Bantuan Publikasi Ilmiah (SK Bantuan Publikasi No. 046/PL7/PI/2026).

## Cara Menjalankan

Syarat: Node.js 18+ (disarankan 20+).

```bash
npm install     # pasang dependensi (sekali saja)
npm run dev     # mode pengembangan -> http://localhost:5173
npm run build   # build produksi ke folder dist/
npm run preview # pratinjau hasil build
```

## Struktur Folder

```
.
├── index.html                  # Entry HTML SPA
├── package.json                # Dependensi & script npm
├── vite.config.js              # Konfigurasi Vite
├── scripts/
│   └── scrape-sinta-authors.mjs # Scraper data author SINTA -> src/data/users.js
├── public/
│   ├── favicon.svg
│   └── templates/
└── src/
    ├── main.jsx                # Entry React
    ├── App.jsx                 # Kerangka SPA (header, ganti tampilan via state)
    ├── index.css               # Seluruh gaya (tema navy/teal, responsif)
    ├── data/
    │   ├── skema.js            # Definisi kategori, plafon, dan semua field form
    │   ├── suratPernyataan.js  # Penyusun isi Surat Pernyataan per kategori dari data usulan
    │   ├── users.js            # Dataset pengguna login (email POLNES + NIDN + peran) dari scraping SINTA
    │   ├── akses.js            # Definisi peran, menu sidebar per peran, dan status usulan
    │   └── jurusanProdi.js     # Daftar resmi 10 jurusan & 28 prodi POLNES (polnes.ac.id)
    ├── components/
    │   ├── Sidebar.jsx         # Sidebar menu sesuai hak akses + submenu Master + lencana jumlah
    │   ├── TimelineProses.jsx  # Diagram tahap flowchart + riwayat waktu usulan (Beranda)
    │   ├── StatusBadge.jsx     # Lencana status usulan
    │   ├── Header.jsx          # Kop P3M POLNES
    │   ├── ProgressSteps.jsx   # Indikator 4 langkah
    │   └── FieldInput.jsx      # Renderer field: text/textarea/select/radio/date/file
    ├── pages/
    │   ├── LoginPage.jsx       # Halaman login (username email POLNES, password NIDN)
    │   ├── BerandaPage.jsx     # Beranda: kartu status (Draft/Diperbaiki/Diterima/Ditolak) + usulan terbaru
    │   ├── UsulanSayaPage.jsx  # Daftar usulan pengusul: lanjutkan draft, perbaiki, unduh PDF
    │   ├── VerifikasiPage.jsx  # Admin P3M: tetapkan status + catatan verifikasi
    │   ├── PersetujuanPage.jsx # Ketua P3M: setujui/tolak usulan yang diterima Admin
    │   ├── MasterUsersPage.jsx # Master Users: edit profil semua user + reset password ke NIDN
    │   ├── MasterJurusanPage.jsx # Master Jurusan: ubah nama jurusan
    │   ├── MasterProdiPage.jsx   # Master Prodi: ubah nama program studi
    │   ├── AturWaktuPage.jsx     # Admin: atur periode/batas waktu submisi pengusul
    │   ├── RekapPage.jsx       # Admin/Ketua: rekap per status & kategori
    │   ├── UpdateProfilePage.jsx  # Update Profile (dari dropdown Top Bar)
    │   ├── UpdatePasswordPage.jsx # Update Password (dari dropdown Top Bar)
    │   ├── FormUsulanPage.jsx  # Wizard 4 langkah (identitas -> kategori dinamis -> dokumen umum -> pernyataan)
    │   └── SuksesPage.jsx      # Bukti terkirim + nomor registrasi + langkah berikutnya
    ├── services/
    │   ├── authService.js      # Verifikasi login, sesi, override profil & password
    │   ├── usulanService.js    # Data usulan: draft, kirim, ubah status, persetujuan, riwayat (API / lokal)
    │   └── masterService.js    # Data master jurusan/prodi (dapat diedit) + pengaturan waktu submisi
    └── utils/
        ├── format.js           # Format Rupiah & tanggal Indonesia
        ├── generateSuratPdf.js # Generator PDF Surat Pernyataan + ID Dokumen berkode QR (jsPDF)
        └── whatsapp.js         # Normalisasi nomor WA (+62), pesan & tautan wa.me bukti verifikasi
```

## Login Pengguna

Aplikasi dibuka dengan **halaman login**:

- **Username** = email institusi POLNES (`@polnes.ac.id`)
- **Password** = **NIDN** pengguna

Dataset pengguna tersimpan di `src/data/users.js` dan bersumber dari
halaman **SINTA Author Verification**
(https://sinta.kemdiktisaintek.go.id/authorverification/author/all).
Halaman tersebut **tidak publik** - ia memerlukan login verifikator
SINTA. Perbarui dataset dengan script scraper (memakai sesi/akun
verifikator Anda sendiri, kredensial dibaca dari environment variable
dan tidak disimpan):

```bash
# Cara 1: cookie sesi dari peramban yang sudah login sebagai verifikator
SINTA_COOKIE="..." node scripts/scrape-sinta-authors.mjs

# Cara 2: login formulir dengan akun verifikator Anda
SINTA_USERNAME="..." SINTA_PASSWORD="..." node scripts/scrape-sinta-authors.mjs
```

Setelah login, identitas pada langkah 1 form terisi otomatis dari akun
(nama, NIP, NIDN, email, jurusan, program studi). Nama pengguna pada
Top Bar adalah **Dropdown Menu** berisi **Update Profile**,
**Update Password**, dan **Logout**.

## Update Profile & Update Password

- **Update Profile**: mengubah nama, NIP, jurusan, program studi, dan
  nomor HP. Email (username) dan NIDN tidak dapat diubah. **Jurusan dan
  Program Studi berupa select** sesuai daftar resmi POLNES pada
  polnes.ac.id - 10 jurusan dan 28 program studi (sumber daftar prodi:
  siakad.polnes.ac.id) - dan pilihan prodi menyesuaikan jurusan yang
  dipilih. **Nomor Telepon/HP berupa input number** dan menjadi nomor
  tujuan notifikasi WhatsApp. Perubahan
  disimpan sebagai override lokal (localStorage) di atas dataset
  `users.js` dan langsung tercermin pada kop, sidebar, dan isian
  identitas form.
- **Update Password**: password bawaan adalah NIDN. Pengguna dapat
  menggantinya (memerlukan password saat ini, minimal 6 karakter,
  dengan konfirmasi); setelah diganti, password baru yang berlaku
  untuk login dan NIDN tidak lagi dipakai sampai pengguna menekan
  **Reset ke NIDN** pada halaman yang sama.

## Notifikasi WhatsApp (Transparansi Verifikasi)

Setiap hasil verifikasi Admin P3M dapat dikirim ke WhatsApp pengusul
sebagai bukti transparansi proses usulan: setelah Admin menekan
**Simpan Verifikasi**, muncul tombol **Kirim Bukti Verifikasi via
WhatsApp ke Pengusul** yang membuka tautan `wa.me/<62 + nomor HP
pengusul>` dengan pesan bukti terisi otomatis (nomor registrasi,
kategori, judul, hasil verifikasi, catatan Admin, tanggal, dan nama
Admin). Admin menekan Kirim di WhatsApp untuk menyelesaikannya.
Nomor tujuan diambil dari field Nomor HP/WhatsApp pada usulan
(dinormalisasi ke kode negara Indonesia +62 oleh
`src/utils/whatsapp.js`). Pengiriman yang sepenuhnya otomatis tanpa
klik memerlukan integrasi WhatsApp Business API.

## Hak Akses & Sidebar

Setelah login, aplikasi memakai **sidebar** dengan menu yang berbeda
untuk tiap hak akses (field `peran` pada dataset pengguna; pengguna
hasil scraping otomatis berperan Pengusul):

| Hak Akses | Menu Sidebar |
| --- | --- |
| Pengusul | Beranda, Usulan Baru, Usulan Saya |
| Admin P3M | Beranda, Verifikasi Usulan, Master (Users, Jurusan, Prodi), Atur Waktu Submisi, Rekapitulasi |
| Ketua P3M | Beranda, Persetujuan, Rekapitulasi |

Menu Verifikasi (Admin) dan Persetujuan (Ketua) menampilkan lencana
jumlah usulan yang menunggu tindakan.

## Menu Master (Admin P3M)

Submenu **Master** pada sidebar Admin berisi:

- **Users** - Admin mengedit profil semua pengguna terdaftar (nama,
  NIP, jurusan, program studi, nomor HP) dan **me-reset password**
  pengguna mana pun kembali ke setelan default, yaitu **NIDN**.
- **Jurusan** - hanya mengubah nama jurusan.
- **Prodi** - hanya mengubah nama program studi.

Data master jurusan/prodi disimpan lokal (localStorage, nilai awal
daftar resmi POLNES) melalui `src/services/masterService.js`, dan
perubahan nama langsung berlaku pada select di Update Profile dan
Master Users. Halaman Data Pengguna lama digantikan oleh Master Users.

## Atur Waktu Submisi (Admin P3M)

Admin mengatur periode submisi (tanggal mulai dan tanggal terakhir,
dapat dinonaktifkan). Di luar periode, pengusul **tidak dapat menekan
Kirim Usulan** - form menampilkan pemberitahuan dan tombol dinonaktifkan,
tetapi draft tetap dapat disimpan. Periode yang aktif juga tampil
sebagai informasi pada Beranda pengusul.

## Timeline pada Beranda

Beranda kini memiliki section **Timeline & Transparansi Proses**:
diagram tahap sesuai flowchart P3M (Pengajuan -> Verifikasi Admin ->
Perbaikan bila diminta -> Persetujuan Ketua -> Penerbitan SK Direktur
-> Proses Keuangan & Pencairan) dengan tahap berjalan yang ditandai,
serta **riwayat waktu** usulan terakhir (setiap perubahan status
tercatat: waktu, pelaku, dan catatan) dari pengajuan hingga
diterima/ditolak.

**Beranda** menampilkan kartu jumlah usulan per status: **Draft**,
**Menunggu Verifikasi**, **Usulan Diperbaiki**, **Usulan Diterima**,
dan **Usulan Ditolak**, plus daftar usulan terbaru. Pengusul melihat
usulannya sendiri; Admin/Ketua melihat seluruh usulan (draft milik
pengusul tidak ditampilkan ke peran lain).

Alur status: pengusul menyimpan **Draft** (tombol "Simpan sebagai
Draft" pada form) atau langsung mengirim (status Menunggu Verifikasi)
-> Admin memverifikasi menjadi **Diterima / Diperbaiki / Ditolak**
dengan catatan -> usulan **Diterima** disetujui Ketua P3M (lencana
"Disetujui Ketua P3M") untuk diproses ke SK. Usulan berstatus
Diperbaiki dapat diedit dan dikirim ulang oleh pengusul dari menu
Usulan Saya. Pada mode lokal, data usulan tersimpan di localStorage
dan diawali 7 data contoh berlabel "(Contoh)".

Akun demo per peran: Pengusul `demo@polnes.ac.id` / `1234567890`,
Admin P3M `admin@polnes.ac.id` / `0987654321`, Ketua P3M
`ketua@polnes.ac.id` / `1122334455`.

Catatan keamanan: password bawaan berupa NIDN hanya layak untuk tahap
pengembangan. Pada produksi, verifikasi kredensial harus dilakukan di
server (lihat `VITE_API_URL`) dan pengguna harus dapat mengganti
password-nya.

## Alur Form (sesuai Bagian pada Google Form)

1. **Identitas Pengusul** - email wajib `@polnes.ac.id`.
2. **Kategori & Detail Publikasi** - memilih kategori pada Bagian 2 akan
   menampilkan section detail yang sesuai secara otomatis
   (Jurnal / Pengelola OJS / Buku / Seminar), lengkap dengan field
   Surat Pernyataan (lembaga pengindeks, cakupan bidang ilmu, ISBN
   prosiding, penulis pertama, dll.).
3. **Dokumen Umum** - unduh template Surat Permohonan Bantuan (PDF/DOCX)
   dari kartu unduhan pada langkah ini, isi dan tandatangani, lalu unggah
   bersama riwayat pengajuan. (Bagian Data Klaim & Pencairan telah dihapus
   dari form ini.)
4. **Pernyataan & Kirim** - pernyataan kebenaran data, lalu kirim.
   Setelah terkirim, halaman sukses menampilkan **1 file PDF Surat
   Pernyataan Bantuan Publikasi Ilmiah 2026** yang terisi otomatis dari
   data pengusul sesuai kategorinya (mengikuti template Jurnal/Buku/
   Seminar), disertai **ID Dokumen** unik (format
   `SPB-P3M-2026-<KATEGORI>-<KODE>`) dan **kode QR** verifikasi pada
   bagian bawah surat - pindai QR untuk memeriksa ID dokumen tersebut.
   PDF dibuat langsung di peramban (jsPDF + qrcode-generator).

## Menghubungkan ke Backend

Secara bawaan aplikasi berjalan dalam **mode lokal**: data tersimpan di
`localStorage` browser dan nomor registrasi dibuat otomatis (untuk uji UI).

Untuk produksi, buat file `.env.local`:

```
VITE_API_URL=https://script.google.com/macros/s/<ID>/exec
```

isi dengan URL Web App Google Apps Script (mis. endpoint yang meneruskan
data ke Google Form/Sheet dan memicu generator PDF Surat Pernyataan
`generatorPdfSuratPernyataan.gs`), atau URL API backend P3M lainnya.
`src/services/usulanService.js` akan otomatis POST JSON ke URL tersebut.

## Catatan

- Folder `node_modules/` dan `dist/` tidak ikut diunggah ke Drive;
  jalankan `npm install` setelah mengunduh folder ini.
- Plafon bantuan pada `src/data/skema.js` adalah nilai terverifikasi
  SK 2026 (Q4, Sinta 1, dan Sinta 6 belum terverifikasi nominalnya).
