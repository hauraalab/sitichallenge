# Comot, Jom Balik!

Permainan top-down adventure 3D: cari anak kucing yang hilang di kampung, kemudian bawa dia pulang sebelum senja. Boleh di-install sebagai PWA dan dimainkan offline.

![Skrin mula](public/shots/wide.jpg)

## Cara jalankan

```bash
npm install
npm start        # build + http://localhost:4173
npm test         # logik permainan, susun atur, semver
```

Kawalan: WASD / anak panah / seret skrin untuk jalan, Space untuk panggil, E untuk selongkar atau tanya, M untuk peta, P untuk pause. Gamepad pun boleh.

## Mekanik

| Kehendak challenge | Dalam game |
| --- | --- |
| Lokasi khusus | 17 tempat menyorok: bawah rumah bertiang, celah pokok pisang, semak-samun, sampan, pondok sawah, reban |
| Mekanik panggilan | Butang Panggil ("pss pss pss"), cooldown 2.6 saat, Comot menyahut kalau dalam jarak 46 m |
| Petunjuk arah bunyi | Pan HRTF + stereo, makin jauh makin perlahan dan malap, bunyi dari selatan lebih malap. Gelombang kuning sebagai bantuan visual (boleh ditutup) |
| Petunjuk | Kesan atas tanah, tapak kaki, orang kampung, buku nota dengan peta |
| Had masa senja | 5:30 hingga 7:15 petang dalam game; matahari, bayang dan langit berubah secara langsung |

## Struktur

- `src/layout.js`: koordinat kampung, collision, zon (tiada three.js, boleh diuji)
- `src/rounds.js`: petunjuk, pendengaran, markah
- `src/world.js`, `kit.js`, `materials.js`, `daylight.js`: dunia 3D dan cahaya, semua procedural
- `src/audio.js`: main rakaman stock CC0 dalam `public/audio` dengan arah dan jarak (sumber: `CREDITS.md`)
- `src/pwa.js`, `sw.js`: install, offline, update detection, announcement

## Deploy dan release

GitHub Pages: push ke `main` akan uji, bina dan terbit secara automatik ke https://hauraalab.github.io/sitichallenge/ (hidupkan sekali di Settings > Pages > Source > GitHub Actions).

Host lain: mana-mana static host dengan HTTPS. Vercel baca `vercel.json` terus; Netlify / Cloudflare Pages guna `npm run build` dan folder `dist`.

1. Naikkan `version` dalam `package.json` (satu-satunya sumber versi).
2. Tambah entri di atas sekali dalam `changelog.json`. Build akan gagal kalau tertinggal.
3. Deploy. App yang sedang terbuka akan papar bar update dalam masa 15 minit.

`ANNOUNCEMENTS_URL` (env masa build) menentukan lokasi JSON announcement. Letak di host berasingan supaya makluman sampai walaupun host game down; default ialah `announcements.json` di host yang sama.
