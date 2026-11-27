// Indikator langkah wizard. Langkah yang sudah selesai dapat diklik
// untuk kembali (prop onPilih opsional); langkah aktif & berikutnya
// tidak dapat diklik agar validasi per langkah tetap berlaku.
export default function ProgressSteps({ langkah, aktif, onPilih }) {
  return (
    <ol className="steps">
      {langkah.map((label, i) => (
        <li key={label} className={i === aktif ? 'aktif' : i < aktif ? 'selesai' : ''}>
          {onPilih && i < aktif ? (
            <button type="button" className="steps-klik" onClick={() => onPilih(i)}
              title={'Kembali ke langkah ' + (i + 1) + ': ' + label}>
              <span className="steps-dot">{'✓'}</span>
              <span className="steps-label">{label}</span>
            </button>
          ) : (
            <>
              <span className="steps-dot">{i < aktif ? '✓' : i + 1}</span>
              <span className="steps-label">{label}</span>
            </>
          )}
        </li>
      ))}
    </ol>
  )
}
