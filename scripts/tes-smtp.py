#!/usr/bin/env python3
"""
Tes koneksi SMTP akun email P3M POLNES — jalankan di server/komputer
tempat backend P3M akan berjalan (bukan dari peramban).

Pemakaian (kata sandi TIDAK ditulis di berkas ini; isi lewat
variabel lingkungan sesaat sebelum menjalankan):

  SMTP_PASS='xxxx xxxx xxxx xxxx' python3 scripts/tes-smtp.py
  # opsional: SMTP_USER=... TEST_TO=email.tujuan@contoh.ac.id

SMTP_PASS idealnya adalah App Password Google (16 karakter) dari akun
p3m@polnes.ac.id — Google Workspace menolak kata sandi akun biasa
untuk SMTP. Skrip mencoba port 587 (STARTTLS) lalu 465 (SSL) dan
menampilkan jawaban Google apa adanya (235 = login diterima,
535/534 = kredensial ditolak / App Password diperlukan).
"""
import os
import smtplib
import ssl
from email.message import EmailMessage

USER = os.environ.get('SMTP_USER', 'p3m@polnes.ac.id')
PASS = os.environ.get('SMTP_PASS', '')
TO = os.environ.get('TEST_TO', 'arsankumalajaya@polnes.ac.id')
HOST = 'smtp.gmail.com'


def buat_pesan():
    msg = EmailMessage()
    msg['From'] = 'P3M POLNES <' + USER + '>'
    msg['To'] = TO
    msg['Subject'] = 'Tes Notifikasi — Sistem Usulan Bantuan Publikasi P3M POLNES'
    msg.set_content(
        'Ini adalah email TES dari konfigurasi notifikasi Sistem Usulan\n'
        'Bantuan Publikasi Ilmiah P3M POLNES (pengirim: ' + USER + ').\n\n'
        'Bila email ini diterima, jalur SMTP untuk notifikasi pengusul\n'
        'telah terhubung.\n\nSalam,\nAdmin P3M POLNES'
    )
    return msg


def coba(port):
    ctx = ssl.create_default_context()
    try:
        if port == 465:
            with smtplib.SMTP_SSL(HOST, 465, context=ctx, timeout=30) as s:
                s.login(USER, PASS)
                s.send_message(buat_pesan())
        else:
            with smtplib.SMTP(HOST, 587, timeout=30) as s:
                s.ehlo()
                s.starttls(context=ctx)
                s.ehlo()
                s.login(USER, PASS)
                s.send_message(buat_pesan())
        print(f'Port {port}: BERHASIL — email tes terkirim ke {TO}')
        return True
    except smtplib.SMTPAuthenticationError as e:
        print(f'Port {port}: LOGIN DITOLAK Google ({e.smtp_code}) '
              f'{e.smtp_error.decode(errors="replace")[:160]}')
        print('  → Gunakan App Password: aktifkan 2-Step Verification pada akun,')
        print('    lalu buat App Password "SMTP P3M" dan isi sebagai SMTP_PASS.')
        return False
    except Exception as e:  # noqa: BLE001
        print(f'Port {port}: GAGAL — {type(e).__name__}: {str(e)[:160]}')
        return False


def main():
    if not PASS:
        print('SMTP_PASS belum diisi. Contoh: SMTP_PASS="..." python3 scripts/tes-smtp.py')
        raise SystemExit(2)
    for port in (587, 465):
        if coba(port):
            raise SystemExit(0)
    print('Kedua port gagal. Periksa jaringan server (port 587/465 keluar) dan kredensial.')
    raise SystemExit(1)


if __name__ == '__main__':
    main()
