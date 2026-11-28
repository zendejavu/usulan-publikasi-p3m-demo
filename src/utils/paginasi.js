import { useEffect, useMemo, useState } from 'react'

// Paginasi sisi klien bergaya DataTables: daftar dibatasi jumlah baris
// per halaman dan dapat dijelajahi halaman demi halaman (pertama,
// sebelumnya, nomor halaman, berikutnya, terakhir) tanpa menggulir
// seluruh daftar. Dipakai bersama komponen Paginasi.jsx pada halaman
// Usulan Saya/Draft/Perbaiki, Semua Usulan, Verifikasi, Persetujuan,
// Penerbitan SK, dan Rekap.

export function hitungPaginasi(total, halaman, perHalaman) {
  const totalHalaman = Math.max(1, Math.ceil(total / perHalaman))
  const halamanAman = Math.min(Math.max(1, halaman), totalHalaman)
  const mulai = total === 0 ? 0 : (halamanAman - 1) * perHalaman
  const akhir = Math.min(total, mulai + perHalaman)
  return { totalHalaman, halaman: halamanAman, mulai, akhir }
}

// Daftar nomor halaman untuk ditampilkan: selalu memuat halaman
// pertama dan terakhir serta tetangga halaman aktif; celah besar
// diringkas menjadi '…'.
export function daftarNomorHalaman(totalHalaman, halaman) {
  if (totalHalaman <= 7) return Array.from({ length: totalHalaman }, (_, i) => i + 1)
  const kumpulan = new Set([1, 2, totalHalaman - 1, totalHalaman, halaman - 1, halaman, halaman + 1])
  const angka = [...kumpulan].filter((n) => n >= 1 && n <= totalHalaman).sort((a, b) => a - b)
  const hasil = []
  for (let i = 0; i < angka.length; i++) {
    if (i > 0 && angka[i] - angka[i - 1] > 1) hasil.push('…')
    hasil.push(angka[i])
  }
  return hasil
}

// Hook paginasi: kunciReset (mis. gabungan nilai filter/pencarian)
// membuat halaman kembali ke 1 setiap kali isinya berubah; halaman
// juga dijepit otomatis bila jumlah item menyusut.
export function usePaginasi(items, { awal = 10, kunciReset = '' } = {}) {
  const [halaman, setHalaman] = useState(1)
  const [perHalaman, setPerHalamanState] = useState(awal)
  useEffect(() => { setHalaman(1) }, [kunciReset])
  const info = useMemo(
    () => hitungPaginasi(items.length, halaman, perHalaman),
    [items.length, halaman, perHalaman])
  useEffect(() => { if (halaman !== info.halaman) setHalaman(info.halaman) }, [info.halaman, halaman])
  const potong = useMemo(() => items.slice(info.mulai, info.akhir), [items, info.mulai, info.akhir])
  function setPerHalaman(n) { setPerHalamanState(n); setHalaman(1) }
  return {
    halaman: info.halaman, setHalaman, perHalaman, setPerHalaman,
    totalHalaman: info.totalHalaman, potong,
    dari: items.length ? info.mulai + 1 : 0, sampai: info.akhir, total: items.length,
  }
}
