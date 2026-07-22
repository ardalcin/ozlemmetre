# Özlem Metre — Tasarım (Spec)

Tarih: 2026-07-22

## Amaç
Tarayıcıda çalışan, tamamen mobil uyumlu, tek sayfalık eğlence uygulaması.
Kullanıcı mikrofona üfler, isim sorulur, 0–100 arası "özlem puanı" verilir ve
sonuç kaydedilir. Alkol metrenin şakacı "özlem" versiyonu.

## Kullanıcı akışı
1. **Açılış** — Başlık "Özlem Metre", ortada kalp/metre, "Üfle ve Ölç" butonu.
   İlk ölçümde mikrofon izni istenir.
2. **Üfleme** — ~3 saniye mikrofon dinlenir; geri sayım + animasyon. Sesin
   şiddeti (güç) ve süresi ölçülür.
3. **Puan** — Güç + süre bir taban puana çevrilir, üstüne biraz rastgelelik
   eklenir → 0–100.
4. **İsim** — "Kim üfledi?" input'u.
5. **Sonuç** — Animasyonlu gösterge + puana göre esprili mesaj.
6. **Kayıt** — `{isim, puan, tarih}` saklanır; geçmiş listesi + "JSON indir".

## Puanlama mantığı
- `strengthNorm` = ölçüm penceresindeki tepe RMS'in 0..1'e normalize hâli.
- `durationNorm` = eşiği aşan çerçevelerin oranı (0..1).
- `base = (0.6*strengthNorm + 0.4*durationNorm) * 100`
- `puan = clamp(base + rastgele(-15..+15), 1, 99)`
- 100 puanı **yalnızca gizli hile** ile çıkar; normal ölçüm en fazla 99 verir
  (100'ü özel kılmak için).
- Çok düşük ses → "Hiç üflemedin galiba?" mesajı.

## Gizli hile (hep 100)
Üflemeden **önce** açılış ekranındaki kalbe **3 kez** (her dokunuş arası < 2 sn)
dokununca `cheatMode` kurulur. O turda ölçüm ne olursa olsun puan **100** çıkar.
Dışarıya hiçbir görsel belirti verilmez; kullanımdan sonra sıfırlanır.

## Sonuç mesajları (bantlar)
- 100: "SINIRSIZ ÖZLEM ❤️‍🔥 Ölçü aleti bozuldu!"
- 80–99: "Çoook özlemişsin 🥺"
- 60–79: "Bayağı özlemişsin 💛"
- 40–59: "Fena özlememişsin, idare eder 😌"
- 20–39: "Az buçuk özlemişsin 🙃"
- 1–19: "Özlemek de neymiş 🙄 Neredeyse hiç!"
- 0 / üflenmedi: "Hiç üflemedin galiba? 😅"

## Veri saklama
- Tarayıcı `localStorage`, anahtar `ozlemMetreSonuclar` → JSON dizisi.
- Her kayıt: `{ isim, puan, tarih }` (tarih ISO string).
- "JSON indir" butonu Blob ile `.json` dosyası dışa aktarır.

## Teknik yapı
Build yok. Üç dosya, her biri tek işe odaklı:
- `index.html` — ekran iskeleti (start / measuring / name / result bölümleri).
- `style.css` — mobil öncelikli, dokunma dostu görünüm.
- `app.js` — dört net bölüm: ses ölçümü, puanlama, kayıt, arayüz.

Ses: `getUserMedia` + Web Audio API `AnalyserNode` ile RMS ölçümü.

## Çalıştırma notu
Mikrofon için sayfa **https** veya **localhost** üzerinden açılmalı (tarayıcı
güvenlik kuralı). Geliştirme için küçük bir yerel sunucu; paylaşım için ilerde
GitHub Pages / Netlify. `README.md` ile çalıştırma adımları verilir.

## Kapsam dışı (v1)
- Paylaşım butonu / link ile karşılaştırma (sonraki sürüm).
- Sunucu tarafı / hesap / veritabanı.
