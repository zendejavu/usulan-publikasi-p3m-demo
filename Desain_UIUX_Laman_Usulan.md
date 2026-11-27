# Desain UI/UX — Laman Usulan (Wizard Formulir Usulan Bantuan Publikasi)

Dokumen konsep sekaligus catatan implementasi perbaikan laman usulan SPA
"Form Usulan Publikasi - P3M POLNES", 19 November 2026. Ditulis dari
sudut pandang Senior UI/UX Designer & Design System Architect (pola SaaS
B2B: Linear/Stripe/Notion) dan DITERAPKAN langsung pada aplikasi.

## Perbaikan data (berlaku di semua tab)

1. **Dua field dihapus permanen**: *Status Kepegawaian* dan *Tahun
   Pengajuan Bantuan* — dihapus dari skema (`FIELD_IDENTITAS`), dari data
   contoh (seed), dan dibersihkan dari payload saat draft lama disimpan /
   dikirim ulang, agar tidak ada data yatim yang terkirim.
2. **Identitas = profil users.js.** Tab 1 kini cermin persis halaman
   Update Profile: field yang sama, urutan yang sama, kontrol yang sama.
   Satu sumber kebenaran profil untuk seluruh aplikasi.

## Prinsip desain lintas tab

- **Satu tugas per tab**, judul langkah selalu terlihat: eyebrow
  "Langkah X dari 4 — <nama langkah>", judul H2, dan satu kalimat
  deskripsi tindakan. Pengguna selalu tahu *di mana* dan *harus apa*.
- **Progress yang jujur**: indikator langkah menandai selesai (✓) dan
  langkah selesai dapat diklik untuk kembali; langkah berikutnya tetap
  terkunci sampai validasi lolos (tidak ada jalan pintas melewati
  validasi).
- **Validasi di tempat**: error menempel pada field (border + pesan di
  bawah field), ringkasan kegagalan muncul sebagai toast merah kanan
  atas; keberhasilan selalu toast hijau. Tidak ada `alert()`.
- **Navigasi lengket (sticky)**: bar tombol Draft / Sebelumnya /
  Berikutnya / Kirim menempel di bawah kartu saat halaman digulir —
  tindakan utama tidak pernah hilang dari layar.
- **Token konsisten** dengan Users Directory: navy `#0b3c5d` (utama),
  teal `#0e7c7b` (aksen/eyebrow/status selesai), radius 10–12px, spasi
  kelipatan 4/8, teks muted untuk metadata.

## Tab 1 — Identitas Pengusul

**Tujuan UX:** nol pengetikan ulang. Identitas adalah data akun, bukan
data formulir.

- **Kartu profil** di paling atas: avatar inisial, nama, email, peran
  (Pengusul/Admin/Ketua), ID SINTA bila ada, dan tombol *Update Profile*
  yang membawa pengguna ke halaman profil. Pesan implisit: "ini data
  resmi Anda".
- **Urutan & kontrol identik Update Profile**: Nama Lengkap (teks) →
  Email (terkunci, disabled) → NIDN (terkunci, disabled) → NIP (teks) →
  Jurusan (select dari data master) → Program Studi (select berjenjang,
  nonaktif sampai jurusan dipilih) → Nomor HP (number) dengan pratinjau
  tujuan notifikasi `wa.me/62…` secara langsung.
- **Keadaan**: nilai lama yang tidak ada di daftar master tetap
  ditampilkan sebagai opsi agar data tidak hilang; perubahan jurusan
  mengosongkan prodi (mencegah pasangan jurusan–prodi yang tidak valid).
- **Validasi**: semua field wajib; format nomor HP 9–15 digit angka.

## Tab 2 — Kategori & Detail Publikasi

**Tujuan UX:** keputusan dulu, detail kemudian — dan berkas tidak
mencampur dengan isian teks.

- **Kartu kategori** (2 kolom): nama, deskripsi satu baris, dan plafon;
  kartu terpilih berborder navy + latar tint + `aria-pressed`. Plafon
  diulang sebagai info-box di bawah pilihan agar selalu terlihat saat
  mengisi detail.
- **Dua grup terpisah**: (a) *Detail* — field teks/select/radio dalam
  grid 2 kolom; (b) *Berkas Pendukung* — field unggahan dalam daftar
  satu kolom berkartu garis-putus (dashed) menyerupai dropzone, dengan
  keterangan format PDF maks. 10 MB dan tanda * untuk berkas wajib
  (Ketentuan No. 16 E/H/I terlihat dari label bantuannya).

## Tab 3 — Dokumen Umum

**Tujuan UX:** pengguna melihat *kelengkapan*, bukan sekadar formulir.

- **Kartu unduhan template** Surat Permohonan (PDF + DOCX) tetap di
  atas: alur "unduh → isi → tanda tangan → unggah" dibaca berurutan.
- **Checklist Kelengkapan** langsung di bawahnya: tiga baris berstatus
  hidup — Surat Permohonan (✓ + nama berkas / ○ belum diunggah),
  Pernyataan riwayat pengajuan, dan jumlah berkas pendukung kategori.
  Checklist membaca data yang sama dengan field di bawahnya, jadi status
  selalu sinkron tanpa langkah tambahan.

## Tab 4 — Pernyataan & Kirim

**Tujuan UX:** tinjau dulu, komitmen kemudian — pola review-and-submit.

- **Panel Ringkasan** tiga baris (Identitas; Kategori & Detail termasuk
  judul publikasi dan hitungan berkas; Dokumen Umum), masing-masing
  dengan tombol *Ubah* yang melompat ke tab terkait. Kesalahan ditemukan
  di sini, bukan setelah terkirim.
- **Kartu pernyataan** kebenaran data sebagai satu-satunya gerbang
  kirim; tombol Kirim nonaktif di luar periode submisi (dengan alasan
  pada banner), dan draft tetap dapat disimpan kapan pun.
- Penomoran bagian diperbaiki: tab ini kini "Bagian 4" (sebelumnya
  tertulis Bagian 5, sisa penghapusan Bagian Klaim).

## Konsistensi dengan Update Profile

Update Profile ditambah dua field baca-saja — **Peran / Hak Akses** dan
**ID Author SINTA** — sehingga seluruh atribut profil users.js (nama,
email, nidn, nip, jurusan, programStudi, nomorHp, peran, sintaId)
tampil di satu tempat dan identik dengan yang dipakai Tab 1.
