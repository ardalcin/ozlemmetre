# Özlem Metre 💨❤️

Tarayıcıda çalışan, mobil uyumlu eğlence uygulaması. Mikrofona üfle, isim yaz,
"özlem puanını" (0–100) gör ve kaydet.

## Çalıştırma

Mikrofon için sayfa **localhost** veya **https** üzerinden açılmalı (tarayıcı
kuralı; dosyayı çift tıklayıp `file://` ile açmak mikrofonu çalıştırmaz).

En kolayı, bu klasörde bir yerel sunucu başlat:

**Python ile:**
```
python -m http.server 8000
```

**Node ile:**
```
npx serve -l 8000
```

Sonra tarayıcıda: **http://localhost:8000**

Windows'ta kolaylık için `basla.bat` dosyasına çift tıklayabilirsin.

## Nasıl oynanır
1. "Üfle ve Ölç" butonuna bas, mikrofon iznini ver.
2. 3 saniye boyunca mikrofona güzelce üfle.
3. Kim üflediyse ismini yaz.
4. Özlem puanın çıkar, geçmişe kaydedilir.

## Telefonda test
Bilgisayarla aynı Wi-Fi'daysan, sunucuyu başlattıktan sonra telefondan
`http://<bilgisayar-ip>:8000` adresine gir. (Bazı tarayıcılar mikrofon için
https ister; bu durumda ilerde Netlify/GitHub Pages gibi ücretsiz bir yere
koyabiliriz.)

## Gizli özellik 🤫
Küçük bir sürprizi var — keşfetmesi sana kalmış. 😏

## Veri
Sonuçlar **ortak bir bulut deposunda** (jsonblob) JSON olarak tutulur; kim
nereden üflerse üflesin herkesin listesinde görünür ve liste ~10 saniyede bir
otomatik tazelenir. (Not: depo ~24 saat hiç işlem görmezse silinebilir.)

## Dosyalar
- `index.html` — ekran iskeleti
- `style.css` — görünüm (mobil öncelikli)
- `app.js` — ses ölçümü, puanlama, kayıt, arayüz
- `docs/superpowers/specs/` — tasarım dokümanı
