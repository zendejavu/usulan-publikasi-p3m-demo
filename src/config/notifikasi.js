// =====================================================================
// KONFIGURASI NOTIFIKASI — Sistem Usulan Bantuan Publikasi Ilmiah
// P3M POLNES (Politeknik Negeri Samarinda)
//
// SATU file pusat untuk notifikasi WhatsApp dan Email (SMTP): setiap
// proses usulan (terkirim, hasil verifikasi, persetujuan Ketua, dan
// penerbitan SK) memicu notifikasi ke WhatsApp dan/atau email pengusul,
// dikirim atas nama akun resmi P3M di bawah ini.
//
// KEAMANAN — WAJIB DIBACA:
// Kata sandi SMTP dan token WhatsApp TIDAK BOLEH ditulis di file ini,
// karena file ini tersimpan di repository dan dibagikan ke pengembang.
// Keduanya diisi di SISI SERVER melalui variabel lingkungan:
//   SMTP_PASS       = App Password SMTP akun p3m@polnes.ac.id
//   WA_CLOUD_TOKEN  = token akses WhatsApp Cloud API (mode cloud-api)
// Selama backend P3M (VITE_API_URL) belum aktif, aplikasi berjalan
// dalam MODE SIMULASI: pesan tersusun otomatis, tercatat di log
// notifikasi lokal, dan untuk WhatsApp tersedia tautan wa.me agar
// Admin dapat mengirimnya dengan satu klik (lihat layanan
// src/services/notifikasiService.js).
// =====================================================================

/** Saklar utama: matikan untuk menonaktifkan seluruh notifikasi. */
export const NOTIF_AKTIF = true

/** Nama tampilan pengirim pada semua notifikasi. */
export const NOTIF_NAMA_SISTEM = 'TERBIT — P3M POLNES (Bantuan Publikasi Ilmiah)'

// ---------------------------------------------------------------------
// EMAIL (SMTP) — akun resmi P3M POLNES
// ---------------------------------------------------------------------
export const NOTIF_EMAIL = {
  aktif: true,
  namaPengirim: 'P3M POLNES',
  alamatPengirim: 'p3m@polnes.ac.id',
  smtp: {
    host: 'smtp.gmail.com', // Google Workspace POLNES
    port: 587, // STARTTLS (terbukti dari VM 13 Des 2026)
    secure: true,
    user: 'p3m@polnes.ac.id',
    // Nama variabel lingkungan di server yang memuat App Password.
    // BUKAN kata sandinya. Akun Google Workspace mewajibkan App
    // Password (2-Step Verification aktif) untuk SMTP — kata sandi
    // akun biasa ditolak Google.
    passEnv: 'SMTP_PASS',
  },
}

// ---------------------------------------------------------------------
// WHATSAPP — nomor resmi P3M POLNES sebagai pengirim
// ---------------------------------------------------------------------
export const NOTIF_WHATSAPP = {
  // Nonaktif per ketentuan 2 Des 2026: notifikasi hanya melalui email terdaftar.
  aktif: false,
  nomorPengirim: '+6281351759845',
  // Mode pengiriman:
  // - 'wa.me'     : pesan tersusun otomatis menjadi tautan wa.me;
  //                 pengirim (Admin) menekan Kirim di WhatsApp.
  // - 'cloud-api' : pengiriman otomatis penuh melalui WhatsApp Cloud
  //                 API (Meta). Perlu phoneNumberId di bawah ini dan
  //                 token pada variabel lingkungan server WA_CLOUD_TOKEN,
  //                 serta templat pesan yang disetujui Meta.
  mode: 'wa.me',
  cloudApi: {
    phoneNumberId: '', // ID nomor telepon pada WhatsApp Cloud API
    tokenEnv: 'WA_CLOUD_TOKEN',
    versi: 'v21.0',
  },
}

// ---------------------------------------------------------------------
// KEJADIAN PROSES → NOTIFIKASI KE PENGUSUL
// Placeholder yang tersedia di subjek/isi:
//   {nama} {nomor} {judul} {kategori} {status} {catatan}
//   {nomorSk} {batch} {nominal}
// ---------------------------------------------------------------------
const SALAM = 'Yth. Bapak/Ibu {nama},'

export const NOTIF_KEJADIAN = {
  // Usulan baru berhasil dikirim pengusul (masuk antrean verifikasi).
  terkirim: {
    email: true,
    whatsapp: true,
    subjek: 'Usulan Diterima Sistem — {nomor}',
    isiEmail: [
      SALAM,
      '',
      'Usulan Bantuan Publikasi Ilmiah Anda telah kami terima dan masuk antrean verifikasi Tim Publikasi Ilmiah.',
      '',
      'Nomor Registrasi: {nomor}',
      'Kategori: {kategori}',
      'Judul: {judul}',
      '',
      'Anda akan menerima pemberitahuan berikutnya setelah verifikasi selesai. Status usulan juga dapat dipantau melalui menu Usulan Saya pada sistem.',
      '',
      'Salam,',
      'Tim Publikasi Ilmiah POLNES',
    ].join('\n'),
    isiWa: '*USULAN DITERIMA SISTEM*\nP3M POLNES\n\nYth. Bapak/Ibu {nama},\nUsulan Bantuan Publikasi Ilmiah Anda telah diterima dan masuk antrean verifikasi Tim Publikasi Ilmiah.\n\nNomor Registrasi: {nomor}\nKategori: {kategori}\nJudul: {judul}\n\nStatus usulan dapat dipantau melalui menu Usulan Saya pada sistem.',
  },

  // Hasil verifikasi Admin: usulan diterima.
  diterima: {
    email: true,
    whatsapp: true,
    subjek: 'Usulan Anda Diterima — {nomor}',
    isiEmail: [
      SALAM,
      '',
      'Selamat, usulan Bantuan Publikasi Ilmiah Anda dinyatakan DITERIMA pada tahap verifikasi Tim Publikasi Ilmiah dan akan diteruskan untuk persetujuan Ketua P3M.',
      '',
      'Nomor Registrasi: {nomor}',
      'Kategori: {kategori}',
      'Judul: {judul}',
      'Catatan Admin: {catatan}',
      '',
      'Salam,',
      'Tim Publikasi Ilmiah POLNES',
    ].join('\n'),
    isiWa: '*USULAN DITERIMA*\nP3M POLNES\n\nYth. Bapak/Ibu {nama},\nUsulan Anda dinyatakan *DITERIMA* pada verifikasi Tim Publikasi Ilmiah dan diteruskan untuk persetujuan Ketua P3M.\n\nNomor Registrasi: {nomor}\nJudul: {judul}\nCatatan Admin: {catatan}',
  },

  // Hasil verifikasi Admin: usulan harus diperbaiki.
  diperbaiki: {
    email: true,
    whatsapp: true,
    subjek: 'Usulan Anda Perlu Diperbaiki — {nomor}',
    isiEmail: [
      SALAM,
      '',
      'Usulan Bantuan Publikasi Ilmiah Anda perlu DIPERBAIKI terlebih dahulu berdasarkan hasil verifikasi Tim Publikasi Ilmiah.',
      '',
      'Nomor Registrasi: {nomor}',
      'Kategori: {kategori}',
      'Judul: {judul}',
      'Catatan Admin: {catatan}',
      '',
      'Silakan perbaiki melalui menu Perbaiki Usulan pada sistem, lalu kirim ulang dalam batas waktu revisi yang ditetapkan Tim Publikasi Ilmiah.',
      '',
      'Salam,',
      'Tim Publikasi Ilmiah POLNES',
    ].join('\n'),
    isiWa: '*USULAN PERLU DIPERBAIKI*\nP3M POLNES\n\nYth. Bapak/Ibu {nama},\nUsulan Anda perlu *DIPERBAIKI* berdasarkan verifikasi Tim Publikasi Ilmiah.\n\nNomor Registrasi: {nomor}\nJudul: {judul}\nCatatan Admin: {catatan}\n\nSilakan perbaiki melalui menu Perbaiki Usulan, lalu kirim ulang.',
  },

  // Hasil verifikasi/persetujuan: usulan ditolak.
  ditolak: {
    email: true,
    whatsapp: true,
    subjek: 'Hasil Verifikasi Usulan — {nomor}',
    isiEmail: [
      SALAM,
      '',
      'Berdasarkan hasil verifikasi, usulan Bantuan Publikasi Ilmiah Anda dinyatakan TIDAK DAPAT DILANJUTKAN (ditolak).',
      '',
      'Nomor Registrasi: {nomor}',
      'Kategori: {kategori}',
      'Judul: {judul}',
      'Catatan: {catatan}',
      '',
      'Terima kasih atas partisipasi Bapak/Ibu. Informasi lebih lanjut dapat diperoleh di kantor P3M POLNES.',
      '',
      'Salam,',
      'Tim Publikasi Ilmiah POLNES',
    ].join('\n'),
    isiWa: '*HASIL VERIFIKASI USULAN*\nP3M POLNES\n\nYth. Bapak/Ibu {nama},\nUsulan Anda dinyatakan *TIDAK DAPAT DILANJUTKAN*.\n\nNomor Registrasi: {nomor}\nJudul: {judul}\nCatatan: {catatan}\n\nInformasi lebih lanjut dapat diperoleh di kantor P3M POLNES.',
  },

  // Usulan disetujui Ketua P3M.
  disetujui: {
    email: true,
    whatsapp: true,
    subjek: 'Usulan Disetujui Ketua P3M — {nomor}',
    isiEmail: [
      SALAM,
      '',
      'Usulan Bantuan Publikasi Ilmiah Anda telah DISETUJUI oleh Ketua P3M dan akan diterbitkan SK Penunjukan Penerima Bantuan oleh Direktur bersama batch usulan berjalan.',
      '',
      'Nomor Registrasi: {nomor}',
      'Kategori: {kategori}',
      'Judul: {judul}',
      '',
      'Anda akan menerima pemberitahuan kembali setelah SK diterbitkan.',
      '',
      'Salam,',
      'Tim Publikasi Ilmiah POLNES',
    ].join('\n'),
    isiWa: '*USULAN DISETUJUI KETUA P3M*\nP3M POLNES\n\nYth. Bapak/Ibu {nama},\nUsulan Anda telah *DISETUJUI* Ketua P3M dan akan diterbitkan SK Direktur bersama batch berjalan.\n\nNomor Registrasi: {nomor}\nJudul: {judul}',
  },

  // SK Direktur diterbitkan untuk usulan ini.
  sk: {
    email: true,
    whatsapp: true,
    subjek: 'SK Direktur Telah Terbit — {nomor}',
    isiEmail: [
      SALAM,
      '',
      'SK Penunjukan Penerima Bantuan Publikasi Ilmiah untuk usulan Anda telah DITERBITKAN.',
      '',
      'Nomor Registrasi: {nomor}',
      'Kategori: {kategori}',
      'Judul: {judul}',
      'Nomor SK: {nomorSk}',
      'Batch: {batch}',
      'Nominal Bantuan: {nominal}',
      '',
      'Tahap berikutnya adalah proses administrasi keuangan dan pencairan oleh Bagian Keuangan. Surat Pernyataan dan bukti dukung cetak dapat diserahkan ke kantor P3M bila diminta.',
      '',
      'Salam,',
      'Tim Publikasi Ilmiah POLNES',
    ].join('\n'),
    isiWa: '*SK DIREKTUR TELAH TERBIT*\nP3M POLNES\n\nYth. Bapak/Ibu {nama},\nSK Penunjukan Penerima Bantuan Publikasi Ilmiah untuk usulan Anda telah *DITERBITKAN*.\n\nNomor Registrasi: {nomor}\nJudul: {judul}\nNomor SK: {nomorSk}\nBatch: {batch}\nNominal Bantuan: {nominal}\n\nTahap berikutnya: proses keuangan dan pencairan oleh Bagian Keuangan.',
  },
}
