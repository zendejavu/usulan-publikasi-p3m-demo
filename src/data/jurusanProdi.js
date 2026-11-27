// Daftar Jurusan dan Program Studi Politeknik Negeri Samarinda.
// Sumber resmi: laman utama polnes.ac.id (POLNES memiliki 28 Program
// Studi yang tergabung dalam 10 Jurusan) dan daftar Program Studi pada
// siakad.polnes.ac.id/spmbfront/program-studi (diakses 19 Nov 2026).
// Label prodi memakai format siakad: "<Jenjang> - <Nama Prodi>".

export const JURUSAN_PRODI = [
  {
    jurusan: 'Teknik Sipil',
    prodi: [
      'D4 - Teknologi Rekayasa Konstruksi Bangunan Gedung',
      'D4 - Teknologi Rekayasa Konstruksi Bangunan Air',
      'D4 - Rekayasa Jalan dan Jembatan',
      'S2 Terapan - Rekayasa Perawatan dan Restorasi Jembatan',
    ],
  },
  {
    jurusan: 'Teknik Mesin',
    prodi: [
      'D3 - Teknik Alat Berat',
      'D3 - Perawatan dan Perbaikan Mesin',
      'D4 - Teknik Mesin Produksi dan Perawatan',
    ],
  },
  {
    jurusan: 'Teknik Elektro',
    prodi: [
      'D3 - Teknik Listrik',
      'D4 - Teknik Listrik',
    ],
  },
  {
    jurusan: 'Teknik Kimia',
    prodi: [
      'D3 - Petro dan Oleo Kimia',
      'D4 - Teknologi Kimia Industri',
    ],
  },
  {
    jurusan: 'Teknologi Informasi',
    prodi: [
      'D3 - Teknik Informatika',
      'D3 - Teknik Komputer',
      'D4 - Teknologi Rekayasa Komputer',
      'D4 - Teknik Informatika Multimedia',
    ],
  },
  {
    jurusan: 'Akuntansi',
    prodi: [
      'D3 - Akuntansi',
      'D4 - Akuntansi Manajerial',
      'D4 - Keuangan dan Perbankan',
    ],
  },
  {
    jurusan: 'Administrasi Bisnis',
    prodi: [
      'D4 - Manajemen Pemasaran',
      'D4 - Bisnis Digital',
      'S2 Terapan - Pemasaran, Inovasi, dan Teknologi',
    ],
  },
  {
    jurusan: 'Pariwisata',
    prodi: [
      'D3 - Pariwisata',
      'D4 - Usaha Perjalanan Wisata',
    ],
  },
  {
    jurusan: 'Kemaritiman',
    prodi: [
      'D3 - Nautika',
      'D3 - Teknika',
      'D3 - Ketatalaksanaan Pelayaran Niaga dan Kepelabuhan',
    ],
  },
  {
    jurusan: 'Desain',
    prodi: [
      'D4 - Arsitektur Bangunan Gedung',
      'D4 - Desain Produk Kayu dan Serat',
    ],
  },
]

export const DAFTAR_JURUSAN = JURUSAN_PRODI.map((j) => j.jurusan)

export function prodiDariJurusan(jurusan) {
  const j = JURUSAN_PRODI.find((x) => x.jurusan === jurusan)
  return j ? j.prodi : []
}

/** Samakan nilai tersimpan (mis. tanpa awalan jenjang) dengan label resmi. */
export function samakanProdi(jurusan, nilai) {
  if (!nilai) return ''
  const daftar = prodiDariJurusan(jurusan)
  if (daftar.includes(nilai)) return nilai
  const cocok = daftar.find((p) => p.endsWith(nilai) || nilai.endsWith(p.replace(/^[^ ]+ - /, '')))
  return cocok || nilai
}
