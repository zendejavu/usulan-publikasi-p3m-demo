// Tombol aksi berbentuk ikon untuk kolom Aksi pada tabel data.
// Label tombol muncul sebagai tooltip di sisi kiri tombol saat
// hover atau fokus keyboard, dan juga tersedia sebagai title serta
// aria-label agar tetap dapat diakses. Varian: '' (putih),
// 'primer' (hijau utama), 'bahaya' (merah, untuk hapus).
const JALUR = {
  detail: (
    <>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  periksa: (
    <>
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="m9 14 2 2 4-4" />
    </>
  ),
  edit: (
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
  ),
  kirim: (
    <>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </>
  ),
  hapus: (
    <>
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </>
  ),
  unduh: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </>
  ),
}

export default function TombolIkon({ ikon, label, onClick, varian = '', disabled = false }) {
  return (
    <button type="button" className={'tombol-ikon' + (varian ? ' ' + varian : '')}
      onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {JALUR[ikon]}
      </svg>
      <span className="tip" role="tooltip">{label}</span>
    </button>
  )
}
