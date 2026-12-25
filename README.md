# 🌷 Lale & Lilyum — Bora'dan Petek'e

Gerçek çiçekler solar. Bunlar solmaz.  
Harflerden örülmüş, WebGL ile tam ekran gerçek zamanlı çizilen 3B **lale ve lilyum buketi**.

## ✨ Özellikler
- **Tam ekran 3B WebGL buket**: Mobil ve masaüstü ekranlara otomatik uyum sağlar, harici kütüphane gerektirmez.
- **Lale & Stargazer Lilyum**: Her taç yaprak binlerce küçük harften oluşur ve gizli mesajı (`seni seviyorum`) tekrar tekrar yazar.
- **Akış & Kalıcı final**: Açılışta `"Bora'dan Petek'e"` ekranı, dokununca açılan ilk lilyum, `"Gerçek çiçekler solar. Bunlar solmaz."` yazısıyla kurulan tam buket, `"Petek için"` hediye etiketi ve `"Seni seviyorum.♥"` kapanışı. Buket tamamlanınca başa dönmez, ekranda öylece kalır.
- **Etkileşim & Sesler**: Geçişlerde, çiçekler açılırken ve bukete dokunup çevirdikçe yumuşak arp/celesta tınıları çalar (Web Audio API — ekstra dosya gerekmez). Sağ alttan ses kapatılıp açılabilir.

## 🛠️ Kişiselleştirme

Tüm yazılar ve tema ayarları tek dosyada: [`js/ayarlar.js`](js/ayarlar.js)

```js
window.AYARLAR = {
  giris:   "Bora'dan Petek'e",
  etiket:  "Petek için",
  acilis:  "Gerçek çiçekler solar. Bunlar solmaz.",
  kapanis: "Seni seviyorum.",
  mesaj:   "seni seviyorum",
  imza:    "@bora",
  tema:    "pembe", // "pembe" | "kirmizi" | "beyaz"
  ses:     true,
  muzik:   "muzik.mp3",
};
```

### 🎵 Arka plan müziği eklemek (isteğe bağlı)
Proje klasörüne `muzik.mp3` adında bir şarkı koyarsan, açılış ekranına dokunulduğunda otomatik çalmaya başlar. Dosya yoksa site kendi yumuşak geçiş ve dokunma sesleriyle sorunsuz çalışır.

## 🚀 GitHub Pages ile Yayınlama

1. GitHub'da yeni bir **Public** repo oluştur (örnek: `lale-lilyum`).
2. Bu klasördeki dosyaları (`index.html`, `css/`, `js/`, `.nojekyll`, `README.md`) repoya yükle.
3. Repo sayfasında **Settings → Pages** bölümüne gir.
4. **Source** olarak **Deploy from a branch** → `main` → `/ (root)` seçip **Save**'e tıkla.
5. ~1 dakika içinde siten şu adreste yayında olur:
   ```
   https://KULLANICI_ADIN.github.io/lale-lilyum/
   ```
