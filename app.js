/*
 * Özlem Metre
 * Dört bölüm: (1) Ses ölçümü  (2) Puanlama  (3) Kayıt  (4) Arayüz
 */

// ------------------------------------------------------------------
// Ayarlar
// ------------------------------------------------------------------
const OLCUM_SURESI = 3000;      // ms — üfleme dinleme penceresi
const SES_ESIGI = 0.02;         // bu RMS'in üstü "üflüyor" sayılır
const TEPE_MAX = 0.20;          // bu RMS tam güç (1.0) kabul edilir
const ATTACK = 0.30;            // gösterge yumuşatma (0-1, büyük = daha hızlı tepki)
// Ortak bulut depo (jsonblob) — herkesin üflemesi burada toplanır
const STORE_URL =
  "https://jsonblob.com/api/jsonBlob/019f89ff-e676-739c-a2b6-6b9361b52fe4";
const YENILEME_MS = 10000;      // ortak listeyi kaç ms'de bir tazele
const MAX_KAYIT = 200;          // depoda tutulacak en fazla kayıt

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------
// (4) Arayüz — ekran yönetimi
// ------------------------------------------------------------------
const screens = {
  start: document.getElementById("screen-start"),
  measuring: document.getElementById("screen-measuring"),
  name: document.getElementById("screen-name"),
  result: document.getElementById("screen-result"),
  error: document.getElementById("screen-error"),
};

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("is-active"));
  screens[name].classList.add("is-active");
}

// ------------------------------------------------------------------
// Gizli hile — kalbe 3 kez dokun
// ------------------------------------------------------------------
let cheatMode = false;
let heartTaps = [];

document.getElementById("heart").addEventListener("click", () => {
  const now = performance.now();
  heartTaps = heartTaps.filter((t) => now - t < 2000); // son 2 sn
  heartTaps.push(now);
  if (heartTaps.length >= 3) {
    cheatMode = true;
    heartTaps = [];
    console.log("💯 mod hazır"); // dışarıya görsel belirti yok
  }
});

// ------------------------------------------------------------------
// (1) Ses ölçümü
// ------------------------------------------------------------------
// 3 saniye mikrofonu dinler, {peak, activeRatio} döndürür.
// peak: penceredeki en yüksek RMS.  activeRatio: eşiği aşan çerçeve oranı.
async function olc() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.85;
  source.connect(analyser);

  const buf = new Float32Array(analyser.fftSize);
  let peak = 0;          // ham tepe RMS (puanlama için)
  let frames = 0;
  let activeFrames = 0;

  let live = 0;          // yumuşatılmış anlık seviye (0-1)
  let hold = 0;          // tepe-tut: sadece yukarı gider (0-1)

  const gaugeFill = document.getElementById("gauge-fill");
  const countdown = document.getElementById("countdown");
  const mtext = document.getElementById("measuring-text");

  return new Promise((resolve) => {
    const t0 = performance.now();

    function tick() {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);

      peak = Math.max(peak, rms);
      frames++;
      if (rms > SES_ESIGI) activeFrames++;

      // seviye 0-1: yumuşat, sonra tepeyi tut (tırmanıp yukarıda kalır)
      const level = Math.min(1, rms / TEPE_MAX);
      live += (level - live) * ATTACK;
      hold = Math.max(hold, live);

      const pct = Math.round(hold * 100);
      gaugeFill.style.height = pct + "%";
      countdown.textContent = pct;   // ortadaki sayı = dolum yüzdesi

      const kalan = Math.ceil((OLCUM_SURESI - (performance.now() - t0)) / 1000);
      mtext.textContent = `ÜFLEEE 💨  ·  ${Math.max(0, kalan)} sn`;

      if (performance.now() - t0 < OLCUM_SURESI) {
        requestAnimationFrame(tick);
      } else {
        stream.getTracks().forEach((tr) => tr.stop());
        ctx.close();
        resolve({ peak, activeRatio: frames ? activeFrames / frames : 0 });
      }
    }
    requestAnimationFrame(tick);
  });
}

// ------------------------------------------------------------------
// (2) Puanlama
// ------------------------------------------------------------------
function puanHesapla({ peak, activeRatio }) {
  if (cheatMode) {
    cheatMode = false;
    return 100; // hep 100 — 100 sadece buradan çıkar
  }

  // hiç üflenmedi
  if (peak < SES_ESIGI) return 0;

  const strengthNorm = Math.min(1, peak / TEPE_MAX);
  const base = (0.6 * strengthNorm + 0.4 * activeRatio) * 100;
  const rastgele = (Math.random() * 2 - 1) * 15; // -15..+15
  const puan = Math.round(base + rastgele);
  return Math.max(1, Math.min(99, puan)); // normal ölçüm en fazla 99
}

function mesajSec(puan) {
  if (puan === 100) return "SINIRSIZ ÖZLEM ❤️‍🔥 Ölçü aleti bozuldu!";
  if (puan >= 80) return "Çoook özlemişsin 🥺";
  if (puan >= 60) return "Bayağı özlemişsin 💛";
  if (puan >= 40) return "Fena özlememişsin, idare eder 😌";
  if (puan >= 20) return "Az buçuk özlemişsin 🙃";
  if (puan >= 1) return "Özlemek de neymiş 🙄 Neredeyse hiç!";
  return "Hiç üflemedin galiba? 😅";
}

// ------------------------------------------------------------------
// (3) Kayıt — ortak bulut depo (jsonblob)
// ------------------------------------------------------------------
async function uzaktanOku() {
  const res = await fetch(STORE_URL, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("okuma hatası");
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function uzaktanYaz(kayitlar) {
  const res = await fetch(STORE_URL, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(kayitlar),
  });
  if (!res.ok) throw new Error("yazma hatası");
}

// Yeni kaydı ekler: önce güncel listeyi çek, başa ekle, geri yaz.
async function kayitEkle(isim, puan) {
  let kayitlar = [];
  try {
    kayitlar = await uzaktanOku();
  } catch { /* depoya ulaşılamadı, boş listeyle devam */ }

  kayitlar.unshift({ isim, puan, tarih: new Date().toISOString() });
  kayitlar = kayitlar.slice(0, MAX_KAYIT);
  await uzaktanYaz(kayitlar); // hata olursa yukarı fırlar
  ciz(kayitlar);
}

// Ortak listeyi depodan çekip ekrana çizer (sessizce, hata olursa dokunmaz).
async function gecmisiYenile() {
  try {
    ciz(await uzaktanOku());
  } catch { /* geçici bağlantı sorunu — mevcut liste kalsın */ }
}

function ciz(kayitlar) {
  const list = document.getElementById("history-list");
  const empty = document.getElementById("history-empty");
  list.innerHTML = "";
  empty.style.display = kayitlar.length ? "none" : "block";

  kayitlar.slice(0, 30).forEach((k) => {
    const li = document.createElement("li");
    const tarih = tarihBicimle(k.tarih);
    li.innerHTML =
      `<span class="name">${escapeHtml(k.isim)}</span>` +
      `<span class="score">${k.puan} <small style="color:var(--muted);font-weight:400">· ${tarih}</small></span>`;
    list.appendChild(li);
  });
}

// Tarihi her tarayıcıda kesin "GG.AA SS:dd" (örn. 22.07 16:20) olarak yazar
function tarihBicimle(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

// Temizle — DİKKAT: ortak liste herkeste silinir
document.getElementById("btn-clear").addEventListener("click", async () => {
  if (confirm("Ortak liste HERKESTE silinecek. Emin misin?")) {
    try {
      await uzaktanYaz([]);
      ciz([]);
    } catch {
      alert("Silinemedi, bağlantıyı kontrol et.");
    }
  }
});

// ------------------------------------------------------------------
// Akış bağlama
// ------------------------------------------------------------------
let sonPuan = 0;

async function baslat() {
  showScreen("measuring");
  document.getElementById("gauge-fill").style.height = "0%";
  document.getElementById("countdown").textContent = "0";
  document.getElementById("measuring-text").textContent = "Hazır ol...";

  try {
    // mikrofon iznini önce al (ilk turda buradan sorar)
    await sleep(700);
    const olcum = await olc();
    sonPuan = puanHesapla(olcum);
    document.getElementById("input-name").value = "";
    showScreen("name");
    document.getElementById("input-name").focus();
  } catch (err) {
    document.getElementById("error-text").textContent =
      "Mikrofona ulaşamadım. İzin verdiğinden ve sayfanın https/localhost'ta açıldığından emin ol.";
    showScreen("error");
  }
}

function sonucuGoster() {
  const isim = document.getElementById("input-name").value.trim() || "İsimsiz";

  document.getElementById("result-name").textContent = isim;
  document.getElementById("result-message").textContent = mesajSec(sonPuan);
  showScreen("result");

  // ortak depoya arka planda kaydet (sonucu bekletmeden)
  kayitEkle(isim, sonPuan).catch(() => {
    document.getElementById("result-name").textContent =
      isim + " (kaydedilemedi, bağlantı yok)";
  });

  // puan sayaç animasyonu
  const el = document.getElementById("result-score");
  let cur = 0;
  const step = Math.max(1, Math.round(sonPuan / 30));
  const timer = setInterval(() => {
    cur = Math.min(sonPuan, cur + step);
    el.textContent = cur;
    if (cur >= sonPuan) clearInterval(timer);
  }, 30);
}

document.getElementById("btn-start").addEventListener("click", baslat);
document.getElementById("btn-retry").addEventListener("click", baslat);
document.getElementById("btn-again").addEventListener("click", () => {
  showScreen("start");
  gecmisiYenile();
});
document.getElementById("btn-name").addEventListener("click", sonucuGoster);
document.getElementById("input-name").addEventListener("keydown", (e) => {
  if (e.key === "Enter") sonucuGoster();
});

// başlangıç: ortak listeyi çek + periyodik tazele (başkasının üflemesi belirsin)
gecmisiYenile();
setInterval(gecmisiYenile, YENILEME_MS);
