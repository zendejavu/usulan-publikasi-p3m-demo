// Helper format Rupiah untuk input nominal: nilai disimpan sebagai
// angka (number), tampilan selalu berformat "Rp. 10.000" dengan
// pemisah ribuan id-ID (sesuai contoh format yang diminta).

export function formatRupiahInput(nilai) {
  const angka = Number(nilai)
  if (!Number.isFinite(angka) || angka <= 0) return ''
  return 'Rp. ' + Math.round(angka).toLocaleString('id-ID')
}

export function parseRupiahInput(teks) {
  const angka = parseInt(String(teks ?? '').replace(/\D/g, ''), 10)
  return Number.isFinite(angka) ? angka : 0
}
