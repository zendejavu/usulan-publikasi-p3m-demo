// Ikon garis (stroke) satu gaya untuk tombol aksi dan navigasi bawah.
// Semua ikon memakai viewBox 24, stroke currentColor, tanpa isi.
const JALUR = {
  beranda: (<><path d="M3 11.2 12 4l9 7.2" /><path d="M5.5 9.8V20h13V9.8" /><path d="M9.5 20v-6h5v6" /></>),
  tambah: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M12 11v6M9 14h6" /></>),
  daftar: (<><path d="M8.5 6h12M8.5 12h12M8.5 18h12" /><circle cx="4" cy="6" r="1.1" fill="currentColor" stroke="none" /><circle cx="4" cy="12" r="1.1" fill="currentColor" stroke="none" /><circle cx="4" cy="18" r="1.1" fill="currentColor" stroke="none" /></>),
  perbaiki: (<><path d="M12 20h9" /><path d="M16.6 3.6a2.1 2.1 0 0 1 3 3L8 18.2l-4.2 1.1L4.9 15z" /></>),
  periksa: (<><rect x="5" y="4.5" width="14" height="16.5" rx="2" /><path d="M9 4.5v-1h6v1" /><path d="m9 13.8 2 2 4-4.6" /></>),
  sk: (<><circle cx="12" cy="9" r="5.5" /><path d="m8.8 13.4-1.8 7.1 5-2.7 5 2.7-1.8-7.1" /></>),
  setuju: (<><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12.2 2.4 2.4 4.6-5" /></>),
  rekap: (<><path d="M4 4v15.5h16" /><path d="M8.5 16v-5M12.5 16V8M16.5 16v-8.5" /></>),
  menu: (<><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>),
  cetak: (<><path d="M7 8V3.5h10V8" /><rect x="4" y="8" width="16" height="8" rx="2" /><path d="M7 13.5h10V20H7z" /></>),
  unduh: (<><path d="M12 4v10.5m0 0-4-4m4 4 4-4" /><path d="M4 17v1.5A2.5 2.5 0 0 0 6.5 21h11A2.5 2.5 0 0 0 20 18.5V17" /></>),
  keuangan: (<><rect x="3" y="7" width="18" height="10" rx="2" /><circle cx="12" cy="12" r="2.6" /><circle cx="6.5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="17.5" cy="12" r="1" fill="currentColor" stroke="none" /></>),
  simpan: (<><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><path d="M17 21v-8H7v8" /><path d="M7 3v5h8" /></>),
  draft: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h4" /></>),
  panduan: (<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /><path d="M12 7.5a2 2 0 1 1 2.4 2c-.7.3-1.4.8-1.4 1.8" /><circle cx="12" cy="14.6" r="0.6" fill="currentColor" stroke="none" /></>),
  anggaran: (<><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H18a2 2 0 0 1 2 2v1" /><path d="M3 8.5V18a2 2 0 0 0 2 2h15a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 20 10H5.5A2.5 2.5 0 0 1 3 8.5z" /><circle cx="16.5" cy="14.5" r="1.1" fill="currentColor" stroke="none" /></>),
  besaran: (<><path d="M12.6 3.5H5a1.5 1.5 0 0 0-1.5 1.5v7.6a2 2 0 0 0 .6 1.4l7.5 7.5a2 2 0 0 0 2.8 0l6.1-6.1a2 2 0 0 0 0-2.8L13 4.1a2 2 0 0 0-.4-.6z" /><circle cx="8.5" cy="8.5" r="1.4" /></>),
  waktu: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  master: (<><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></>),
  pengguna: (<><circle cx="9.5" cy="8" r="3.5" /><path d="M3.5 20a6 6 0 0 1 12 0" /><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9M17.8 14.6A6 6 0 0 1 20.5 20" /></>),
  tautan: (<><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 1 0-6.4-6.4l-1.5 1.5" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 1 0 6.4 6.4l1.5-1.5" /></>),
  email: (<><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></>),
  gedung: (<><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /><path d="M16 9h3a1.5 1.5 0 0 1 1.5 1.5V21" /><path d="M2.5 21h19" /><path d="M8 7h2M8 11h2M8 15h2M12.5 7h.01M12.5 11h.01" /></>),
  buku: (<><path d="M12 6c-1.8-1.6-4.2-2.4-8-2.4v14c3.8 0 6.2.8 8 2.4 1.8-1.6 4.2-2.4 8-2.4v-14c-3.8 0-6.2.8-8 2.4z" /><path d="M12 6v14" /></>),
}

export default function Ikon({ nama, ukuran = 18 }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {JALUR[nama] || null}
    </svg>
  )
}
