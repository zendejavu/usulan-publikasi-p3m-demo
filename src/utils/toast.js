// Util toast notifikasi SPA P3M POLNES.
// Halaman mana pun cukup memanggil toastSukses() / toastGagal();
// komponen ToastHost (dipasang sekali di App) mendengarkan event
// 'p3m-toast' dan menampilkannya menumpuk di kanan atas layar.
export const EVENT_TOAST = 'p3m-toast'

function kirimToast(pesan, jenis) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(EVENT_TOAST, {
    detail: { id: Date.now() + Math.random(), pesan: String(pesan || ''), jenis },
  }))
}

/** Toast hijau: data berhasil disimpan / login berhasil / aksi berhasil. */
export function toastSukses(pesan) { kirimToast(pesan, 'sukses') }

/** Toast merah: penyimpanan / login / aksi gagal. */
export function toastGagal(pesan) { kirimToast(pesan, 'gagal') }
