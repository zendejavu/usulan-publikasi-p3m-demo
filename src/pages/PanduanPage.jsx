import { useEffect, useMemo, useState } from 'react'

// Halaman Panduan Penggunaan Aplikasi. Navigasi berbentuk TIMELINE di sisi
// kiri: setiap judul bagian adalah simpul besar, setiap sub judul adalah
// simpul kecil; klik simpul untuk melompat ke isi panduan yang dimaksud.
// Isi panduan disaring menurut hak akses pengguna yang sedang masuk.
const SEKSI_PANDUAN = [
  {
    id: 'memulai', judul: 'Memulai', peran: ['pengusul', 'admin', 'ketua'],
    sub: [
      {
        id: 'masuk', judul: 'Masuk ke Aplikasi',
        isi: [
          'Buka https://terbit.polnes.ac.id, lalu masuk dengan email yang terdaftar di P3M (email Polnes atau Gmail yang tercatat) dan kata sandi awal berupa NIDN/NUPTK Bapak/Ibu.',
          'Setelah berhasil masuk pertama kali, segera ganti kata sandi melalui menu profil. Bila belum memiliki akun atau gagal masuk, hubungi Admin P3M (Tim Publikasi Ilmiah).',
        ],
      },
      {
        id: 'beranda', judul: 'Mengenal Beranda',
        isi: [
          'Beranda menampilkan kartu ringkasan jumlah usulan menurut statusnya serta daftar Usulan Terbaru. Klik kartu status atau baris usulan untuk membuka daftar dan detailnya.',
        ],
      },
      {
        id: 'profil', judul: 'Profil dan Kata Sandi',
        isi: [
          'Klik nama pengguna di bagian kanan atas untuk membuka menu profil: Perbarui Profil (nama, jurusan, prodi), Ganti Kata Sandi, dan Keluar dari aplikasi.',
        ],
      },
    ],
  },
  {
    id: 'mengajukan', judul: 'Mengajukan Usulan', peran: ['pengusul'],
    sub: [
      {
        id: 'usulan-baru', judul: 'Membuat Usulan Baru',
        langkah: [
          'Klik menu Buat Usulan Baru, lalu pilih kategori bantuan: Jurnal, Buku Ber-ISBN, Seminar/Prosiding, atau Penerbitan Jurnal OJS.',
          'Langkah 1 — Identitas Pengusul: periksa nama, NIDN/NUPTK, jurusan, dan prodi; lengkapi bila belum terisi.',
          'Langkah 2 — Kategori & Detail Publikasi: isi detail publikasi dan tempelkan tautan seluruh bukti dukung yang wajib.',
          'Langkah 3 — Pratinjau dan Kirim Usulan: periksa kembali seluruh isian dan pratinjau bukti dukung, lengkapi Pernyataan, lalu klik Kirim Usulan.',
          'Halaman sukses menampilkan nomor registrasi usulan. Simpan nomor tersebut untuk penelusuran.',
        ],
      },
      {
        id: 'bukti-tautan', judul: 'Bukti Dukung dengan Tautan',
        isi: [
          'Seluruh bukti dukung dilampirkan sebagai tautan (link), bukan unggahan berkas. Unggah dokumen Bapak/Ibu ke Google Drive, atur izin berbagi menjadi "siapa saja yang memiliki tautan dapat melihat", lalu tempelkan tautannya pada kolom bukti dukung yang sesuai.',
          'Gunakan tombol Uji Buka Tautan untuk memastikan tautan dapat dibuka. Tautan yang tidak dapat diakses akan menghambat verifikasi dan dapat menyebabkan usulan dikembalikan untuk diperbaiki.',
        ],
      },
      {
        id: 'draft', judul: 'Menyimpan Draft',
        isi: [
          'Pengisian dapat disimpan sebagai draft di langkah mana pun melalui tombol Simpan Draft. Draft tampil pada menu Draft Usulan dan dapat dilanjutkan kapan saja melalui tombol Edit. Draft yang belum dikirim belum masuk antrean verifikasi.',
        ],
      },
      {
        id: 'pantau', judul: 'Memantau Status Usulan',
        isi: [
          'Menu Usulan Saya menampilkan seluruh usulan Bapak/Ibu beserta statusnya: Terkirim (menunggu verifikasi), Diterima, Diperbaiki (perlu dilengkapi), atau Ditolak.',
          'Buka detail usulan untuk melihat garis waktu (timeline) prosesnya: Terkirim, Verifikasi Tim, Persetujuan Ketua, SK Terbit, hingga diteruskan ke Keuangan, lengkap dengan riwayat dan catatan setiap tahap.',
        ],
      },
      {
        id: 'surat-pernyataan', judul: 'Surat Pernyataan, Kode QR, dan Materai',
        isi: [
          'Kode QR pada Surat Pernyataan menaut ke halaman detail usulan tersebut di aplikasi TERBIT. Pindai QR dengan kamera ponsel: bila sudah login, detail usulan langsung terbuka; bila belum, Anda diarahkan login terlebih dahulu lalu diteruskan ke detailnya. Detail hanya terbuka bagi akun yang berhak — pengusul pemilik usulan, Tim Publikasi Ilmiah, atau Ketua P3M — sehingga surat cetak yang berpindah tangan tidak membocorkan data. Tempelkan materai 10.000 pada ruang bermeterai yang disediakan di dekat tanda tangan, lalu tanda tangani menimpa sebagian materai. Surat Pernyataan yang diunduh sebelum 17 Desember 2026 QR-nya masih berisi teks biasa dan ruang materainya masih sempit; unduh ulang Surat Pernyataan dari halaman sukses pengiriman, menu Usulan Saya, atau halaman detail untuk mendapatkan QR tautan dan ruang materai yang lebih tinggi.',
        ],
      },
      {
        id: 'perbaiki-usulan', judul: 'Memperbaiki Usulan',
        langkah: [
          'Buka menu Perbaiki Usulan, lalu pilih usulan berstatus Diperbaiki.',
          'Baca catatan dari Tim Publikasi Ilmiah pada halaman detail/riwayat usulan.',
          'Klik Edit, lengkapi atau perbaiki data dan tautan bukti dukung sesuai catatan.',
          'Kirim ulang usulan; status kembali menjadi Terkirim dan masuk antrean verifikasi.',
        ],
      },
    ],
  },
  {
    id: 'mengelola', judul: 'Verifikasi dan Pengelolaan', peran: ['admin'],
    sub: [
      {
        id: 'verifikasi', judul: 'Antrean Verifikasi dan Periksa Usulan',
        isi: [
          'Menu Antrean Verifikasi berisi usulan berstatus Terkirim yang menunggu diperiksa. Klik Periksa untuk membuka layar terpisah (split-screen): data usulan dan pratinjau bukti dukung tampil berdampingan.',
          'Putuskan hasil pemeriksaan: Diterima, Diperbaiki (wajib disertai catatan perbaikan untuk pengusul), atau Ditolak (disertai alasan). Hasil dan catatan tercatat pada riwayat usulan dan tampil pada notifikasi serta menu Usulan Saya milik pengusul.',
        ],
      },
      {
        id: 'semua-usulan', judul: 'Semua Usulan',
        isi: [
          'Menu Semua Usulan menampilkan seluruh usulan dengan pencarian dan saringan status, kategori, dan jurusan. Dari daftar ini Tim juga dapat membuka halaman Periksa untuk usulan yang masih Terkirim.',
        ],
      },
      {
        id: 'penerbitan-sk', judul: 'Penerbitan SK Direktur',
        isi: [
          'Menu Penerbitan SK Direktur mengelompokkan usulan Diterima yang sudah disetujui Ketua dan siap diterbitkan SK-nya. Periksa ringkasan kelengkapan dan nominal tiap kelompok, isi nomor, tanggal, dan batch SK, lalu terbitkan. Usulan yang terbit SK-nya berpindah ke tahap SK Terbit pada garis waktu proses.',
        ],
      },
      {
        id: 'proses-keuangan', judul: 'Proses Keuangan',
        isi: [
          'Menu Proses Keuangan adalah tahap akhir alur bantuan: usulan yang SK Direkturnya sudah terbit ditandai Sudah di Keuangan saat berkasnya masuk proses keuangan/pencairan, lengkap dengan tanggalnya. Pilih satu atau beberapa usulan pada daftar Menunggu Proses Keuangan, isi Tanggal Proses Keuangan, lalu tandai. Penandaan tercatat pada riwayat usulan dan dapat dibatalkan bila keliru; daftar Sudah di Keuangan menampilkan yang telah diproses beserta total nominalnya.',
        ],
      },
      {
        id: 'anggaran-besaran', judul: 'Anggaran dan Besaran Nilai Bantuan',
        isi: [
          'Halaman Anggaran Publikasi menampilkan delapan jenis bantuan beserta pagu dan serapannya dari usulan yang ber-SK. Halaman Besaran Nilai Bantuan memuat plafon bantuan per peringkat jurnal (Scopus/Sinta), jenis buku, dan penerbitan jurnal OJS, yang menjadi dasar estimasi nominal pada persetujuan Ketua.',
        ],
      },
      {
        id: 'pengaturan-master', judul: 'Pengaturan Master',
        isi: [
          'Menu Pengaturan Master terdiri dari lima submenu. Pengguna & Verifikator mengelola akun pengguna dan penugasan verifikator. Hubungkan Usulan menghubungkan usulan yang emailnya kosong atau belum terdaftar ke akun pengusul yang benar, sekaligus mengoreksi data usulan (nama, email, judul, jurusan, prodi); setiap perubahan tercatat pada riwayat usulan. Log Notifikasi Email menampilkan riwayat email notifikasi proses (200 entri terakhir dari server); entri berstatus Gagal atau Tertunda dapat dikirim ulang dari halaman ini. Jurusan dan Prodi mengelola data master yang berlaku untuk formulir dan saringan di seluruh aplikasi.',
        ],
      },
      {
        id: 'atur-waktu', judul: 'Atur Waktu Submisi',
        isi: [
          'Menu Atur Waktu Submisi membuka atau menutup jendela pengusulan beserta batas waktunya. Di luar jendela yang ditetapkan, pengusul tidak dapat mengirim usulan baru. Bila belum diatur, pengusulan terbuka tanpa batas waktu.',
        ],
      },
      {
        id: 'rekap-admin', judul: 'Rekap & Laporan',
        isi: [
          'Section Seluruh Usulan pada halaman Rekap & Laporan dipisahkan dalam tab per Jenis Bantuan: Semua Jenis, delapan jenis bantuan anggaran, dan Tidak Terklasifikasi yang muncul otomatis bila ada usulan yang jenis bantuannya belum terpetakan; setiap tab memuat lencana jumlah usulan. Filter pencarian, Terbitan SK, Batch SK, dan Status tetap bekerja di dalam tab yang aktif, dan Cetak Rekap serta Ekspor CSV mengikuti tab dan filter yang sedang dipilih. Tabel Rekap Per Kategori merinci Jurnal–Penulis Artikel, Buku Ber-ISBN, Seminar/Prosiding, dan Penerbitan Jurnal OJS beserta sub kategorinya.',
        ],
      },
    ],
  },
  {
    id: 'persetujuan-ketua', judul: 'Persetujuan Ketua P3M', peran: ['ketua'],
    sub: [
      {
        id: 'menilai', judul: 'Menilai Usulan yang Diterima',
        isi: [
          'Menu Persetujuan berisi usulan yang telah Diterima pada tahap verifikasi Tim Publikasi Ilmiah. Buka detail usulan untuk memeriksa data, bukti dukung, dan estimasi nominal bantuan.',
          'Klik Setujui untuk meneruskan usulan ke penerbitan SK Direktur, atau kembalikan usulan dengan catatan bila belum layak disetujui.',
        ],
      },
      {
        id: 'dashboard-ketua', judul: 'Dashboard dan Rekap',
        isi: [
          'Dashboard merangkum jumlah usulan menurut status dan kategori. Menu Semua Usulan menampilkan seluruh usulan untuk pemantauan. Halaman Rekap & Laporan menyediakan rincian tersaring — termasuk tab per Jenis Bantuan pada section Seluruh Usulan — total nominal SK, serta cetakan rekap untuk keperluan pelaporan.',
        ],
      },
    ],
  },
  {
    id: 'bantuan', judul: 'Bantuan', peran: ['pengusul', 'admin', 'ketua'],
    sub: [
      {
        id: 'aksesibilitas', judul: 'Mode Aksesibilitas',
        isi: [
          'Mode Aksesibilitas memperbesar ukuran teks dan memperkuat kontras tampilan agar lebih nyaman dibaca. Aktifkan atau matikan melalui tombol Mode Aksesibilitas di bagian atas halaman; pilihan tersimpan untuk kunjungan berikutnya.',
        ],
      },
      {
        id: 'notifikasi', judul: 'Notifikasi di Aplikasi',
        isi: [
          'Setiap perubahan tahap usulan — terkirim, diterima, perlu diperbaiki, ditolak, disetujui Ketua, SK terbit, sampai keuangan — tercatat pada riwayat usulan dan tampil pada notifikasi (ikon lonceng) di dalam aplikasi. Perubahan tahap utama (terkirim, diterima, perlu diperbaiki, ditolak, disetujui Ketua, SK terbit) juga diberitahukan melalui email ke alamat terdaftar pengusul; status terkini selalu dapat diperiksa melalui menu Usulan Saya.',
        ],
      },
      {
        id: 'kontak', judul: 'Menghubungi Admin',
        isi: [
          'Bila belum memiliki akun, lupa kata sandi, atau menemukan data yang keliru, hubungi Admin P3M — Pusat Penelitian dan Pengabdian kepada Masyarakat, Politeknik Negeri Samarinda (Tim Publikasi Ilmiah).',
        ],
      },
    ],
  },
]

export default function PanduanPage({ user }) {
  const peran = user?.peran || 'pengusul'
  const seksi = useMemo(
    () => SEKSI_PANDUAN.filter((s) => s.peran.includes(peran)),
    [peran],
  )
  const [aktif, setAktif] = useState('')

  useEffect(() => {
    const elemen = []
    seksi.forEach((s) => {
      const elInduk = document.getElementById('panduan-' + s.id)
      if (elInduk) elemen.push(elInduk)
      s.sub.forEach((sub) => {
        const el = document.getElementById('panduan-' + sub.id)
        if (el) elemen.push(el)
      })
    })
    if (!elemen.length) return undefined
    const pengamat = new IntersectionObserver(
      (entri) => {
        entri.forEach((e) => {
          if (e.isIntersecting) setAktif(e.target.id.replace('panduan-', ''))
        })
      },
      { rootMargin: '-15% 0px -70% 0px' },
    )
    elemen.forEach((el) => pengamat.observe(el))
    return () => pengamat.disconnect()
  }, [seksi])

  const lompat = (id) => {
    const el = document.getElementById('panduan-' + id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setAktif(id)
  }

  return (
    <div className="card">
      <h1 style={{ textAlign: 'center' }}>Panduan Penggunaan Aplikasi</h1>
      <p className="petunjuk" style={{ textAlign: 'center' }}>
        Panduan penggunaan TERBIT untuk hak akses {peran === 'admin' ? 'Tim Publikasi Ilmiah' : peran === 'ketua' ? 'Ketua P3M' : 'Pengusul'}.
        Gunakan garis waktu navigasi di samping untuk melompat ke judul atau sub judul yang dicari.
      </p>
      <div className="panduan-layout">
        <nav className="panduan-nav" aria-label="Navigasi panduan">
          <h2 className="panduan-nav-judul">Navigasi Panduan</h2>
          <ul className="ptl">
            {seksi.map((s) => (
              <li key={s.id} className="ptl-kat">
                <button type="button"
                  className={'ptl-judul' + (aktif === s.id ? ' aktif' : '')}
                  onClick={() => lompat(s.id)}>
                  <span className="ptl-titik besar" aria-hidden="true" />
                  <span>{s.judul}</span>
                </button>
                <ul className="ptl-anak">
                  {s.sub.map((sub) => (
                    <li key={sub.id}>
                      <button type="button"
                        className={'ptl-sub' + (aktif === sub.id ? ' aktif' : '')}
                        onClick={() => lompat(sub.id)}>
                        <span className="ptl-titik kecil" aria-hidden="true" />
                        <span>{sub.judul}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </nav>
        <div className="panduan-isi">
          {seksi.map((s) => (
            <section key={s.id} className="panduan-seksi">
              <h2 id={'panduan-' + s.id} className="panduan-h2">{s.judul}</h2>
              {s.sub.map((sub) => (
                <div key={sub.id} className="panduan-sub">
                  <h3 id={'panduan-' + sub.id} className="panduan-h3">{sub.judul}</h3>
                  {(sub.isi || []).map((p, i) => <p key={i}>{p}</p>)}
                  {sub.langkah && (
                    <ol className="panduan-langkah">
                      {sub.langkah.map((l, i) => <li key={i}>{l}</li>)}
                    </ol>
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
