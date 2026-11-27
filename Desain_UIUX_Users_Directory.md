# Desain UI/UX — Users Directory (Master > Users, khusus Admin P3M)

Dokumen konsep desain sekaligus spesifikasi implementasi laman **Users**
pada SPA Form Usulan Publikasi P3M POLNES. Disusun dengan pendekatan
design system SaaS B2B modern (Linear/Stripe/Notion) dan **disesuaikan
dengan data & peran nyata aplikasi ini** — bukan template generik.

## Penyesuaian dari brief generik ke aplikasi ini

| Brief generik | Implementasi di aplikasi ini | Alasan |
|---|---|---|
| Role: Admin, Editor, Viewer | **Pengusul, Admin P3M, Ketua P3M** | Hak akses nyata aplikasi (field `peran` di users.js) |
| Status: Active, Pending, Suspended | **Aktif / Nonaktif** (Suspend = Nonaktif) | Dataset tidak mengenal Pending; Nonaktif benar-benar memblokir login |
| Filter Date Joined | Diganti **Status Password** (Default NIDN / Sudah diganti) | Tanggal bergabung tidak ada di dataset; status password justru actionable (untuk reset massal) |
| Kolom Last Login / Activity | Diganti **NIDN + Status Password** | Data aktivitas login tidak direkam aplikasi |
| Bulk: Change Role, Activate/Suspend, Export, Delete | Sama **+ Reset Password ke NIDN** (aksi khas aplikasi ini) | Reset password adalah tugas rutin Admin P3M |
| React + Tailwind + Lucide | **React + CSS design token proyek** (tanpa Tailwind) | Stack proyek yang berjalan; ikon memakai SVG inline |
| Grid 4 kolom desktop | `auto-fill minmax(228px, 1fr)` (2–3 kolom pada lebar konten aplikasi, 1 kolom mobile) | Lebar konten aplikasi ±700px setelah sidebar |

## 1. Struktur UX & User Flow

**Prinsip:** satu state bersama untuk dua tampilan. Pencarian, filter,
dan centang (selection) hidup di komponen yang sama, sehingga berpindah
Cards ⇄ Table tidak pernah menghilangkan konteks kerja Admin.

```
Masuk menu Master > Users (hanya peran admin; peran lain tidak
melihat menu ini sama sekali)
        │
        ▼
[Header] Users + badge "X pengguna aktif · Y total"      [+ Add User]
[Toolbar] Search (⌘K / /) · Filter Peran · Status · Password · [Cards|Table]
[Chips]   filter aktif tampil sebagai chip, bisa dihapus satu-satu / Clear all
        │
        ├─► Cards View: grid kartu (avatar+dot status, badge peran/status,
        │   footer password) — nyaman untuk memindai cepat & layar kecil.
        └─► Details View: tabel sticky-header — nyaman untuk membandingkan
            banyak pengguna sekaligus.
        │
   Centang ≥ 1 pengguna (di tampilan mana pun)
        ▼
[Floating Bulk Bar] muncul di bawah-tengah layar:
   "X users selected · Deselect all | [Peran▾] Change Role ·
    Activate · Suspend · Reset Password · Export CSV · Delete"
        │
        ├─► Delete selalu lewat modal konfirmasi (destruktif, merah).
        ├─► Reset Password massal lewat confirm dialog.
        └─► Selesai → selection dibersihkan, daftar disegarkan,
            pesan hasil tampil (info box).
```

Alur pendukung: **Add User** membuka modal (nama, email @polnes.ac.id,
NIDN 10 digit, peran) dengan validasi; user baru langsung dapat login.
**Kebab menu (⋯)** per pengguna: Edit Profil (modal lengkap termasuk
peran & status), Reset Password ke NIDN, Aktif/Nonaktifkan, Hapus.
**Empty state** tampil bila filter tidak menemukan hasil, lengkap
dengan tombol Reset Filters. **Loading state** berupa skeleton yang
mengikuti mode aktif (skeleton kartu / skeleton baris).

## 2. Design Token

**Warna semantik** (selaras tema aplikasi navy/teal):

| Token | Nilai | Pemakaian |
|---|---|---|
| `--navy` | `#0b3c5d` | Primer: judul, segmented aktif, border kartu terpilih, bulk bar |
| `--teal` | `#0e7c7b` | Aksen: tombol primer, link, fokus |
| `--bg` | `#f4f6f8` | Latar halaman & segmented control |
| `--card` | `#ffffff` | Permukaan kartu/tabel/modal |
| `--teks` | `#1c2733` | Teks utama |
| `--muted` | `#5b6b7a` | Teks sekunder (email, metadata) |
| `--border` | `#d7dee5` | Hairline borders |
| `--error` | `#b3261e` | Aksi destruktif (Delete) |
| Status Aktif | teks `#146c3c` / tint hijau 13% | Badge + dot hijau `#1e9e5a` |
| Status Nonaktif | teks `#9c2b2b` / tint merah 13% | Badge + dot merah `#d64545` |
| Peran Pengusul | teks `#0a5e5d` / tint teal 12% | Badge peran |
| Peran Admin | teks navy / tint navy 13% | Badge peran |
| Peran Ketua | teks `#7a5500` / tint amber 15% | Badge peran |

**Spasi:** kelipatan 4/8 — gap grid 18px, padding kartu 14–16px,
padding sel tabel 12×14px, tinggi baris tabel ≥ 56px.
**Radius:** 8px (kontrol kecil), 10px (input/toolbar), 12px (kartu/tabel),
14px (bulk bar/modal), 999px (badge/chip).
**Tipografi:** Segoe UI/system; judul halaman 24px/700 navy; nama
pengguna 15.5px/600 (kartu) & 14.5px (tabel); email & metadata
12.5–13px muted; header tabel 12.5px uppercase letterspaced.
**Aksesibilitas:** kontras teks ≥ WCAG AA (teks badge memakai varian
gelap dari warna semantik), fokus terlihat (outline teal 35%),
`aria-pressed` pada view switcher, `aria-label` pada checkbox &
tombol ikon, state indeterminate pada master checkbox.

## 3. Wireframe ASCII

### Cards View (Grid)

```
┌──────────────────────────────────────────────────────────────────┐
│ Users  [5 pengguna aktif · 5 total]                [+ Add User]  │
│ Direktori dan manajemen data pengguna … (khusus Admin P3M)       │
│ ┌──────────────────────────────┐ ┌──────────┐ ┌────────┐ ┌─────┐ │
│ │ 🔍 Cari nama, email, NIDN… / │ │Peran   ▾ │ │Status▾ │ │Cards│ │
│ └──────────────────────────────┘ └──────────┘ └────────┘ │Table│ │
│ Chips: [Peran: Admin P3M ×] [Status: Aktif ×]  Clear all         │
│ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐            │
│ │ ☑           ⋯ │ │ ☐           ⋯ │ │ ☐           ⋯ │            │
│ │  (AK)●        │ │  (AA)●        │ │  (PD)●        │            │
│ │ Arsan Kumala  │ │ Amiril Azizah │ │ Pengguna Demo │            │
│ │ arsan@polnes… │ │ amiril@polnes…│ │ demo@polnes…  │            │
│ │ [Admin][Aktif]│ │ [Ketua][Aktif]│ │[Pengusul][Akt]│            │
│ │ P3M POLNES    │ │ P3M POLNES    │ │ TI · D4 TRK   │            │
│ │ ───────────── │ │ ───────────── │ │ ───────────── │            │
│ │ Pw: Default   │ │ Pw: Default   │ │ Pw: Default   │            │
│ │    View Details│ │   View Details│ │   View Details│            │
│ └───────────────┘ └───────────────┘ └───────────────┘            │
│  Menampilkan 5 dari 5 pengguna · 1 terpilih                      │
└──────────────────────────────────────────────────────────────────┘
   Kartu terpilih: border navy + tint latar + ring halus.
```

### Details View (Table)

```
┌──────────────────────────────────────────────────────────────────┐
│ ☑ │ USER                  │ ROLE & JURUSAN     │ STATUS │ PW   │ │
│───┼───────────────────────┼────────────────────┼────────┼──────┤ │
│ ☑ │ (AK)● Arsan Kumala J. │ [Admin]            │ ● Aktif│ Def. │⋯│
│   │       arsan@polnes…   │ P3M POLNES         │        │      │  │
│   │       NIDN 0924…      │                    │        │      │  │
│ ☐ │ (AA)● Amiril Azizah   │ [Ketua]            │ ● Aktif│ Def. │⋯│
│   │       amiril@polnes…  │ P3M POLNES         │        │      │  │
│ ☐ │ (PD)● Pengguna Demo   │ [Pengusul] TI · D4 │ ● Aktif│ Def. │⋯│
└──────────────────────────────────────────────────────────────────┘
   Header sticky; baris ≥56px; hover = tint teal; terpilih = tint navy.
   Master checkbox: ✓ semua terpilih, – (indeterminate) sebagian.
```

### Floating Bulk Action Bar (muncul saat ≥1 terpilih)

```
        ╭──────────────────────────────────────────────────────╮
        │ 3 users selected · Deselect all │ [Peran ▾]        │
        │ [Change Role] [Activate] [Suspend] [Reset Password]│
        │ [Export CSV] [Delete]                              │
        ╰──────────────────────────────────────────────────────╯
              melayang di bawah-tengah, bayangan tinggi
```

## 4. Catatan implementasi

- File: `src/pages/MasterUsersPage.jsx` (dirombak total),
  `src/services/authService.js` (override peran/status, user tambahan,
  hapus, blokir login nonaktif), `src/index.css` (blok `.ud-*`).
- Semua perubahan Admin bersifat **override lokal** (localStorage)
  di atas dataset `users.js` — konsisten dengan mekanisme Update
  Profile/Password yang sudah ada; versi produksi memerlukan backend.
- Export CSV memakai data yang terpilih (bukan seluruh hasil filter),
  dengan kolom Nama, Email, NIDN, NIP, Peran, Jurusan, Prodi, No HP,
  Status Akun, Status Password.
