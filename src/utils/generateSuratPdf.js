// Generator PDF Surat Pernyataan (sisi klien, memakai jsPDF) +
// ID Dokumen unik (dari utils/idDokumen.js) yang digambar sebagai
// kode QR (qrcode-generator) pada bagian verifikasi di bawah surat.
// Modul ini dimuat malas (dynamic import) dari halaman sukses.
//
// Format surat (perbaikan 24 Nov 2026):
// - Kertas A4 (210 x 297 mm), SELALU 1 halaman: kop surat sampai blok
//   verifikasi QR termuat dalam satu halaman. Kepadatan layout dipilih
//   otomatis dari beberapa profil (font & spasi) agar selalu muat.
// - Kop surat resmi POLNES dengan logo resmi (src/assets/logoPolnes.js).
// - Tanda tangan Kepala P3M TANPA teks materai; materai 10.000 hanya
//   pada kolom Pengusul.
// - Isi surat rata kiri-kanan (justify manual per kata — justify
//   bawaan jsPDF 3 meregangkan baris melewati margin); poin
//   pernyataan a-d spasi tunggal dengan indentasi menggantung.
import { jsPDF } from 'jspdf'
import qrcode from 'qrcode-generator'
import { LOGO_POLNES, LOGO_RASIO } from '../assets/logoPolnes.js'

export function payloadQr(surat, idDokumen, nomorUsulan) {
  // QR menaut ke detail usulan di aplikasi TERBIT; membuka tautan tetap
  // memerlukan login dan hak akses atas usulan tersebut.
  if (nomorUsulan) return 'https://terbit.polnes.ac.id/?usulan=' + encodeURIComponent(nomorUsulan)
  return 'ID Dokumen: ' + idDokumen +
    ' | Nama: ' + surat.namaPengusul +
    ' | Kategori: ' + surat.labelKategori +
    ' | Surat Pernyataan Bantuan Publikasi Ilmiah 2026 - P3M POLNES' +
    ' | Tanggal: ' + surat.tanggalSurat
}

const KOP = {
  baris1: 'KEMENTERIAN PENDIDIKAN TINGGI, SAINS,',
  baris2: 'DAN TEKNOLOGI',
  institusi: 'POLITEKNIK NEGERI SAMARINDA',
  alamat: 'Jalan Dr. Ciptomangunkusumo Kampus Gunung Panjang Samarinda 75131',
  telepon: 'Telepon (0541) 260588 – 260553  Fax. 260355',
  surel: 'Laman www.polnes.ac.id  Surel polnes@polnes.ac.id - humas@polnes.ac.id',
}

// Profil kepadatan layout — dicoba berurutan dari yang paling lega;
// profil pertama yang muat satu halaman A4 yang dipakai.
const PROFIL = [
  { font: 11.5, logo: 30, kopSkala: 1, paraGap: 5.2, paraPad: 2.2, rowGap: 5.1, rowPad: 0.7, itemGap: 5.0, itemPad: 1.6, ttdNama: 38, ttdNip: 43.5, ttdTinggi: 50, qr: 24 },
  { font: 11, logo: 28, kopSkala: 0.96, paraGap: 4.9, paraPad: 1.6, rowGap: 4.8, rowPad: 0.4, itemGap: 4.7, itemPad: 1.2, ttdNama: 35, ttdNip: 40, ttdTinggi: 45, qr: 22 },
  { font: 10.5, logo: 26, kopSkala: 0.93, paraGap: 4.6, paraPad: 1.2, rowGap: 4.5, rowPad: 0.3, itemGap: 4.4, itemPad: 1.0, ttdNama: 32, ttdNip: 36.5, ttdTinggi: 41, qr: 20 },
  { font: 10, logo: 24, kopSkala: 0.9, paraGap: 4.3, paraPad: 1.0, rowGap: 4.2, rowPad: 0.2, itemGap: 4.1, itemPad: 0.8, ttdNama: 29, ttdNip: 33.5, ttdTinggi: 38, qr: 19 },
]

const M = 15 // margin kiri/kanan (mm)
const LEBAR_HAL = 210
const W = LEBAR_HAL - 2 * M
const TENGAH_HAL = LEBAR_HAL / 2
const X_KANAN = 115 // kolom tanda tangan kanan (Pengusul)
const BATAS_BAWAH = 288 // batas akhir isi (mm) pada A4

// Menyusun seluruh surat; bila `gambar` false hanya mengukur tinggi
// akhir (untuk memilih profil), bila true sekaligus menggambar.
function susun(doc, surat, idDokumen, P, gambar, nomorUsulan) {
  let y = 10
  const setFont = (nama, gaya, ukuran) => { if (gambar) { doc.setFont(nama, gaya); doc.setFontSize(ukuran) } else { doc.setFont(nama, gaya); doc.setFontSize(ukuran) } }
  const teks = (isi, x, yy, opsi) => { if (gambar) doc.text(isi, x, yy, opsi) }

  // ---------- Kop surat ----------
  const tinggiKop = Math.max(P.logo, 29 * P.kopSkala)
  if (gambar) doc.addImage(LOGO_POLNES, 'PNG', M, y, P.logo / LOGO_RASIO, P.logo)
  const xKop = M + P.logo / LOGO_RASIO + 4
  const tengahKop = xKop + (LEBAR_HAL - M - xKop) / 2
  const barisKop = [
    [KOP.baris1, 13.5, true, 0.18], [KOP.baris2, 13.5, true, 0.36],
    [KOP.institusi, 14.5, true, 0.55], [KOP.alamat, 10.5, false, 0.72],
    [KOP.telepon, 10.5, false, 0.86], [KOP.surel, 10.5, false, 0.99],
  ]
  for (const [isi, ukuran, bold, frac] of barisKop) {
    setFont('times', bold ? 'bold' : 'normal', ukuran * P.kopSkala)
    teks(isi, tengahKop, y + tinggiKop * frac, { align: 'center' })
  }
  const yGaris = y + tinggiKop + 3.5
  if (gambar) { doc.setFillColor(0); doc.rect(M, yGaris, W, 1.4, 'F') }
  y = yGaris + 6.5

  // ---------- Judul surat ----------
  const judul = [['SURAT PERNYATAAN', 14, 5.4], [surat.program, 12, 5.0], ['TAHUN 2026', 12, 5.0]]
  for (const [isi, ukuran, gap] of judul) {
    setFont('times', 'bold', ukuran)
    teks(isi, TENGAH_HAL, y, { align: 'center' })
    y += gap
  }
  y += 2

  // ---------- Isi surat ----------
  // Rata kiri-kanan manual per kata (justify bawaan jsPDF bermasalah).
  const gambarRata = (lines, x, yy, lebar, gap) => {
    if (!gambar) return
    lines.forEach((line, i) => {
      const yBaris = yy + i * gap
      const kata = line.split(' ')
      if (i === lines.length - 1 || kata.length < 2) { doc.text(line, x, yBaris); return }
      const lebarKata = kata.map((k) => doc.getTextWidth(k))
      const totalKata = lebarKata.reduce((a, b) => a + b, 0)
      const spasi = (lebar - totalKata) / (kata.length - 1)
      let xx = x
      kata.forEach((k, j) => { doc.text(k, xx, yBaris); xx += lebarKata[j] + spasi })
    })
  }
  const para = (isi, gapSetelah) => {
    setFont('times', 'normal', P.font)
    const lines = doc.splitTextToSize(isi || '', W)
    gambarRata(lines, M, y, W, P.paraGap)
    y += lines.length * P.paraGap + gapSetelah
  }
  para('Saya bertanda tangan di bawah ini :', P.paraPad)

  for (const [label, nilai] of surat.rows) {
    setFont('times', 'normal', P.font)
    const linesNilai = doc.splitTextToSize(nilai || '-', W - 52)
    teks(label, M, y)
    teks(linesNilai, M + 52, y)
    y += Math.max(linesNilai.length, 1) * P.rowGap + P.rowPad
  }
  y += 2
  para('Dengan ini saya menyatakan bahwa :', P.itemPad)

  for (const item of surat.pernyataan) {
    const label = item.slice(0, 2)
    const isi = item.slice(3)
    setFont('times', 'normal', P.font)
    teks(label, M + 2, y)
    const lines = doc.splitTextToSize(isi, W - 9)
    gambarRata(lines, M + 9, y, W - 9, P.itemGap)
    y += lines.length * P.itemGap + P.itemPad
  }
  y += 1
  para(surat.penutup, P.paraPad)

  // Tempat & tanggal di atas kolom Pengusul (kanan)
  setFont('times', 'normal', P.font)
  teks('Samarinda, ' + surat.tanggalSurat, X_KANAN, y)
  y += 4

  // ---------- Blok tanda tangan ----------
  // Kepala P3M tanpa teks materai; materai hanya pada kolom Pengusul.
  const yTtd = y + 2
  setFont('times', 'normal', P.font)
  teks('Mengetahui,', M, yTtd)
  teks('Kepala P3M', M, yTtd + P.paraGap)
  teks('Politeknik Negeri Samarinda', M, yTtd + 2 * P.paraGap)
  teks('Pengusul,', X_KANAN, yTtd + P.paraGap)
  if (gambar) doc.setTextColor(150)
  teks('Materai 10.000', X_KANAN, yTtd + (P.paraGap + P.ttdNama) / 2 + 2)
  if (gambar) doc.setTextColor(0)
  if (gambar) doc.setFont('times', 'bold')
  teks(surat.kepala.nama, M, yTtd + P.ttdNama)
  teks(surat.namaPengusul || '-', X_KANAN, yTtd + P.ttdNama)
  setFont('times', 'normal', P.font)
  teks('NIP. ' + surat.kepala.nip, M, yTtd + P.ttdNip)
  teks('NIP. ' + (surat.nipPengusul || '-'), X_KANAN, yTtd + P.ttdNip)
  y = yTtd + P.ttdTinggi

  // ---------- Blok verifikasi: QR + ID Dokumen ----------
  if (gambar) { doc.setDrawColor(160); doc.line(M, y, M + W, y) }
  y += 4
  const y0 = y
  if (gambar) {
    const qr = qrcode(0, 'M')
    qr.addData(payloadQr(surat, idDokumen, nomorUsulan)); qr.make()
    const n = qr.getModuleCount()
    const sel = P.qr / n
    doc.setFillColor(0)
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) doc.rect(M + c * sel, y0 + r * sel, sel, sel, 'F')
    }
  }
  setFont('times', 'bold', P.font)
  teks('Verifikasi Dokumen', M + P.qr + 6, y + 4.5)
  if (gambar) { doc.setFont('courier', 'bold'); doc.setFontSize(P.font - 0.5) }
  teks('ID Dokumen: ' + idDokumen, M + P.qr + 6, y + 10.5)
  setFont('times', 'normal', P.font - 1)
  const ket = doc.splitTextToSize('Pindai kode QR di samping untuk membuka detail usulan ini di aplikasi TERBIT (login diperlukan). Simpan ID Dokumen sebagai bukti penerbitan Surat Pernyataan Anda.', W - P.qr - 8)
  teks(ket, M + P.qr + 6, y + 16)
  y = y0 + P.qr + 3

  return y
}

export function generateSuratPdf(surat, idDokumen, nomorUsulan) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  // Pilih profil paling lega yang muat satu halaman A4.
  let terpilih = PROFIL[PROFIL.length - 1]
  for (const P of PROFIL) {
    if (susun(doc, surat, idDokumen, P, false) <= BATAS_BAWAH) { terpilih = P; break }
  }
  const yAkhir = susun(doc, surat, idDokumen, terpilih, true, nomorUsulan)

  // Catatan kaki (margin bawah rapat)
  doc.setFontSize(8.5); doc.setTextColor(110)
  doc.text('Dokumen ini dibuat otomatis oleh Sistem Usulan Bantuan Publikasi Ilmiah P3M POLNES - ID: ' + idDokumen, TENGAH_HAL, 292, { align: 'center' })
  doc.setTextColor(0)

  return { blob: doc.output('blob'), namaFile: 'Surat_Pernyataan_2026_' + idDokumen + '.pdf', yAkhir, fontTerpilih: terpilih.font }
}
