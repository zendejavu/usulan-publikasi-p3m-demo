const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

/** 45000000 -> 'Rp45.000.000' */
export function formatRupiah(angka) {
  const n = String(angka ?? '').replace(/[^0-9]/g, '')
  if (!n) return '-'
  return 'Rp' + n.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** '2026-11-18' -> '18 November 2026' */
export function formatTanggalId(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
  if (!m) return iso || '-'
  return `${parseInt(m[3], 10)} ${BULAN[parseInt(m[2], 10) - 1]} ${m[1]}`
}
