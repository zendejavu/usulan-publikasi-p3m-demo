# Desain UI/UX — Portal Admin Pengelola Usulan Publikasi Ilmiah P3M POLNES

Konsep Principal Product Designer & SaaS Enterprise Architect (Linear /
Stripe Dashboard / Vercel), DITERAPKAN pada SPA "Form Usulan Publikasi -
P3M POLNES", 20 November 2026. Tema: **Structured Operational Clarity** —
kartu putih hairline 1px di atas canvas Cool Slate `#F1F5F9`, brand
Deep Academic Indigo `#1E3A8A`, warna semantik hanya pada status.

## Penyesuaian brif → aplikasi (jujur terhadap data yang ada)

| Brif | Penerapan |
|---|---|
| Fakultas/Unit | POLNES memakai **Jurusan** (10 jurusan resmi) — filter & kolom memakai Jurusan |
| Kategori Luaran (Scopus Q1–Q4, Sinta 1–6, Prosiding, Buku, HKI) | Mengikuti skema bantuan yang berlaku: **Jurnal–Penulis Artikel** (klaim Scopus Q1–Q4 / Sinta 1–6 dari field peringkat), **Jurnal–Pengelola OJS** (akreditasi), **Buku** (jenis buku), **Seminar/Prosiding** (tingkat). HKI tidak ada pada skema bantuan 2026 sehingga tidak dibuatkan filter kosong |
| Delta vs periode sebelumnya pada KPI | Tidak ada data historis periode — diganti **info turunan nyata**: antrean tertua, cakupan kategori, dan akumulasi estimasi insentif. Tidak ada angka perbandingan rekaan |
| Estimasi insentif KPI | Dijumlahkan HANYA dari plafon terverifikasi SK 046/2026 (Q1 45jt, Q2 40jt, Q3 20jt, Sinta 2–5, Buku Ajar 4jt, Monograf/Referensi 3jt, seminar = biaya pendaftaran yang dibayar). Q4/Sinta 1/Sinta 6/OJS tidak dijumlahkan karena plafonnya belum terverifikasi |
| Status "Sedang Diperiksa (In Review)" | Bukan status resmi baru: berupa **tanda kerja** pada record (`diperiksa.oleh/waktu`) yang muncul sebagai pil ungu di portal, terpasang saat workspace dibuka / aksi massal "Tugaskan ke saya", dan hilang otomatis saat keputusan disimpan |
| Embedded PDF viewer | Mode lokal aplikasi menyimpan **nama berkas**, bukan isi berkas. Panel kanan menampilkan tab berkas, identitas berkas terpilih, dan toolbar pratinjau dalam keadaan nonaktif berlabel jelas; pratinjau sungguhan aktif setelah penyimpanan berkas backend terhubung. Tidak ada pratinjau palsu |
| Menu Master brif (Skema Luaran, Periode Anggaran, Manajemen Verifikator) | Dipetakan ke yang berfungsi: **Users & Verifikator** (Master Users — peran verifikator diatur di sana), Jurusan, Prodi (Pengaturan Master), dan **Atur Waktu Submisi** (periode pengajuan). Skema luaran & plafon hidup di `skema.js` sesuai SK |
| Bulk "Tugaskan Reviewer" | Diwujudkan sebagai **Tandai Diperiksa oleh Saya** (penugasan ke akun yang login) karena belum ada daftar reviewer terpisah dari daftar user |

## 1. Alur Kerja UX Admin (end-to-end)

1. **Masuk & orientasi** — Admin/Ketua login → sidebar menampilkan
   Dashboard Overview, Semua Usulan (lencana = jumlah menunggu
   verifikasi), Antrean Verifikasi, Pengaturan Master, Atur Waktu
   Submisi, Rekap & Laporan.
2. **Membaca situasi (≤10 detik)** — 4 kartu KPI di Semua Usulan:
   total masuk, antrean menunggu (kartu beraksen amber + tanggal
   antrean tertua), perlu revisi, dan disetujui + akumulasi estimasi
   insentif. Mata langsung tahu beban hari ini.
3. **Menyaring antrean** — quick status tabs (dengan angka) untuk
   pemindaian cepat; pencarian nama/judul/DOI + filter Tahun, Jurusan,
   Kategori & Indeksasi untuk pertanyaan spesifik. Semua filter
   berkombinasi dan tabel menjawab "Menampilkan X dari Y".
4. **Pekerjaan massal ringan** — centang beberapa baris → floating
   bulk bar: tandai diperiksa oleh saya, ubah status massal, atau
   export CSV (untuk laporan di luar sistem).
5. **Memeriksa satu usulan** — tombol *Periksa / Verifikasi* (dari
   tabel atau dari Antrean Verifikasi) membuka **workspace
   split-screen**; usulan otomatis bertanda *Sedang Diperiksa · <nama
   admin>* agar tidak dikerjakan ganda.
6. **Verifikasi side-by-side** — panel kiri digulir: checklist cepat
   ditandai sambil membaca metadata key-value (DOI & tautan dapat
   diklik ke tab baru; posisi penulis & daftar penulis ditonjolkan),
   riwayat audit memastikan konteks revisi sebelumnya; panel kanan
   menampilkan berkas lampiran bertab. Pemisah panel digeser sesuai
   kebutuhan baca (32–68%).
7. **Keputusan tanpa meninggalkan layar** — footer lengket di panel
   kiri: chip catatan cepat mengisi komentar, lalu satu dari tiga
   tombol kontras — **Tolak** (outline merah, modal konfirmasi, catatan
   wajib), **Kembalikan untuk Revisi** (amber, catatan wajib), atau
   **Setujui & Verifikasi** (hijau solid, modal konfirmasi). Setelah
   setuju, workspace **otomatis lanjut ke antrean berikutnya**;
   navigasi ←/→ di header sticky memungkinkan pemrosesan beruntun
   tanpa kembali ke tabel.
8. **Jejak & transparansi** — setiap keputusan tercatat di riwayat
   record (waktu, pelaku, catatan), terlihat oleh pengusul pada
   timeline Beranda-nya; hasil verifikasi juga dapat dikirim sebagai
   bukti via WhatsApp dari menu Antrean Verifikasi.
9. **Ketua P3M** — membuka Semua Usulan untuk memantau, dan memberi
   persetujuan akhir pada workspace yang sama (tombol *Setujui (Ketua
   P3M)* / Tolak) untuk usulan berstatus diterima.

## 2. Wireframe Halaman 1 — Dashboard & Daftar Usulan

```
┌──────────────────────────────────────────────────────────────────┐
│ Semua Usulan                                                     │
│ Portal Admin P3M — pantau antrean, saring, lalu periksa …        │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────────┐ │
│ │TOTAL MASUK │ │MENUNGGU ⚠  │ │PERLU REVISI│ │DISUTUJUI       │ │
│ │342 Usulan  │ │28 Antrean  │ │19 Usulan   │ │… + estimasi Rp │ │
│ └────────────┘ └────────────┘ └────────────┘ └────────────────┘ │
│ [Semua 342][Menunggu 28][Perlu Revisi 19][Disetujui …][Ditolak …]│
│ [🔍 Cari nama/judul/DOI…][Tahun ▾][Jurusan ▾][Indeksasi ▾]      │
│ ┌──────────────────────────────────────────────────────────────┐ │
│ │☑│ Judul Karya & DOI      │ Pengusul │ Kategori │ Tgl │Status│ │
│ │☑│ Judul… DOI: 10.x/y     │ Nama     │ Jurnal   │     │(pil) │ │
│ │☐│ …                      │ …        │ Klaim Q1 │     │      │ │
│ └──────────────────────────────────────────────────────────────┘ │
│ Menampilkan X dari Y usulan · Z dipilih                          │
│        ╭──────────────────────────────────────────────╮          │
│        │ Z dipilih · Tandai Diperiksa · Ubah Status   │ (floating)│
│        │ Massal · Export CSV                          │          │
│        ╰──────────────────────────────────────────────╯          │
└──────────────────────────────────────────────────────────────────┘
```

## 3. Wireframe Halaman 2 — Split-Screen Verifikasi (45 : 55)

```
┌──────────────────────────────────────────────────────────────────┐
│ [← Daftar] Judul singkat… · No · Kategori  ( PIL STATUS )        │
│                              Antrean 3 dari 28 [← Prev][Next →]  │
├──────────────────────────────────┬┬──────────────────────────────┤
│ CHECKLIST VERIFIKASI CEPAT       ││ [1.Artikel][2.Bukti][3.…]    │
│ [✓] Nama & afiliasi sesuai       ││ [−][100%][+][Putar] [Hal 1/–]│
│ [✓] Validitas DOI                ││ ┌──────────────────────────┐ │
│ [ ] Kelengkapan LoA              ││ │        PRATINJAU         │ │
│ RINCIAN METADATA (key–value)     ││ │   nama-berkas.pdf        │ │
│  Judul ………                       ││ │   (identitas berkas;     │ │
│  Penulis ……… (Corresp. ditandai) ││ │    pratinjau aktif saat  │ │
│  DOI ……… [Cek DOI ↗][Sinta ↗]    ││ │    storage terhubung)    │ │
│ RIWAYAT AUDIT (timeline)         ││ └──────────────────────────┘ │
│ ├─ footer keputusan (sticky) ────┤│                              │
│ │ [+LoA tak terbaca][+DOI …]     ││                              │
│ │ [ Catatan verifikator……      ] ││                              │
│ │ [Tolak][Kembalikan][Setujui ✓] ││                              │
│ └────────────────────────────────┘│                              │
└──────────────────────────────────┴┴──────────────────────────────┘
        pemisah vertikal dapat digeser (32%–68%)
```

## 4. Sistem warna status (pil lembut)

| Status | Latar | Teks |
|---|---|---|
| Menunggu Verifikasi | `#DBEAFE` | `#1E40AF` |
| Sedang Diperiksa | `#F3E8FF` | `#6B21A8` |
| Perlu Revisi | `#FEF3C7` | `#92400E` |
| Disetujui | `#D1FAE5` | `#065F46` |
| Ditolak | `#FEE2E2` | `#991B1B` |
| Draft | `#E2E8F0` | `#475569` |

Canvas `#F1F5F9`, permukaan `#FFFFFF`, hairline `#E2E8F0`, aksi utama
indigo `#1E3A8A`; tombol keputusan memakai kontras penuh (merah
outline, amber solid, hijau emerald solid) karena merupakan titik
paling berisiko di seluruh portal.
