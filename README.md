# Indodax Safe Mode Dashboard

Tampilan web untuk [indodax-safe-mode-bot](https://github.com/StackOverfloweds/indodax-safe-mode-bot):
melihat keputusan bot secara langsung dan alasan di baliknya.

![Mode monitoring dengan data contoh](docs/monitoring.png)

*Gambar memakai data contoh, bukan hasil trading sungguhan.*

## Menjalankan

Butuh Node.js 20.19 ke atas dan bot yang sedang berjalan.

```bash
# di folder bot
make token     # menampilkan token; dibuat bila belum ada
make stop && make paper

# di folder ini
npm install
npm start      # http://localhost:5173
```

Masukkan alamat bot (`http://127.0.0.1:8080`) dan token di halaman Setup. Belum punya bot? Pilih
**Lihat data contoh**.

## Dipasang di aplikasi lain

Dashboard bisa dibuka dari aplikasi lain di alamat yang sama, tanpa halaman setup:

```bash
VITE_EMBED_API=/api/trading VITE_EMBED_TOKEN_KEY=token npm run build
```

`VITE_EMBED_API` adalah gerbang di aplikasi itu yang meneruskan permintaan ke API bot.
`VITE_EMBED_TOKEN_KEY` adalah nama `localStorage` tempat aplikasi menyimpan token login. Token bot
tetap berada di server dan tidak pernah sampai ke browser.

Push ke `main` memasangnya ke server lewat `.github/workflows/deploy.yml`, bila secrets `TAILSCALE_AUTHKEY`,
`SERVER_HOST`, `SERVER_USER`, `SERVER_SSH_KEY`, dan `SERVER_PORT` sudah diisi.

## Dua mode

- **Setup** menghubungkan ke bot, lalu menunjukkan koin mana yang harga dan candle-nya sudah terbaca.
- **Monitoring** menampilkan peta keputusan (jarak harga ke batas beli dan jual setiap koin), grafik
  candle beserta garis keputusannya, syarat yang belum terpenuhi, ekuitas, hasil jual beli, dan aktivitas bot.

Ada tiga tema: gelap, biru tua, dan terang.

Status diperbarui tiap 2 detik dari bot, bukan dari Indodax, jadi dashboard tidak menambah permintaan ke
bursa. Bot sendiri membaca harga tiap 10 detik.

## Keamanan

- Dashboard tidak bisa memasang order; satu-satunya kendali adalah menjeda atau melanjutkan pembelian.
- Token hanya disimpan di browser dan hilang saat tab ditutup, kecuali "Ingat di perangkat ini" dicentang.
- Bot hanya menerima dashboard dari alamat di `CORS_ORIGINS`, bawaannya `http://localhost:5173`.

## Pengembangan

```bash
npm run dev
npm test
npm run build
npm run sync-api   # perbarui tipe dari docs/openapi.yaml di repo bot
```

Stack: React, TypeScript, Vite, dan [Lightweight Charts](https://github.com/tradingview/lightweight-charts) dari TradingView.

Alur branch sama dengan repo bot: issue, `<no>-feature-<nama>` -> `2-ondev-web` -> `1-staging-web` -> `main`.
