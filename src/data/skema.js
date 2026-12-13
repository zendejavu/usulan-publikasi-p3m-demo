// Definisi skema form - diselaraskan dengan Google Form & SRS
// Sistem Usulan Bantuan Publikasi Ilmiah P3M POLNES (SK No. 046/PL7/PI/2026).
// type: text | textarea | select | penulis | date | file | number

export const KATEGORI = [
  {
    id: 'jurnal',
    label: 'Jurnal - Penulis Artikel',
    deskripsi: 'Bantuan publikasi artikel pada jurnal nasional terakreditasi / internasional bereputasi.',
    plafon: 'Scopus Q1 Rp45.000.000 - Q2 Rp40.000.000 - Q3 Rp20.000.000 - Q4 Rp15.000.000 - Sinta 1 Rp10.000.000 - Sinta 2 Rp8.000.000 - Sinta 3 Rp3.500.000 - Sinta 4 Rp2.000.000 - Sinta 5 Rp1.500.000 - Sinta 6 Rp1.500.000',
  },
  {
    id: 'ojs',
    label: 'Jurnal - Pengelola OJS',
    deskripsi: 'Bantuan pengelolaan jurnal internal POLNES, per terbitan (volume/nomor).',
    plafon: 'Bantuan Penerbitan Jurnal Polnes Rp3.500.000 - Bantuan Penerbitan Jurnal Polnes Terakreditasi Rp6.500.000 per terbitan (penentu nominal ditetapkan P3M)',
  },
  {
    id: 'buku',
    label: 'Buku',
    deskripsi: 'Bantuan penerbitan Buku Ajar, Buku Monograf, atau Buku Referensi tahun 2026.',
    plafon: 'Buku Ajar Rp4.000.000 - Monograf Rp3.000.000 - Referensi Rp3.000.000',
  },
  {
    id: 'seminar',
    label: 'Seminar / Prosiding',
    deskripsi: 'Bantuan registrasi seminar nasional / konferensi internasional (reimbursement).',
    plafon: 'Reimbursement sesuai bukti bayar resmi (teramati Rp350.000-Rp4.500.000)',
  },
]

// Identitas pengusul SELARAS dengan profil akun (src/data/users.js) dan
// halaman Update Profile: field yang sama, urutan yang sama, kontrol yang
// sama. Email & NIDN terkunci dari akun; Jurusan/Prodi berupa select
// berjenjang dari data master; Nomor HP berupa input number.
// Kunci data `namaLengkap` pada record usulan dipetakan 1:1 dari profil
// `nama`. (Status Kepegawaian & Tahun Pengajuan Bantuan dihapus per
// perbaikan 19 Nov 2026.)
export const FIELD_IDENTITAS = [
  { name: 'namaLengkap', label: 'Nama Lengkap (dengan gelar)', type: 'text', required: true },
  { name: 'email', label: 'Email (Username - tidak dapat diubah)', type: 'text', required: true, terkunci: true },
  { name: 'nidn', label: 'NIDN/NUPTK (tidak dapat diubah)', type: 'text', required: true, terkunci: true },
  { name: 'nip', label: 'NIP', type: 'text', required: true },
  { name: 'jurusan', label: 'Jurusan', type: 'select', required: true },
  { name: 'programStudi', label: 'Program Studi', type: 'select', required: true },
  { name: 'nomorHp', label: 'Nomor Telepon / HP', type: 'number', required: true, help: 'Nomor telepon aktif yang dapat dihubungi Tim Publikasi Ilmiah. Perubahan status usulan dapat dipantau melalui notifikasi dan menu Usulan Saya di aplikasi ini. Contoh: 081234567890' },
]

// Kebijakan mode bukti dukung per field berkas (atribut opsional
// modeBukti pada definisi field di bawah ini):
//   'keduanya' (bawaan) — pengusul bebas memilih Unggah Berkas atau
//     Tautan/URL pada FieldInput.
//   'file' — field hanya menerima unggahan berkas.
//   'link' — field hanya menerima tautan/URL.
// Tambahkan modeBukti bila kebijakan P3M mewajibkan format tertentu
// untuk dokumen tertentu (mis. bukti bayar wajib unggahan). Nilai
// tersimpan tetap string pada data[namaField], ditambah penanda
// data[namaField + '_mode'] = 'file' | 'link' (kompatibel mundur).
export const FIELD_PER_KATEGORI = {
  jurnal: [
    { name: 'judulArtikel', label: 'Judul Artikel', type: 'text', required: true },
    { name: 'namaJurnal', label: 'Nama Jurnal', type: 'text', required: true },
    { name: 'penerbitJurnal', label: 'Penerbit / Publisher Jurnal', type: 'text' },
    { name: 'peringkatJurnal', label: 'Klasifikasi / Peringkat Jurnal Saat Artikel Terbit', type: 'select', required: true, options: ['Jurnal Internasional Bereputasi Scopus Q1', 'Jurnal Internasional Bereputasi Scopus Q2', 'Jurnal Internasional Bereputasi Scopus Q3', 'Jurnal Internasional Bereputasi Scopus Q4', 'Jurnal Internasional Terindeks DOAJ / Bereputasi Lainnya', 'Jurnal Nasional Terakreditasi Sinta 1', 'Jurnal Nasional Terakreditasi Sinta 2', 'Jurnal Nasional Terakreditasi Sinta 3', 'Jurnal Nasional Terakreditasi Sinta 4', 'Jurnal Nasional Terakreditasi Sinta 5', 'Jurnal Nasional Terakreditasi Sinta 6'] },
    { name: 'volumeNomorHalaman', label: 'Volume, Nomor, dan Halaman Artikel', type: 'text', placeholder: 'Vol. 10, No. 2, hlm. 101-112' },
    { name: 'issn', label: 'ISSN / e-ISSN Jurnal', type: 'text', required: true },
    { name: 'doi', label: 'DOI Artikel', type: 'text', required: true, help: 'DOI wajib sudah aktif - Ketentuan No. 16 Bagian (E).' },
    { name: 'tautanArtikel', label: 'Tautan Artikel di Laman Jurnal / SINTA / Scopus', type: 'text', required: true },
    { name: 'tanggalTerbit', label: 'Tanggal Terbit Artikel', type: 'date', required: true },
    { name: 'posisiPenulis', label: 'Posisi Anda pada Artikel Ini', type: 'select', required: true, options: ['Penulis Pertama', 'Corresponding Author', 'Penulis Pertama dan Corresponding Author', 'Anggota Penulis'] },
    { name: 'namaSeluruhPenulis', label: 'Nama Seluruh Penulis Artikel (sesuai urutan di artikel)', type: 'penulis', required: true, help: 'Klik kolom ini untuk memilih penulis dari daftar user SINTA, atau menambahkan nama secara manual bila tidak ditemukan.' },
    { name: 'lembagaPengindeks', label: 'Lembaga Pengindeks', type: 'text', required: true, placeholder: 'Contoh: SINTA, GARUDA, DIMENSIONS / Scopus, DOAJ' },
    { name: 'cakupanBidangIlmu', label: 'Cakupan Bidang Ilmu', type: 'text', required: true },
    { name: 'fileArtikel', label: 'Artikel Terbit (PDF Final)', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileBuktiTerbit', label: 'Bukti Terbit di Laman SINTA / Scopus / WoS', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileLoaJurnal', label: 'Letter of Acceptance (LoA)', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileReview', label: 'Bukti Hasil Review / Korespondensi Author', type: 'file', modeBukti: 'link', required: true, help: 'Wajib - Ketentuan No. 16 Bagian (I).' },
    { name: 'fileTurnitin', label: 'Bukti Cek Turnitin / iThenticate', type: 'file', modeBukti: 'link', required: true, help: 'Wajib - Ketentuan No. 16 Bagian (H).' },
    { name: 'fileApc', label: 'Bukti Bayar Biaya APC (Article Processing Charge)', type: 'file', modeBukti: 'link', required: true, help: 'Lampirkan Invoice dan Bukti Transfer. Jika Free APC, tetap lampirkan bukti bahwa publikasi artikel jurnal bebas dari biaya APC.' },
  ],
  ojs: [
    { name: 'namaJurnalOjs', label: 'Nama Jurnal yang Dikelola', type: 'text', required: true },
    { name: 'volumeNomorTahunOjs', label: 'Volume, Nomor, dan Tahun Terbitan', type: 'text', required: true, placeholder: 'Vol. 8, No. 1, Tahun 2026' },
    { name: 'issnOjs', label: 'ISSN / e-ISSN Jurnal', type: 'text', required: true },
    { name: 'jumlahArtikelPolnes', label: 'Jumlah Artikel Penulis POLNES pada Terbitan Ini', type: 'text', required: true },
    { name: 'jumlahArtikelLuar', label: 'Jumlah Artikel Penulis Luar POLNES pada Terbitan Ini', type: 'text', required: true },
    { name: 'akreditasiOjs', label: 'Akreditasi Jurnal Saat Terbitan Ini Terbit', type: 'select', required: true, options: ['Terindeks Scopus', 'Sinta 1', 'Sinta 2', 'Sinta 3', 'Sinta 4', 'Sinta 5', 'Sinta 6', 'Belum Terakreditasi'] },
    { name: 'tautanTerbitanOjs', label: 'Tautan Terbitan di Portal Jurnal / Laman SINTA', type: 'text', required: true },
    { name: 'cakupanBidangIlmuOjs', label: 'Cakupan Bidang Ilmu', type: 'text', required: true },
    { name: 'fileCoverOjs', label: 'Cover Jurnal dan Daftar Isi Terbitan', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileBuktiOjs', label: 'Bukti Terbit di Laman SINTA / Portal Jurnal', type: 'file', modeBukti: 'link', required: true },
  ],
  buku: [
    { name: 'judulBuku', label: 'Judul Buku', type: 'text', required: true },
    { name: 'jenisBuku', label: 'Jenis Buku', type: 'select', required: true, options: ['Buku Ajar', 'Buku Monograf', 'Buku Referensi'] },
    { name: 'penerbitBuku', label: 'Penerbit', type: 'text', required: true },
    { name: 'isbnBuku', label: 'ISBN', type: 'text', required: true },
    { name: 'jumlahHalamanBuku', label: 'Jumlah Halaman', type: 'text', required: true },
    { name: 'tahunTerbitBuku', label: 'Tahun Terbit', type: 'text', required: true, placeholder: '2026' },
    { name: 'namaPenulisBuku', label: 'Nama Seluruh Penulis / Anggota Penulis Buku', type: 'penulis', help: 'Klik kolom ini untuk memilih penulis dari daftar user SINTA, atau menambahkan nama secara manual bila tidak ditemukan.' },
    { name: 'alamatUrlBuku', label: 'Alamat URL Buku / Penerbit', type: 'text' },
    { name: 'cakupanBidangIlmuBuku', label: 'Cakupan Bidang Ilmu', type: 'text', required: true },
    { name: 'fileCoverBuku', label: 'Cover Buku, Halaman ISBN, dan Daftar Isi', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileBuktiPerpusnas', label: 'Bukti Terbit di Laman Perpusnas ISBN', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileTurnitinBuku', label: 'Bukti Cek Turnitin / iThenticate', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileBayarBuku', label: 'Bukti Bayar Biaya Penerbitan', type: 'file', modeBukti: 'link', required: true, help: 'Lampirkan Invoice dan Bukti Transfer.' },
  ],
  seminar: [
    { name: 'judulMakalah', label: 'Judul Artikel / Makalah', type: 'text', required: true },
    { name: 'namaSeminar', label: 'Nama Seminar / Konferensi', type: 'text', required: true },
    { name: 'penyelenggaraSeminar', label: 'Penyelenggara', type: 'text', required: true },
    { name: 'tingkatSeminar', label: 'Tingkat Seminar', type: 'select', required: true, options: ['Seminar Nasional', 'Seminar / Konferensi Internasional'] },
    { name: 'modeSeminar', label: 'Mode Pelaksanaan', type: 'select', required: true, options: ['Online (Daring)', 'Offline (Luring)', 'Hybrid'] },
    { name: 'tanggalPelaksanaan', label: 'Tanggal Pelaksanaan', type: 'date', required: true },
    { name: 'kotaNegara', label: 'Kota dan Negara Pelaksanaan', type: 'text', placeholder: 'Makassar, Indonesia' },
    { name: 'statusArtikel', label: 'Status Artikel Saat Pengajuan', type: 'select', required: true, options: ['Draft', 'Final / Sudah Terbit di Prosiding'] },
    { name: 'biayaPendaftaran', label: 'Biaya Pendaftaran yang Telah Dibayarkan (Rp)', type: 'text', rupiah: true, required: true, help: 'Cukup ketik angkanya — tampilan otomatis berformat Rupiah.' },
    { name: 'isbnProsiding', label: 'ISBN Prosiding (jika ada)', type: 'text' },
    { name: 'urlSeminar', label: 'Alamat URL Seminar / Prosiding', type: 'text', required: true },
    { name: 'penulisPertama', label: 'Nama Penulis Pertama / Corresponding Author', type: 'text', required: true },
    { name: 'seluruhPenulisSeminar', label: 'Nama Seluruh Penulis / Anggota Artikel', type: 'penulis', required: true, help: 'Klik kolom ini untuk memilih penulis dari daftar user SINTA, atau menambahkan nama secara manual bila tidak ditemukan.' },
    { name: 'cakupanBidangIlmuSeminar', label: 'Cakupan Bidang Ilmu', type: 'text', required: true },
    { name: 'filePamflet', label: 'Pamflet / Call for Paper Kegiatan', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileArtikelSeminar', label: 'Artikel Seminar / Draft Artikel Seminar (PDF)', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileLoa', label: 'Letter of Acceptance (LoA)', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileTurnitinSeminar', label: 'Bukti Cek Turnitin / iThenticate', type: 'file', modeBukti: 'link', required: true },
    { name: 'fileBayarSeminar', label: 'Bukti Bayar Biaya Registrasi Seminar', type: 'file', modeBukti: 'link', required: true, help: 'Lampirkan Invoice dan Bukti Transfer.' },
  ],
}

export const FIELD_UMUM = [
  { name: 'pernahDiajukan', label: 'Apakah publikasi/kegiatan yang sama pernah diajukan pada usulan bantuan lain?', type: 'select', required: true, options: ['Tidak, belum pernah diajukan', 'Ya, pernah diajukan'], help: 'Satu publikasi hanya dapat menerima satu bantuan.' },
  { name: 'catatan', label: 'Catatan Tambahan untuk Usulan Publikasi (opsional)', type: 'textarea' },
]

export const LANGKAH = ['Identitas Pengusul', 'Kategori & Detail Publikasi', 'Pratinjau dan Kirim Usulan']
