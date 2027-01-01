# Siti Challenge

Koleksi game. Setiap challenge duduk dalam folder sendiri dan dapat alamat sendiri.

| No | Challenge | Main | Code |
| --- | --- | --- | --- |
| 1 | Comot, Jom Balik! | https://hauraalab.github.io/sitichallenge/cari-comot/ | [challenges/cari-comot](challenges/cari-comot) |

Senarai semua: https://hauraalab.github.io/sitichallenge/

## Tambah challenge baharu

1. Buat folder `challenges/<nama>` (huruf kecil dan sengkang). Nama folder jadi alamatnya.
2. Letak `challenge.json` dalam folder itu:

   ```json
   { "no": 2, "title": "Nama game", "desc": "Satu dua ayat.", "cover": "cover.jpg", "coverAlt": "Apa yang ada dalam gambar" }
   ```

   `cover` ialah laluan gambar 16:9 dalam hasil build.
3. Letak game:
   - Laman biasa: `index.html` dan fail lain terus dalam folder.
   - Ada build step: `package.json` dengan `npm run build` yang keluarkan hasil ke `dist/`.
4. Merge ke `main`. Halaman utama dan alamat baharu terbit sendiri.

Semua challenge berkongsi satu domain. Guna path relatif (`./gambar.png`, bukan `/gambar.png`), dan awalan unik untuk nama `localStorage` dan cache, contohnya `cari-comot-`.

## Jalankan

```bash
npm test     # test semua challenge
npm start    # build + http://localhost:4173
```
