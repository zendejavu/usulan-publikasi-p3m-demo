import { useEffect, useState } from 'react'
import { formatRupiahInput, parseRupiahInput } from '../utils/rupiah.js'

// Input nominal Rupiah: nilai yang dipertukarkan selalu angka
// (number); tampilan pada kolom selalu berformat "Rp. 10.000".
// Pengguna cukup mengetik angka — titik ribuan dan awalan "Rp."
// ditambahkan otomatis.
export default function InputRupiah({ value, onChange, id, className, placeholder = 'Rp. 0', ariaLabel, disabled = false }) {
  const [teks, setTeks] = useState(() => formatRupiahInput(value))
  useEffect(() => { setTeks(formatRupiahInput(value)) }, [value])
  const ubah = (e) => {
    const n = parseRupiahInput(e.target.value)
    setTeks(e.target.value === '' ? '' : formatRupiahInput(n))
    onChange(n)
  }
  return (
    <input id={id} type="text" inputMode="numeric" className={className} value={teks}
      placeholder={placeholder} aria-label={ariaLabel} disabled={disabled}
      onChange={ubah} onBlur={() => setTeks(formatRupiahInput(value))} />
  )
}
