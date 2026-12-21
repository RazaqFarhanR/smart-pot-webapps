# Smart Pot Dashboard

Frontend web berbasis React dan TypeScript untuk memantau perangkat Edge/Cloud ESP32-S3 (termasuk **Kandungan Air dalam Tanah**), menelusuri riwayat telemetri, serta mengelola sesi benchmark (**Quick Snapshot** dan **Replay**). Terhubung ke layanan FastAPI di [`../smart-pot-service`](../smart-pot-service).

## Fitur Utama

- **Autentikasi Admin (`/login`)**: login berbasis cookie sesi (berlaku maksimal 8 jam); tombol **Keluar** mencabut sesi web tanpa menghentikan benchmark yang sedang berjalan.
- **Dashboard (`/`)**: ringkasan pembacaan sensor terbaru, estimasi **Kandungan Air dalam Tanah**, dan status pengiriman perangkat Edge & Cloud.
- **Device Monitor (`/devices`)**: diagnostik perangkat (RSSI Wi-Fi, memori bebas/heap, kartu SD, versi firmware, inferensi terakhir, dan log aktivitas).
- **Data Logger (`/data-logger`)**: filter riwayat telemetri berdasarkan perangkat dan rentang waktu, lengkap dengan unduhan CSV.
- **Benchmark (`/benchmark`)**: konfigurasi, eksekusi, pemantauan progres, penghentian sesi, serta ekspor CSV Data, CSV Performa, dan Manifest JSON untuk mode **Quick Snapshot** dan **Replay** (jaringan `LAN` / `Internet`).

## Tech Stack

- **Framework**: React 19, TypeScript, Vite 8
- **Routing**: React Router 7
- **Styling & UI**: Tailwind CSS v4, shadcn/ui (Radix UI), Lucide Icons
- **Runtime**: Node.js `>= 22.0.0`

## Struktur Proyek

```text
src/
├── api/                  # Modul API bertipe per domain (auth, device, session, system, telemetry)
├── components/
│   ├── layout/           # AppLayout, AppHeader, AppSidebar, PageControls
│   ├── ui/               # Komponen dasar shadcn/ui
│   └── ...               # DownloadButton, PageLoader, Pagination, ThemeProvider, ThemeToggle
├── hooks/                # Hook utilitas (use-mobile)
├── lib/                  # Klien fetch (api.ts) dan formatter bersama (format.ts)
├── pages/
│   ├── Benchmark/        # Halaman Benchmark, SessionConfigCard, SessionProgressCard
│   ├── Dashboard.tsx
│   ├── DataLogger.tsx
│   ├── DeviceMonitor.tsx
│   └── Login.tsx
├── App.tsx               # Routing dan penjagaan sesi autentikasi
├── main.tsx              # Entry point aplikasi
└── navigation.ts         # Daftar menu dan pengelompokan navigasi
```

## Konfigurasi Environment

Salin [`.env.example`](.env.example) jika diperlukan:

| Variabel | Wajib | Keterangan |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Opsional | Kosongkan saat memakai proxy Vite (development) atau reverse proxy satu origin (production). Isi hanya jika frontend dan backend berada di origin terpisah dengan CORS aktif. |

> Jangan pernah menyimpan kredensial admin, MQTT, atau secret lain di frontend karena seluruh variabel `VITE_*` ikut ter-bundle ke kode publik.

## Pengembangan Lokal

### Prasyarat

- Node.js `>= 22.0.0`
- Backend [`smart-pot-service`](../smart-pot-service) aktif di `http://127.0.0.1:8090`
- Akun admin sudah dibuat di backend (lihat [panduan login admin](../smart-pot-service/README.md#login-admin))

### Instalasi dan Menjalankan

```bash
npm ci
npm run dev
```

Vite berjalan di `http://localhost:3000` dan meneruskan jalur `/api`, `/health`, dan `/ready` ke `http://127.0.0.1:8090` (lihat [`vite.config.ts`](vite.config.ts)). Gunakan alamat origin yang sama selama pengujian agar cookie sesi berjalan normal.

### Perintah Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Vite di port `3000` |
| `npm run build` | Pemeriksaan TypeScript (`tsc -b`) dan build produksi ke `dist/` |
| `npm run preview` | Menyajikan hasil build `dist/` secara lokal |

## Deployment Produksi

### 1. Satu Origin HTTPS (Nginx Host / VPS)

Biarkan `VITE_API_BASE_URL` kosong saat build:

```bash
npm ci
npm run build
```

Arahkan root `/var/www/smart-pot` ke isi `dist/` menggunakan [contoh konfigurasi Nginx host](../smart-pot-service/deploy/nginx.conf.example):

- `/api/`, `/health`, dan `/ready` diteruskan langsung ke FastAPI.
- Rute SPA (`/`, `/login`, `/devices`, `/data-logger`, `/benchmark`) diarahkan ke `index.html`.
- Aset yang hilang di `/assets/` mengembalikan `404`.
- Login produksi memerlukan **HTTPS** (lihat [daftar pemeriksaan HTTPS](../smart-pot-service/README.md#uji-https-lokal)).

### 2. Docker & Nginx Template

Bangun image secara mandiri:

```bash
docker build -t smart-pot-fe:local .
```

Image produksi memakai [`nginx.conf.template`](nginx.conf.template) dengan variabel runtime:

- `API_UPSTREAM`: alamat `host:port` backend saat container dijalankan (misalnya `backend:8090` di jaringan Docker privat). Nilai bawaan `127.0.0.1:8090` menunjuk ke dalam container; untuk backend `systemd` di loopback host, gunakan skema Nginx host di atas.
- Hindari membuka port FastAPI langsung ke publik.

Untuk menjalankan dengan Compose, lihat [`docker-compose.yml`](docker-compose.yml) (memerlukan jaringan eksternal `smartpot_net` dan `proxy`, serta `.env` yang mendefinisikan `VITE_API_BASE_URL`).

## Catatan Keamanan

- Sesi web berlaku maksimal 8 jam melalui cookie HTTP-only dari backend.
- Menekan **Keluar** hanya mencabut sesi web; proses benchmark yang sedang berlangsung di backend tetap berjalan dan riwayatnya dapat dilihat kembali setelah login ulang.
