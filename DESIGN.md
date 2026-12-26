# Keepsake: arah desain

Dipilih pemilik produk pada 2026-11-14 (opsi A dari audit antislop 001).

## Identitas

Keepsake adalah buku tempel kenangan: tempat menyimpan daftar, rencana, dan perasaan seperti orang menempel tiket dan catatan di album. Nadanya hangat, personal, sedikit jenaka. Maskot tupai (bawaan bernama Pip) menyimpan biji ek, seperti pengguna menyimpan hal kecil yang berarti.

Design Read: aplikasi catatan dan jurnal pribadi untuk pengguna perorangan, dengan bahasa visual buku tempel kertas. Dial: ENERGY 2 / RHYTHM 2 / MOTION 3.

## Keputusan dan alasannya

- **Kertas, bukan kartu melayang.** Permukaan datar dengan garis tepi tipis dan sudut 6px, seperti potongan kertas. Bayangan hanya untuk yang benar-benar di atas halaman: modal, toast, menu, dan item yang sedang diseret.
- **Pita perekat (motif identitas).** Satu potong pita semi-transparan bergaris dua warna pasangan tema menempel di elemen utama tiap layar (kartu maskot di Home, kartu auth, contoh di landing). Satu per layar, supaya tetap jadi penanda, bukan hiasan.
- **Tulisan tangan untuk catatan pinggir.** Caveat dipakai hanya untuk ucapan maskot dan anotasi singkat, minimal 20px. Alasannya: itu suara "seseorang menulis di album".
- **Fraunces untuk judul.** Serif lembut bernuansa buku lama, cocok dengan album kenangan. Nunito tetap untuk teks isi karena bulat dan mudah dibaca di ukuran kecil.
- **Warna.** Lima tema tetap ada (fitur pengguna). Tiap tema punya satu warna dominan, satu pendamping (`second`), dan satu aksen hangat (`accent`). Warna dominan memegang latar, garis, tombol utama, dan cincin fokus, jadi tema tetap langsung dikenali. Palet dipilih dari katalog ui-ux-pro-max lalu dilembutkan supaya cocok dengan kertas:
  - Sunny: jingga, biru langit pagi, kuning bunga matahari. Langit mendinginkan jingga.
  - Ocean: biru, koral, pasir. Koral adalah lawan hangat dari biru.
  - Forest: hijau, beri liar, madu. Beri memecah hijau, madu menghangatkannya.
  - Candy: merah muda, aqua, lemon. Aqua adalah lawan segar dari merah muda.
  - Midnight: ungu, hijau aurora, emas bulan. Aurora dan bulan adalah cahaya di langit malam.
- **Warna sebagai pembatas indeks.** Pendamping dan aksen menandai area, seperti pembatas di binder: Journal, Year in Pixels, dan Time Capsules memakai pendamping; Notes dan Categories memakai aksen; sisanya warna tema. Pemetaannya ada di `src/lib/tones.ts`, dan komponen cukup memakai `tone`, `tone-soft`, `tone-text`. Nama dan ikon selalu ikut, jadi warna tidak pernah menjadi satu-satunya penanda.
- **Kontras.** Teks dan ikon berwarna memakai versi `-text` yang lolos 4.5:1 di semua kertas, diuji di `themes.test.ts`. Merah bahaya satu token (`danger`).
- **Bentuk.** Kertas 6px (kartu, input, modal). Tombol 10px. Pil penuh hanya untuk chip dan label, seperti stiker.
- **Tombol utama "stempel".** Bayangan keras 4px yang turun saat ditekan, hanya di tombol utama. Alasannya: rasa menekan stempel, satu gestur taktil.
- **Gerak.** MOTION 3 dipilih pemilik repo (Desember 2026). Setiap gerak punya alasan:
  - Ganti halaman dibalik seperti lembar binder, dengan jilid di tepi sidebar (di HP: tepi kiri layar). Urutannya mengikuti menu: maju, lembar lama terayun pergi dan lembar baru sudah ada di bawahnya; mundur, lembar baru terayun masuk di atas yang lama. Lembar selalu buram, jadi dua halaman tidak pernah terlihat saling tembus.
  - Isi halaman pertama yang dibuka muncul berurutan seperti ditempel satu per satu; halaman hasil dibalik langsung utuh, supaya tidak ada dua animasi sekaligus; bagian di bawah layar muncul saat digulir. Kartu jurnal dibagikan seperti kartu sungguhan, stiker ditekan ke kertas.
  - Gerak terus-menerus hanya untuk benda buku tempel dan tokoh: stiker, maskot, api streak, kapsul yang siap dibuka, ikon keadaan kosong, dan lingkaran timer yang bernapas.
  - Semua berhenti lewat "Reduce motion" di Settings, setelan sistem, atau tombol "Pause animations" di halaman depan. Teks yang sedang ditulis pengguna tidak pernah bergerak.
  - Perjalanan maskot di Focus adalah buku pop-up 3D: pohon berdiri saat didekati dan terlipat setelah lewat. Semua bentuk dibuat dari kode dengan warna tema, tanpa berkas model. Tanpa WebGL atau dengan "Reduce motion", yang tampil adalah jalur 2D.
  - Confetti hanya sebagai umpan balik saat menyelesaikan sesuatu. Partikel latar di dalam aplikasi mati secara bawaan; halaman depan memakai daun.
- **Ikon.** Tetap Lucide. Alasannya: 70 lebih kunci ikon tersimpan di data pengguna (ikon note dan kategori), jadi mengganti pustaka berarti migrasi data. Ikon "sparkles" tidak lagi dipakai sebagai tanda fitur.
- **Logo.** Nama "Keepsake" dalam Fraunces. Belum ada logo gambar; ini penanda teks sampai pemilik memutuskan.
- **Stiker dan benda temuan.** SVG gambar sendiri dengan garis cokelat tua dan warna datar, sama dengan maskot. Tiap gambar mewakili isi kartu atau benda yang dibawa pulang. Warnanya tetap di semua tema, karena stiker adalah benda yang ditempel, bukan bagian dari antarmuka.
