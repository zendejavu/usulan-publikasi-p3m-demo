// Penyusun isi Surat Pernyataan Bantuan Publikasi Ilmiah Tahun 2026
// dari data usulan - teks pernyataan mengikuti 3 template lampiran 2026
// (Jurnal, Buku, Seminar) dan turunan Pengelola OJS.
import { formatRupiah, formatTanggalId } from '../utils/format.js'

const KEPALA = { nama: 'Ketua P3M (Demo), S.E., M.Si., Ph.D.', nip: '11111111 111111 1 111' }
const PENUTUP = 'Demikian Surat Pernyataan ini saya buat dengan sesungguhnya. Apabila dikemudian hari dijumpai ketidaksesuaian dengan penyataan ini dan/atau ada tuntutan dari pihak lain, saya bersedia bertanggung-jawab, diproses sesuai dengan ketentuan yang berlaku dan membebaskan Pusat Penelitian dan Pengabdian kepada Masyarakat Politeknik Negeri Samarinda (P3M Polnes) dari tuntutan apapun serta saya bersedia menerima sanksi dengan mengembalikan seluruh insentif yang saya peroleh ke Kas Negara.'

function peringkatSingkat(s) {
  const m = /(Scopus Q[1-4]|Sinta [1-6]|DOAJ)/.exec(s || '')
  return m ? m[1] : (s || '')
}
function biaya(v) {
  return v ? formatRupiah(v) + ',-' : ''
}

export function bangunSurat(data) {
  const identitas = [
    ['Nama Lengkap', data.namaLengkap || ''],
    ['NIP / NIDN', (data.nip || '') + ' / ' + (data.nidn || '')],
    ['Email', data.email || ''],
    ['Nomor Telepon / HP', data.nomorHp || ''],
  ]
  const jurusanProdi = ['Jurusan / Program Studi', (data.jurusan || '') + ' / ' + (data.programStudi || '')]
  const tanggalSurat = formatTanggalId(new Date().toISOString().slice(0, 10))
  const dasar = {
    namaPengusul: data.namaLengkap || '', nipPengusul: data.nip || '',
    tanggalSurat, kepala: KEPALA, penutup: PENUTUP, labelKategori: data.kategori || '',
  }

  if (data.kategoriId === 'jurnal') {
    return { ...dasar, program: 'PROGRAM BANTUAN PUBLIKASI ILMIAH',
      rows: [...identitas,
        ['Judul Artikel', data.judulArtikel || ''],
        ['Nama Jurnal', data.namaJurnal || ''],
        ['ISSN / E-ISSN', data.issn || ''],
        ['Volume / Edisi / Nomor', data.volumeNomorHalaman || ''],
        ['Alamat URL', data.tautanArtikel || ''],
        ['Indexing / Impact Factor', peringkatSingkat(data.peringkatJurnal)],
        ['Lembaga Pengindeks', data.lembagaPengindeks || ''],
        ['Cakupan Bidang Ilmu', data.cakupanBidangIlmu || ''],
        ['Jurusan, Program Studi', (data.jurusan || '') + ', ' + (data.programStudi || '')]],
      pernyataan: [
        'a. publikasi ilmiah yang saya ajukan merupakan karya saya pribadi (bersama tim penulis);',
        'b. publikasi ilmiah yang saya ajukan telah bebas plagiarisme;',
        'c. publikasi ilmiah yang saya ajukan merupakan terbitan pada Tahun Anggaran 2026;',
        'd. publikasi ilmiah yang saya ajukan adalah hasil terbitan terbaru, bukan hasil revisi yang pernah memperoleh Insentif Publikasi dan belum pernah mendapatkan pendanaan / bantuan dari pihak manapun serta bukan merupakan luaran wajib/tambahan dari penelitian/pengabdian hibah Polnes maupun hibah nasional/internasional.'] }
  }
  if (data.kategoriId === 'buku') {
    return { ...dasar, program: 'PROGRAM BANTUAN PENERBITAN BUKU',
      rows: [...identitas, jurusanProdi,
        ['Judul Buku', data.judulBuku || ''],
        ['Jenis Buku', data.jenisBuku || ''],
        ['ISBN', data.isbnBuku || ''],
        ['Penerbit', data.penerbitBuku || ''],
        ['Alamat URL', data.alamatUrlBuku || ''],
        ['Cakupan Bidang Ilmu', data.cakupanBidangIlmuBuku || '']],
      pernyataan: [
        'a. buku yang saya ajukan merupakan karya saya pribadi (bersama tim penulis);',
        'b. buku yang saya ajukan telah bebas plagiarisme;',
        'c. buku yang saya ajukan merupakan terbitan pada Tahun Anggaran 2026;',
        'd. buku yang saya ajukan adalah hasil terbitan terbaru, bukan hasil revisi yang pernah memperoleh Insentif Buku dan belum pernah mendapatkan pendanaan / bantuan dari pihak manapun serta bukan merupakan luaran wajib/tambahan dari penelitian/pengabdian hibah Polnes maupun hibah nasional/internasional.'] }
  }
  if (data.kategoriId === 'seminar') {
    return { ...dasar, program: 'PROGRAM BANTUAN REGISTRASI SEMINAR',
      rows: [...identitas, jurusanProdi,
        ['Judul Artikel', data.judulMakalah || ''],
        ['Nama Seminar', data.namaSeminar || ''],
        ['Tanggal Pelaksanaan', formatTanggalId(data.tanggalPelaksanaan)],
        ['ISBN Prosiding (jika ada)', data.isbnProsiding || ''],
        ['Alamat URL', data.urlSeminar || ''],
        ['Penyelenggara', data.penyelenggaraSeminar || ''],
        ['Nama Ketua Artikel', data.penulisPertama || ''],
        ['Anggota Artikel', data.seluruhPenulisSeminar || ''],
        ['Biaya Registrasi', biaya(data.biayaPendaftaran)],
        ['Cakupan Bidang Ilmu', data.cakupanBidangIlmuSeminar || '']],
      pernyataan: [
        'a. artikel seminar yang saya ajukan merupakan karya saya pribadi (bersama tim penulis);',
        'b. artikel seminar yang saya ajukan telah bebas plagiarisme dan diterima oleh panitia seminar;',
        'c. artikel seminar yang saya ajukan merupakan pada Tahun Anggaran 2026;',
        'd. artikel seminar yang saya ajukan adalah hasil terbitan terbaru, bukan hasil revisi yang pernah memperoleh Insentif Seminar dan belum pernah mendapatkan pendanaan / bantuan dari pihak manapun serta bukan merupakan luaran wajib/tambahan dari penelitian/pengabdian hibah Polnes maupun hibah nasional/internasional;',
        'e. saya telah membayar registrasi seminar dan mengikuti seminar hingga selesai.'] }
  }
  // Pengelola OJS (template turunan - menunggu template resmi P3M)
  return { ...dasar, program: 'PROGRAM BANTUAN PUBLIKASI ILMIAH - PENGELOLA OJS',
    rows: [...identitas, jurusanProdi,
      ['Nama Jurnal yang Dikelola', data.namaJurnalOjs || ''],
      ['Volume, Nomor, dan Tahun Terbitan', data.volumeNomorTahunOjs || ''],
      ['ISSN / E-ISSN', data.issnOjs || ''],
      ['Akreditasi Jurnal', data.akreditasiOjs || ''],
      ['Alamat URL', data.tautanTerbitanOjs || ''],
      ['Cakupan Bidang Ilmu', data.cakupanBidangIlmuOjs || '']],
    pernyataan: [
      'a. terbitan jurnal yang saya ajukan merupakan hasil pengelolaan saya pribadi (bersama tim pengelola);',
      'b. terbitan jurnal yang saya ajukan telah bebas plagiarisme;',
      'c. terbitan jurnal yang saya ajukan merupakan terbitan pada Tahun Anggaran 2026;',
      'd. terbitan jurnal yang saya ajukan adalah hasil terbitan terbaru dan belum pernah mendapatkan pendanaan / bantuan dari pihak manapun serta bukan merupakan luaran wajib/tambahan dari penelitian/pengabdian hibah Polnes maupun hibah nasional/internasional.'] }
}
