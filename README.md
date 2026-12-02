# book.barber

**Booking cukur tanpa antre** — mockup interaktif website booking barbershop.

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
        ├── thorfinn.jpg
        ├── guts.jpg
        └── musashi.jpg
```

## Cara menjalankan (Visual Studio Code)

1. Buka folder `book-barber` di VS Code.
2. Instal ekstensi **Live Server** (Ritwick Dey).
3. Klik kanan `index.html` → **Open with Live Server**.
4. Website terbuka di browser (biasanya `http://127.0.0.1:5500`).

Alternatif tanpa ekstensi: klik kanan `index.html` → **Open with Live Server**,
atau buka langsung `index.html` dengan klik dua kali di browser.

> Catatan: font (Poppins) dan ikon (Lucide) dimuat dari CDN, jadi koneksi internet
> diperlukan untuk tampilan penuh. Tanpa internet, website tetap berfungsi dengan
> font sistem dan ikon yang tidak dirender.

## Alur booking (user flow)

1. **Login** — username & password tidak boleh kosong (tanpa autentikasi nyata).
2. **Pilih Barber** — Thorfinn, Guts, atau Musashi (satu pilihan, highlight gold).
3. **Pilih Jadwal** — hari/tanggal (7 hari ke depan) + jam layanan.
4. **Pilih Paket Cukur** — Standar (Rp25.000), Premium (Rp50.000), Gold (Rp75.000).
5. **Pembayaran** — Tunai atau Non-tunai (BCA, BRI, Mandiri, QRIS) + ringkasan pesanan.
6. **Konfirmasi Booking** — halaman sukses dengan detail pesanan.
7. **Kembali ke beranda** — memulai pemesanan baru.

## Fitur

- Progress indicator 4 tahap (Barber → Jadwal → Paket → Bayar).
- Animasi transisi halaman yang halus + animasi centang sukses.
- Hover effect, border gold untuk pilihan aktif, fully responsive.
- Data pilihan tersimpan di **Local Storage** selama proses booking
  (refresh halaman tidak menghilangkan progres).
- Validasi form login sederhana.
- Dummy data saja — tidak ada request jaringan selain CDN font/ikon.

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
