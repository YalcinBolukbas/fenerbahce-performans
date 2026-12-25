// Ekranların ortak kullandığı hesaplar.
// Puanların kendisi veritabanındaki görünümlerde (vw_...) hesaplanır, burada özetlenir.

const MEVKILER = { 1: "Kaleci", 2: "Defans", 3: "Orta saha", 4: "Forvet" };

function ortalama(dizi) {
    const d = dizi.filter(x => x !== null && x !== undefined && !Number.isNaN(x));
    return d.length ? d.reduce((a, b) => a + b, 0) / d.length : null;
}

function toplam(dizi) {
    return dizi.reduce((a, b) => a + (b || 0), 0);
}

// En küçük kareler yöntemiyle doğrunun eğimi: her hafta ortalama kaç puan değişiyor?
function egim(degerler) {
    const n = degerler.length;
    if (n < 2) return 0;
    const xOrt = (n - 1) / 2;
    const yOrt = ortalama(degerler);
    let pay = 0, payda = 0;
    degerler.forEach((y, x) => {
        pay += (x - xOrt) * (y - yOrt);
        payda += (x - xOrt) ** 2;
    });
    return pay / payda;
}

function yas(dogumTarihi, bugun = veriTarihi()) {
    const [dy, da, dg] = dogumTarihi.split("-").map(Number);
    const [y, a, g] = bugun.split("-").map(Number);
    return y - dy - (a < da || (a === da && g < dg) ? 1 : 0);
}

// Sistemdeki en son kaydın tarihi. "Son 8 hafta" gibi süreler buna göre hesaplanır.
function veriTarihi() {
    return tekSatir(`SELECT MAX(t) AS t FROM (
        SELECT MAX(Tarih) AS t FROM Antrenmanlar UNION ALL SELECT MAX(Tarih) FROM Maclar
        UNION ALL SELECT MAX(Tarih) FROM FizikselOlcumler)`).t;
}

function haftaListesi() {
    return sorgu("SELECT DISTINCT HaftaBasi FROM vw_HaftalikPuan ORDER BY HaftaBasi").map(h => h.HaftaBasi);
}

// En az 3 antrenmanı girilmiş haftalar. Yeni başlayan hafta yarım olduğu için
// yük hesabına ve yapay zekâ analizine katılmaz, yoksa yük olduğundan düşük görünür.
function tamHaftalar() {
    return new Set(sorgu(`SELECT date(Tarih, 'weekday 0', '-6 days') AS HaftaBasi FROM Antrenmanlar
                          GROUP BY HaftaBasi HAVING COUNT(*) >= 3`).map(h => h.HaftaBasi));
}

function haftaninSonu(haftaBasi) {
    const t = new Date(haftaBasi + "T12:00:00Z");
    t.setUTCDate(t.getUTCDate() + 6);
    return t.toISOString().slice(0, 10);
}

// Seçilen dönemin ve karşılaştırma için bir önceki dönemin başlangıç-bitiş tarihleri
function donem(haftaSayisi) {
    const haftalar = haftaListesi();
    const n = haftaSayisi || haftalar.length;
    const son = haftalar.slice(-n);
    const onceki = haftalar.slice(-2 * n, -n);
    const aralik = h => h.length ? { bas: h[0], son: haftaninSonu(h[h.length - 1]), haftalar: h } : null;
    return { simdi: aralik(son), onceki: onceki.length === n ? aralik(onceki) : null };
}

function oyuncular(yalnizAktif = true) {
    return sorgu(`SELECT o.*, o.Ad || ' ' || o.Soyad AS AdSoyad, m.MevkiAdi
                  FROM Oyuncular o JOIN Mevkiler m ON m.MevkiId = o.MevkiId
                  ${yalnizAktif ? "WHERE o.Aktif = 1" : ""}
                  ORDER BY o.MevkiId, o.FormaNo`);
}

function oyuncuBul(id) {
    return tekSatir(`SELECT o.*, o.Ad || ' ' || o.Soyad AS AdSoyad, m.MevkiAdi
                     FROM Oyuncular o JOIN Mevkiler m ON m.MevkiId = o.MevkiId WHERE o.OyuncuId = ?`, [id]);
}

// Bir dönemdeki oyuncu özetleri: raporlar, oyuncu listesi ve panel aynı fonksiyonu kullanır
function oyuncuOzetleri(aralik) {
    const puan = grupla(sorgu(`SELECT * FROM vw_HaftalikPuan WHERE HaftaBasi BETWEEN ? AND ?
                               ORDER BY HaftaBasi`, [aralik.bas, aralik.son]));
    const mac = grupla(sorgu(`SELECT * FROM vw_MacPuani WHERE Tarih BETWEEN ? AND ?`, [aralik.bas, aralik.son]));
    const tam = tamHaftalar();
    return oyuncular().map(o => {
        const p = puan[o.OyuncuId] || [], m = mac[o.OyuncuId] || [];
        const katildi = toplam(p.map(x => x.Katildi)), katilmadi = toplam(p.map(x => x.Katilmadi));
        const pas = toplam(m.map(x => x.Pas));
        return {
            ...o,
            puan: ortalama(p.map(x => x.Puan)),
            macPuani: ortalama(p.map(x => x.MacPuani)),
            antrenmanPuani: ortalama(p.map(x => x.AntrenmanPuani)),
            fizikselPuan: ortalama(p.map(x => x.FizikselPuan)),
            yuk: ortalama(p.filter(x => tam.has(x.HaftaBasi)).map(x => x.Yuk)),
            egim: egim(p.map(x => x.Puan)),
            devamlilik: katildi + katilmadi ? 100 * katildi / (katildi + katilmadi) : null,
            katildi, katilmadi,
            mac: m.length,
            dakika: toplam(m.map(x => x.Dakika)),
            gol: toplam(m.map(x => x.Gol)),
            asist: toplam(m.map(x => x.Asist)),
            pas, basariliPas: toplam(m.map(x => x.BasariliPas)),
            pasIsabeti: pas ? 100 * toplam(m.map(x => x.BasariliPas)) / pas : null,
            seri: p.map(x => x.Puan),
        };
    });
}

function grupla(satirlar, alan = "OyuncuId") {
    const g = {};
    satirlar.forEach(s => (g[s[alan]] = g[s[alan]] || []).push(s));
    return g;
}

// Yönetim panelindeki 8 gösterge (KPI)
function gostergeler(aralik, mevkiId) {
    const o = oyuncuOzetleri(aralik).filter(x => !mevkiId || x.MevkiId === mevkiId);
    const maclar = sorgu("SELECT * FROM Maclar WHERE Tarih BETWEEN ? AND ?", [aralik.bas, aralik.son]);
    const galibiyet = maclar.filter(m => m.AttigiGol > m.YedigiGol).length;
    const beraberlik = maclar.filter(m => m.AttigiGol === m.YedigiGol).length;
    const katildi = toplam(o.map(x => x.katildi)), katilmadi = toplam(o.map(x => x.katilmadi));
    const pas = toplam(o.map(x => x.pas));
    const puanli = o.filter(x => x.seri.length > 1);
    return {
        puan: ortalama(o.flatMap(x => x.seri)),
        devamlilik: katildi + katilmadi ? 100 * katildi / (katildi + katilmadi) : null,
        macBasiPuan: maclar.length ? (3 * galibiyet + beraberlik) / maclar.length : null,
        macBasiGol: maclar.length ? toplam(maclar.map(m => m.AttigiGol)) / maclar.length : null,
        yenenGol: maclar.length ? toplam(maclar.map(m => m.YedigiGol)) / maclar.length : null,
        pasIsabeti: pas ? 100 * toplam(o.map(x => x.basariliPas)) / pas : null,
        yuk: ortalama(o.map(x => x.yuk)),
        gelisenOran: puanli.length ? 100 * puanli.filter(x => x.egim > 0).length / puanli.length : null,
        macSayisi: maclar.length, galibiyet, beraberlik, maglubiyet: maclar.length - galibiyet - beraberlik,
    };
}

// Oyuncunun belirli bir tarihe kadarki son testi: her ölçümün değeri ve puanı
function sonOlcumler(oyuncuId) {
    return sorgu(`SELECT p.* FROM vw_OlcumPuani p
                  WHERE p.OyuncuId = ? AND p.Tarih = (SELECT MAX(Tarih) FROM FizikselOlcumler
                        WHERE OyuncuId = p.OyuncuId AND OlcumTuruId = p.OlcumTuruId)
                  ORDER BY p.OlcumTuruId`, [oyuncuId]);
}

// ---------- Yazdırma yardımcıları ----------

const AYLAR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

function sayi(x, basamak = 1) {
    if (x === null || x === undefined || Number.isNaN(x)) return "–";
    return x.toLocaleString("tr-TR", { minimumFractionDigits: basamak, maximumFractionDigits: basamak });
}

function yuzde(x, basamak = 0) {
    return x === null || x === undefined ? "–" : "%" + sayi(x, basamak);
}

function isaretli(x, basamak = 1) {
    if (x === null || x === undefined) return "–";
    const yuvarlak = Number(x.toFixed(basamak));
    return (yuvarlak > 0 ? "+" : yuvarlak < 0 ? "−" : "") + sayi(Math.abs(yuvarlak), basamak);
}

function tarih(t) {
    const [y, a, g] = t.split("-");
    return `${Number(g)} ${AYLAR[a - 1]} ${y}`;
}

function kisaTarih(t) {
    const [, a, g] = t.split("-");
    return `${Number(g)} ${AYLAR[a - 1]}`;
}

// Kullanıcının yazdığı metin sayfaya HTML olarak karışmasın
function guvenli(metin) {
    return String(metin ?? "").replace(/[&<>"']/g, k => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[k]);
}
