// Mode Aksesibilitas — preferensi tampilan aksesibilitas.
// Bila aktif, App menambahkan kelas 'lansia' pada akar aplikasi:
// teks diperbesar, kontras teks sekunder dipergelap (lolos WCAG AA
// di atas canvas), target sentuh diperbesar (tombol >= 48px), dan
// toast gagal tidak hilang otomatis. Pilihan tersimpan di perangkat
// ini (localStorage) agar tidak perlu diatur ulang setiap kunjungan.
const KUNCI = 'p3m-mode-lansia'

export function apakahModeLansia() {
  try { return localStorage.getItem(KUNCI) === '1' } catch { return false }
}
export function simpanModeLansia(aktif) {
  try { localStorage.setItem(KUNCI, aktif ? '1' : '0') } catch { /* abaikan */ }
}
