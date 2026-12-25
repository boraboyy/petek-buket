# 🌷 Lale & Lilyum — Hiç Solmayan Buket

Gerçek çiçekler solar. Bunlar solmaz.  
Harflerden örülmüş, WebGL ile gerçek zamanlı çizilen 3B **lale ve lilyum buketi**.

## ✨ Özellikler
- **Gerçek zamanlı 3B WebGL motoru**: Harici kütüphane gerektirmez, tek başına tüm modern telefon ve bilgisayar tarayıcılarında çalışır.
- **Lale & Stargazer Lilyum buketi**: Her taç yaprak binlerce küçük harften oluşur ve gizli mesajını (`seni seviyorum`) tekrar tekrar yazar.
- **Dönüşümlü yakın plan**: İlk döngüde lilyum, ikinci döngüde lale yakından açılır; ardından bütün buket ambalajı, kurdelesi, zümrüt yaprakları ve hediye etiketiyle kurulur.
- **Etkileşimli sahne**: Parmağınla veya fareyle buketi istediğin açıya çevirebilirsin.
- **Canlı kod paneli**: Alt bölümde sitenin kendi kaynak kodu akar.
- **3 Renk teması**: `pembe` (varsayılan), `kirmizi`, `beyaz`.

## 🛠️ Kişiselleştirme

Tüm yazılar ve tema ayarları tek bir dosyada: [`js/ayarlar.js`](js/ayarlar.js)

```js
window.AYARLAR = {
  etiket:  "senin için",
  acilis:  "Gerçek çiçekler solar. Bunlar solmaz.",
  kapanis: "Seni seviyorum.",
  mesaj:   "seni seviyorum",
  imza:    "@bora",
  tema:    "pembe", // "pembe" | "kirmizi" | "beyaz"
  giris:   "senin için küçük bir şey hazırladım",
  muzik:   "muzik.mp3",
};
```

Ayrıca link sonuna parametre ekleyerek anlık da değiştirebilirsin:
```
https://KULLANICI_ADIN.github.io/lale-lilyum/?etiket=sevgilim&tema=kirmizi
```

### 🎵 Müzik eklemek (isteğe bağlı)
Proje ana klasörüne `muzik.mp3` adında bir şarkı koyarsan, açılış ekranına dokunulduğunda otomatik olarak çalmaya başlar. Dosya yoksa site sessiz ve hatasız çalışır.

## 🚀 GitHub Pages ile Yayınlama

1. GitHub'da yeni bir **Public** repo oluştur (örnek: `lale-lilyum`).
2. Bu klasördeki tüm dosyaları (`index.html`, `css/`, `js/`, `.nojekyll`, `README.md`) repoya yükle.
3. Repo sayfasında **Settings → Pages** bölümüne gir.
4. **Build and deployment → Source** kısmında **Deploy from a branch** seç, dal olarak `main` ve klasör olarak `/ (root)` seçip **Save**'e tıkla.
5. ~1 dakika içinde siten şu adreste yayında olur:
   ```
   https://KULLANICI_ADIN.github.io/lale-lilyum/
   ```
   Bu linki kız arkadaşına göndermen yeterli ♥
