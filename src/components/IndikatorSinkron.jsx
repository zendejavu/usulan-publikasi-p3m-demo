// TERBIT Fase 2 — Indikator status sinkronisasi (sederhana & jujur).
// Ditampilkan di kaki sidebar agar tidak mengubah tata letak header.
// Teks mengikuti statusSinkron(): Tersinkron / Tersimpan lokal /
// Menyimpan offline (n antrean) / Menyinkronkan…
import { useEffect, useState } from 'react'
import { langgananStatus } from '../services/syncEngine.js'

export default function IndikatorSinkron() {
  const [status, setStatus] = useState(null)
  useEffect(() => langgananStatus(setStatus), [])
  if (!status) return null
  return (
    <div className={`indikator-sinkron sinkron-${status.kode}`} role="status" aria-live="polite">
      <span className="sinkron-titik" aria-hidden="true" />
      <span>{status.teks}</span>
    </div>
  )
}
