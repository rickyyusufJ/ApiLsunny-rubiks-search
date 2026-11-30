# Pencarian Rubik's i009 = 17 di GitHub Actions

Paket ini menjalankan pencarian solusi **17 gerakan** untuk kubus latihan
**i009** memakai komputer gratis GitHub (GitHub Actions), supaya pencarian
tidak hanya mengandalkan mesin Sunny yang kecil.

Mesin pencarinya sama persis dengan yang berjalan di mesin Sunny
(EO-sandwich, berkas `engine/moonshot.wasm`, md5
`4d16b96e295ec006bb9c598d8b01792f`) — hanya dibungkus ulang supaya bisa
jalan sendiri di GitHub.

## Cara kerja singkat

- Pencarian dibagi menjadi **irisan**: kombinasi `frame` (cara kubus
  diputar/dibalik) dan `da` (kedalaman lapis pertama, 0–17).
- Satu irisan = satu pekerjaan (job) GitHub. Sekali menjalankan workflow,
  **21 job berjalan bersamaan**.
- Irisan yang dipilih di sini adalah yang **belum disentuh pencarian di
  mesin Sunny**: frame **BF-inv, BF-orig, dan LR-orig**, da 11–17.
  (Mesin Sunny menyapu DU, LR-inv, dan S20-inv — tidak ada tumpang tindih.)
- Setiap job menulis berkas hasil JSON dan mengunggahnya sebagai
  *artifact* (tersimpan 7 hari). Isi hasil:
  - `exhaust` = irisan habis dicari, tidak ada solusi 17 di irisan itu.
  - `cap` = batas node tercapai sebelum irisan habis.
  - `found` = **SOLUSI 17 KETEMU!** Job itu akan tampil **MERAH GAGAL**
    di tab Actions dengan pesan `FOUND_17`, dan kata solusinya ada di
    berkas hasil. Itu memang disengaja supaya temuannya paling terlihat.

## Asumsi kecepatan

- Di mesin Sunny, satu pekerja berjalan ±1,3 juta node/detik sambil
  berbagi ±0,5 CPU.
- Di runner GitHub (4 vCPU, proses ini memakai 1 benang), diasumsikan
  **konservatif 3 juta node/detik** (kemungkinan nyata 4–6 juta/detik).
- Batas (cap) node per irisan dipilih dari asumsi itu supaya satu job
  selesai dalam **±5 jam** (batas keras job GitHub 6 jam; workflow diset
  berhenti di 5,5 jam):
  - da 11 → 2 miliar node (diperkirakan habis jauh lebih cepat)
  - da 12 → 15 miliar node
  - da 13–17 → 50 miliar node

## Daftar irisan (21)

| Frame   | da        | Cap node    |
|---------|-----------|-------------|
| BF-inv  | 11, 12    | 2 M, 15 M*  |
| BF-inv  | 13–17     | 50 miliar   |
| BF-orig | 11, 12    | 2 M, 15 M*  |
| BF-orig | 13–17     | 50 miliar   |
| LR-orig | 11, 12    | 2 M, 15 M*  |
| LR-orig | 13–17     | 50 miliar   |

\* M = miliar. Daftar persisnya ada di berkas `slices.json`.

## Langkah manual ApiL (dari HP)

Sunny sudah mencoba membuat repo ini otomatis lewat konektor GitHub,
tetapi GitHub menolaknya (izin aplikasi tidak mencakup pembuatan repo).
Jadi langkah ini perlu tangan ApiL sendiri, sekali saja:

1. Buka aplikasi/browser GitHub, masuk sebagai **rickyyusufJ**.
2. Buat repo baru: nama persis **`ApiLsunny-rubiks-search`**, pilih
   **Public**, buat.
3. Unggah **seluruh isi folder paket ini** ke repo itu (tombol
   *Add file → Upload files* di halaman repo; unggah termasuk folder
   tersembunyi `.github/workflows/search.yml` — bagian ini paling
   penting, tanpa berkas itu tab Actions kosong).
   - Isi yang harus ada di repo: `README.md`, `slices.json`,
     folder `engine/` (5 berkas), folder `.github/workflows/`
     (1 berkas `search.yml`).
4. Buka tab **Actions** di repo itu. Bila GitHub bertanya, aktifkan
   workflow ("I understand my workflows, go ahead and enable them").
5. Pilih workflow **"Pencarian i009 17 (EO-sandwich)"** → tombol
   **Run workflow** → **Run workflow**.
6. 21 job akan berjalan bersamaan, masing-masing sampai ±5 jam.
   Setelah selesai, hasilnya ada di ringkasan run → bagian **Artifacts**
   (satu berkas per irisan). Bila ada job **merah** dengan pesan
   `FOUND_17`, kabari Sunny — itu temuannya.

Catatan jujur: ini kampanye **terbatas dan berhingga** — satu kali Run =
21 irisan itu saja, tidak berputar tanpa henti. Menjalankannya lagi hanya
bila ApiL memerintahkannya.
