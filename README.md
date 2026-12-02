# book.barber

**Booking cukur tanpa antre** — mockup interaktif website booking barbershop
dengan **Barber Dashboard** untuk mengelola booking pelanggan.

> Prototipe frontend saja: tanpa backend, database, API, maupun payment gateway.
> Seluruh proses pembayaran hanya simulasi.

## Struktur folder

```
book-barber/
├── index.html
├── README.md
└── assets/
    ├── css/
    │   └── style.css
    ├── js/
    │   └── script.js
    └── img/
        ├── favicon.svg
        ├── thorfinn.jpg
        ├── guts.jpg
        └── musashi.jpg
```

## Cara menjalankan (Visual Studio Code)

1. Buka folder `book-barber` di VS Code.
2. Instal ekstensi **Live Server** (Ritwick Dey).
3. Klik kanan `index.html` → **Open with Live Server**.
4. Website terbuka di browser (biasanya `http://127.0.0.1:5500`).

> Catatan: font (Poppins) dan ikon (Lucide) dimuat dari CDN, jadi koneksi internet
> diperlukan untuk tampilan penuh.

## Login & Role

Halaman login menyediakan dua pilihan role:

| Role     | Fungsi                                     |
| -------- | ------------------------------------------ |
| Pelanggan | Booking cukur (alur pemesanan)            |
| Barber   | Barber Dashboard (kelola & validasi booking) |

### Akun demo barber

| Username  | Password | Barber   |
| --------- | -------- | -------- |
| `thorfinn` | `123456` | Thorfinn |
| `guts`     | `123456` | Guts     |
| `musashi`  | `123456` | Musashi  |

Pelanggan bebas memakai **username & password apa pun** (tidak ada autentikasi nyata).
Setiap barber hanya melihat dan mengelola booking yang ditujukan kepadanya.
Tombol **Keluar** tersedia di header (pelanggan) dan sidebar (barber),
sehingga role dapat diganti di browser yang sama.

## Alur pelanggan

1. **Login** (role Pelanggan) — username & password tidak boleh kosong.
2. **Pilih Barber** — Thorfinn, Guts, atau Musashi (highlight gold).
3. **Pilih Jadwal** — hari/tanggal (7 hari ke depan) + jam layanan.
4. **Pilih Paket Cukur** — Standar (Rp25.000), Premium (Rp50.000), Gold (Rp75.000).
5. **Pembayaran** — Tunai atau Non-tunai (QRIS, BCA VA, Mandiri VA) + ringkasan.
6. **Booking berhasil diajukan!** — status awal *Menunggu Validasi*,
   keterangan *Menunggu konfirmasi dari barber*, plus **ID Booking** unik (BK001, BK002, …).
7. **Booking Saya** — pantau status: Menunggu Validasi → Dikonfirmasi /
   Ditolak → Sedang Berlangsung → Selesai.
   - Dikonfirmasi → pesan *"Booking kamu telah dikonfirmasi oleh barber"*.
   - Ditolak → alasan penolakan + tombol **Booking Ulang**.
   - Pembayaran non-tunai yang ditolak → status **pengembalian dana (simulasi)**.

## Alur barber (Barber Dashboard)

Menu sidebar: **Dashboard · Daftar Booking · Jadwal Saya · Riwayat Booking · Keluar**.

- **Dashboard** — sapaan sesuai nama barber + 6 kartu ringkasan:
  Total Booking, Menunggu Validasi, Booking Diterima, Booking Ditolak,
  Layanan Selesai, Total Pendapatan (layanan selesai & terbayar).
- **Daftar Booking** — booking pelanggan yang masuk otomatis setelah pembayaran,
  lengkap dengan ID, pelanggan, barber, tanggal, jam, paket, total,
  metode pembayaran, status pembayaran, dan status booking + tombol **Lihat Detail**.
- **Detail & Validasi** —
  - **Terima Booking** → pop-up konfirmasi → status *Dikonfirmasi* → masuk jadwal.
    Ditolak dari slot waktu yang sama (sudah terisi booking aktif).
  - **Tolak Booking** → pop-up + **alasan wajib** (chip cepat atau teks bebas).
  - Booking yang sudah diterima/ditolak **tidak dapat divalidasi ulang**.
  - **Konfirmasi Pembayaran** (tunai), **Mulai Layanan** (*Sedang Berlangsung*),
    **Selesaikan Layanan** (*Selesai* → masuk riwayat & pendapatan).
- **Jadwal Saya** — per hari/tanggal dengan indikator warna:
  hijau dikonfirmasi · kuning menunggu · merah ditolak · biru berlangsung · abu-abu selesai.
- **Riwayat Booking** — pendapatan total + pencarian nama pelanggan,
  filter tanggal, status, dan paket + detail riwayat transaksi.

Status **booking** dan **pembayaran** disimpan terpisah agar tidak terjadi
kesalahan informasi.

## Integrasi data (Local Storage)

- Booking pelanggan otomatis tersimpan dan muncul di dashboard barber yang dipilih.
- Perubahan status oleh barber langsung terlihat di halaman pelanggan.
- Data bertahan setelah refresh dan saat berganti role pada browser yang sama.
- Setiap booking memiliki ID unik; terdapat data contoh (BK001–BK005) untuk demo.

## Fitur UI/UX

- Progress indicator 4 tahap + transisi halus + animasi centang sukses.
- Sidebar navigation, rounded card, status badge, ikon Lucide,
  confirmation modal, toast notification.
- Border gold untuk pilihan aktif, hover effect, fully responsive (mobile & desktop).
- Tanpa bingkai perangkat (device frame).

## Teknologi

- HTML5, CSS3, JavaScript (vanilla, ES6)
- Local Storage
- [Lucide Icons](https://lucide.dev) (CDN)
- Font Poppins (Google Fonts)

## Palet warna

| Token          | Hex       |
| -------------- | --------- |
| Background     | `#15120F` |
| Card           | `#211C17` |
| Primary Gold   | `#DFA548` |
| Text Primary   | `#F5F5F5` |
| Text Secondary | `#A9A29A` |
| Border         | `#39332D` |

## Pengujian

Diuji otomatis dengan Playwright (Chromium): **114 assertion lulus**
(alur pelanggan → booking → validasi barber → jadwal → riwayat → sisi pelanggan
lagi), **0 error console**, serta cek responsivitas mobile 375px & desktop 1366px
tanpa overflow horizontal.
