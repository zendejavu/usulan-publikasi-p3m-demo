# Design System v2 — SPA Form Usulan Publikasi P3M POLNES

Paket penyatuan tampilan (Prioritas 1–2 hasil audit UX), diterapkan
20 November 2026. Mengakhiri era "lima generasi desain": seluruh
halaman — pengusul, form wizard, Users Directory, Portal Admin —
kini berbicara dalam satu bahasa visual.

## 1. Satu palet induk (Prioritas 1a)

| Token | Nilai | Peran |
|---|---|---|
| `--navy` | `#1E3A8A` | Brand utama (Deep Academic Indigo): judul, tombol saat hover, item sidebar aktif, lencana merek |
| `--teal` | `#1E40AF` | Aksen primer (nama token lama dipertahankan sebagai alias indigo terang agar semua komponen lama otomatis bermigrasi): tombol primer, fokus, keadaan terpilih |
| `--bg` | `#F1F5F9` | Canvas Cool Slate |
| `--card` | `#FFFFFF` | Permukaan kartu |
| `--teks` | `#0F172A` | Teks utama |
| `--muted` | `#64748B` | Teks sekunder |
| `--border` | `#E2E8F0` | Hairline |
| `--error` | `#DC2626` | Kesalahan |
| `--sukses` | `#059669` | Keberhasilan (toast, status diterima) |

- Warna navy `#0B3C5D` dan teal `#0E7C7B` lama **pensiun total** —
  0 kemunculan tersisa di stylesheet, termasuk semua tint rgba-nya
  (tint teal → tint indigo, bayangan navy → bayangan slate).
- Warna status disatukan dengan pil Portal Admin di semua halaman:
  Menunggu `#DBEAFE/#1E40AF`, Sedang Diperiksa `#F3E8FF/#6B21A8`,
  Perlu Revisi `#FEF3C7/#92400E`, Diterima `#D1FAE5/#065F46`,
  Ditolak `#FEE2E2/#991B1B`, Draft `#E2E8F0/#475569`.
- Pengecualian semantik yang disengaja: hijau WhatsApp pada tombol
  bukti verifikasi WA (warna merek WhatsApp) dan hijau toast berhasil.

## 2. Tipografi (Prioritas 1b)

- Font tunggal: **Plus Jakarta Sans** (400/500/600/700/800) dimuat
  dari Google Fonts dengan `display=swap`; fallback Segoe UI/system.
- H1 berbobot 800 dengan letter-spacing −0,01em; H2 700; teks isi
  mengikuti ukuran komponen yang ada (13–15px) di atas font baru.
- Antialiasing diaktifkan global.

## 3. Skala bentuk & ruang (Prioritas 1c)

- Token baru: `--radius: 12px` (kartu), `--radius-kontrol: 8px`
  (input/tombol), `--bayang-kartu` (satu gaya bayangan hairline
  untuk semua kartu), `--lebar: 1200px`.
- Fokus keyboard global: `:focus-visible` bercincin indigo 2px —
  berlaku konsisten di semua halaman.

## 4. Layout satu lebar (Prioritas 2a)

- Kontainer & header kini **1200px** untuk semua halaman standar
  (sebelumnya 960px). Hanya workspace split-screen Periksa yang
  memakai lebar khusus 1440px karena sifat pekerjaannya.
- Tidak ada lagi lompatan lebar antarhalaman.

## 5. Header institusional (Prioritas 2b)

- Header berubah dari blok navy gelap menjadi **permukaan putih
  hairline**: lencana "P3M" indigo solid, wordmark POLNES +
  "Politeknik Negeri Samarinda", judul sistem sebagai teks sekunder,
  dan chip pengguna berpermukaan slate terang. Kesan: SaaS modern
  institusional, menyatu dengan canvas.

## 6. Login split-panel (Prioritas 2c)

- Panel kiri (gradasi indigo): hierarki merek POLNES → P3M → nama
  sistem, dasar SK, tiga poin layanan (cakupan kategori, transparansi
  status, PDF Surat Pernyataan otomatis), dan catatan keamanan akun.
- Panel kanan: formulir masuk yang sama (logika tidak berubah).
- Di layar ≤820px panel menjadi banner atas — tetap satu kolom rapi.
- `index.html`: meta description, theme-color `#1E3A8A`, preconnect
  font.

## Yang sengaja belum dikerjakan (Prioritas 3–4 audit)

Ikon sidebar, penataan ulang kontrol radio/checkbox & input file
global, skeleton loading di luar Users Directory, empty state
seragam, dan gaya cetak Rekap — dicatat sebagai paket lanjutan agar
DS v2 ini tetap satu perubahan yang terukur.
