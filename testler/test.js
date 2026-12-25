// Otomatik testler. Çalıştırma: node --test testler/test.js   (Node.js 20 veya üstü)
// Sitenin kendi dosyaları yüklenir, hesaplar elle bulunan sonuçlarla karşılaştırılır.

const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const KOK = path.join(__dirname, "..");
const oku = d => fs.readFileSync(path.join(KOK, d), "utf8");
const yakin = (a, b, pay = 0.001) => assert.ok(Math.abs(a - b) < pay, `${a} yerine ${b} bekleniyordu`);
let s;      // sitenin fonksiyonları

before(async () => {
    const depo = {};
    const ortam = vm.createContext({
        console, TextEncoder, crypto: globalThis.crypto, atob, btoa, bildir() {},
        initSqlJs: require(path.join(KOK, "kutuphane/sql.js")),
        localStorage: { getItem: k => depo[k] ?? null, setItem: (k, v) => { depo[k] = v; }, removeItem: k => { delete depo[k]; } },
        sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    });
    const dosyalar = ["js/veri/ornek-veri.js", "js/veri/model.js", "js/veritabani.js", "js/hesaplar.js", "js/yapayzeka.js", "js/powerbi.js", "js/veri/fotograflar.js", "js/oturum.js"];
    vm.runInContext(dosyalar.map(oku).join("\n") + `
        this.site = { veritabaniniAc, sorgu, tekSatir, kaydet, depodanOku, egim, ortalama, yas, donem, gostergeler, oyuncuOzetleri, sonOlcumler, analizEt,
                      tumAnalizler, powerBiVerisi, girisYap, guvenli, sayi, isaretli, calistir: (q, d) => vt.run(q, d), MODEL };`, ortam);
    s = ortam.site;
    await s.veritabaniniAc();
});

// ---------- Veri seti ----------

test("Veri setinde 24 oyuncu, 80 antrenman ve 18 maç var", () => {
    assert.equal(s.tekSatir("SELECT COUNT(*) n FROM Oyuncular").n, 24);
    assert.equal(s.tekSatir("SELECT COUNT(*) n FROM Antrenmanlar").n, 80);
    assert.equal(s.tekSatir("SELECT COUNT(*) n FROM Maclar").n, 18);
});

test("Yabancı anahtarlarda kopuk kayıt yok", () => {
    assert.equal(s.sorgu("PRAGMA foreign_key_check").length, 0);
});

test("Her maçta oyuncuların toplam süresi 990 dakika (11 × 90)", () => {
    assert.equal(s.sorgu("SELECT MacId FROM MacIstatistikleri GROUP BY MacId HAVING SUM(Dakika) <> 990").length, 0);
});

test("Oyuncu golleri takım skoruyla aynı, asist golden fazla değil", () => {
    assert.equal(s.sorgu(`SELECT m.MacId FROM Maclar m JOIN MacIstatistikleri i ON i.MacId = m.MacId
                          GROUP BY m.MacId HAVING SUM(i.Gol) <> m.AttigiGol OR SUM(i.Asist) > m.AttigiGol`).length, 0);
});

test("Her mevkinin test ağırlıkları toplamı 100", () => {
    assert.equal(s.sorgu("SELECT MevkiId FROM MevkiAgirliklari GROUP BY MevkiId HAVING SUM(Agirlik) <> 100").length, 0);
});

test("Her oyuncunun fotoğraf dosyası var", () => {
    s.sorgu("SELECT Fotograf FROM Oyuncular").forEach(o => assert.ok(fs.existsSync(path.join(KOK, o.Fotograf)), o.Fotograf));
});

// ---------- Veritabanı kuralları ----------

test("Aynı forma numarası iki aktif oyuncuya verilemez", () => {
    assert.throws(() => s.kaydet(() => s.calistir("INSERT INTO Oyuncular (FormaNo, Ad, Soyad, MevkiId, DogumTarihi) VALUES (10, 'A', 'B', 3, '2000-01-01')")), /UNIQUE/);
});

test("Başarılı pas toplam pastan fazla olamaz", () => {
    assert.throws(() => s.kaydet(() => s.calistir("UPDATE MacIstatistikleri SET BasariliPas = Pas + 1 WHERE IstatistikId = 1")), /CHECK/);
});

test("Zorluk 1-10 dışında olamaz, olmayan oyuncuya kayıt açılamaz", () => {
    assert.throws(() => s.kaydet(() => s.calistir("UPDATE AntrenmanKatilimlari SET Zorluk = 11 WHERE KatilimId = 1")), /CHECK/);
    assert.throws(() => s.kaydet(() => s.calistir("INSERT INTO FizikselOlcumler (OyuncuId, OlcumTuruId, Tarih, Deger) VALUES (999, 1, '2026-12-21', 4)")), /FOREIGN KEY/);
});

test("İşlemin bir adımı hata verirse hiçbir adım kaydedilmez", () => {
    const once = s.tekSatir("SELECT COUNT(*) n FROM Maclar").n;
    assert.throws(() => s.kaydet(() => {
        s.calistir("INSERT INTO Maclar (Tarih, Rakip, Saha, AttigiGol, YedigiGol) VALUES ('2026-12-26', 'Deneme', 'İç saha', 1, 0)");
        s.calistir("INSERT INTO MacIstatistikleri (MacId, OyuncuId, Dakika) VALUES (last_insert_rowid(), 1, 500)");
    }), /CHECK/);
    assert.equal(s.tekSatir("SELECT COUNT(*) n FROM Maclar").n, once);
});

// ---------- Puan hesapları (beklenen değerler elle hesaplandı) ----------

test("Test puanı: 4,20 sn'lik 30 m sprint 50 puandır", () => {
    s.kaydet(() => s.calistir("INSERT INTO FizikselOlcumler (OyuncuId, OlcumTuruId, Tarih, Deger) VALUES (4, 1, '2027-01-06', 4.2)"));
    yakin(s.tekSatir("SELECT Puan FROM vw_OlcumPuani WHERE Tarih = '2027-01-06'").Puan, 50);
    s.kaydet(() => s.calistir("UPDATE FizikselOlcumler SET Deger = 3.5 WHERE Tarih = '2027-01-06'"));
    assert.equal(s.tekSatir("SELECT Puan FROM vw_OlcumPuani WHERE Tarih = '2027-01-06'").Puan, 100);     // aralık dışı 100'de kalır
    s.kaydet(() => s.calistir("DELETE FROM FizikselOlcumler WHERE Tarih = '2027-01-06'"));
});

test("Maç, antrenman ve haftalık puan formülleri", () => {
    // Muriqi (22): 90 dk, 1 gol, 1 asist, 3 isabetli şut, 40 pasın 32'si, 2 top kapma
    // Maç puanı = 55 + 9 + 6 + 2×2 + 3×2 + 0,8×(80−75) = 84
    // Antrenman puanı = 0,7×80 + 0,3×100 = 86,   yük = 7 × 60 = 420
    s.kaydet(() => {
        s.calistir("INSERT INTO Maclar (MacId, Tarih, Rakip, Saha, AttigiGol, YedigiGol) VALUES (900, '2027-01-10', 'Deneme', 'İç saha', 1, 0)");
        s.calistir("INSERT INTO MacIstatistikleri (MacId, OyuncuId, Dakika, Gol, Asist, IsabetliSut, Pas, BasariliPas, TopKapma) VALUES (900, 22, 90, 1, 1, 3, 40, 32, 2)");
        s.calistir("INSERT INTO Antrenmanlar (AntrenmanId, Tarih, TurId, SureDk) VALUES (900, '2027-01-05', 1, 60)");
        s.calistir("INSERT INTO AntrenmanKatilimlari (AntrenmanId, OyuncuId, Durum, Zorluk, KosuKm, AntrenorPuani) VALUES (900, 22, 'Katıldı', 7, 5, 8)");
    });
    const h = s.tekSatir("SELECT * FROM vw_HaftalikPuan WHERE OyuncuId = 22 AND HaftaBasi = '2027-01-04'");
    yakin(h.MacPuani, 84); yakin(h.AntrenmanPuani, 86); assert.equal(h.Yuk, 420);
    yakin(h.Puan, 84 * 0.4 + 86 * 0.3 + h.FizikselPuan * 0.3);
    s.kaydet(() => { s.calistir("DELETE FROM Maclar WHERE MacId = 900"); s.calistir("DELETE FROM Antrenmanlar WHERE AntrenmanId = 900"); });
});

test("İzinli gün devamlılığı düşürmez, katılmadığı gün düşürür", () => {
    const o = s.oyuncuOzetleri(s.donem(0).simdi).find(x => x.OyuncuId === 1);
    yakin(o.devamlilik, 100 * o.katildi / (o.katildi + o.katilmadi));
    const izinli = s.tekSatir("SELECT COUNT(*) n FROM AntrenmanKatilimlari WHERE OyuncuId = 1 AND Durum = 'İzinli'").n;
    assert.equal(o.katildi + o.katilmadi + izinli, 80);
});

test("Bütün haftalık puanlar 0-100 arasında", () => {
    assert.equal(s.sorgu("SELECT 1 FROM vw_HaftalikPuan WHERE Puan IS NULL OR Puan < 0 OR Puan > 100").length, 0);
});

test("Eğim ve yaş hesabı", () => {
    yakin(s.egim([60, 62, 64, 66]), 2);
    yakin(s.egim([70, 70, 70]), 0);
    assert.equal(s.yas("2000-12-26", "2026-12-25"), 25);
    assert.equal(s.yas("2000-12-25", "2026-12-25"), 26);
});

test("Göstergeler: sezon sonucu 11 galibiyet, 2 beraberlik, 5 mağlubiyet", () => {
    const g = s.gostergeler(s.donem(0).simdi, 0);
    assert.deepEqual([g.galibiyet, g.beraberlik, g.maglubiyet], [11, 2, 5]);
    yakin(g.macBasiPuan, 35 / 18);
    yakin(g.puan, s.tekSatir("SELECT AVG(Puan) p FROM vw_HaftalikPuan").p);
});

// ---------- Yapay zekâ ----------

test("Sitedeki tahminler Python'daki sonuçlarla aynı", () => {
    const beklenen = JSON.parse(oku("testler/beklenen_tahminler.json"));
    assert.equal(beklenen.length, 24);
    for (const b of beklenen) {
        const a = s.analizEt(b.OyuncuId);
        yakin(a.risk, b.Risk, 0.01);
        yakin(a.tahmin, b.Tahmin, 0.01);
    }
});

test("Yeni başlayan yarım hafta, risk analizini değiştirmez", () => {
    const once = s.analizEt(8).risk;
    s.kaydet(() => {
        s.calistir("INSERT INTO Antrenmanlar (AntrenmanId, Tarih, TurId, SureDk) VALUES (901, '2026-12-21', 1, 60)");
        s.calistir("INSERT INTO AntrenmanKatilimlari (AntrenmanId, OyuncuId, Durum, Zorluk, KosuKm, AntrenorPuani) VALUES (901, 8, 'Katıldı', 6, 5, 7)");
    });
    yakin(s.analizEt(8).risk, once);
    s.kaydet(() => s.calistir("DELETE FROM Antrenmanlar WHERE AntrenmanId = 901"));
});

test("Analizler riske göre sıralı, her oyuncuda neden ve öneri var", () => {
    const l = s.tumAnalizler();
    assert.equal(l.length, 24);
    l.forEach((o, i) => { assert.ok(o.analiz.neden && o.analiz.oneriler.length); if (i) assert.ok(l[i - 1].analiz.risk >= o.analiz.risk); });
});

// ---------- Giriş ve güvenlik ----------

test("Doğru parola kabul edilir, yanlış parola reddedilir", async () => {
    assert.equal(await s.girisYap("yonetici", "Yonetici123"), true);
    assert.equal(await s.girisYap("yonetici", "yonetici123"), false);
    assert.equal(await s.girisYap("' OR 1=1 --", "x"), false);
});

// ---------- Power BI verisi ----------

test("Power BI dosyasından hesaplanan göstergeler paneldekiyle aynı", () => {
    const v = JSON.parse(JSON.stringify(s.powerBiVerisi())), g = s.gostergeler(s.donem(8).simdi, 0);
    const haftalar = new Set(v.Donemler.filter(d => d.Donem === "Son 8 hafta").map(d => d.HaftaBasi));
    const sec = tablo => v[tablo].filter(x => haftalar.has(x.HaftaBasi)), topla = (d, alan) => d.reduce((t, x) => t + x[alan], 0);
    const puan = sec("HaftalikPuan"), mac = sec("Maclar"), macNo = new Set(mac.map(m => m.MacId));
    const ist = v.MacIstatistikleri.filter(i => macNo.has(i.MacId));
    yakin(topla(puan, "Puan") / puan.length, g.puan);
    yakin(100 * topla(puan, "Katildi") / (topla(puan, "Katildi") + topla(puan, "Katilmadi")), g.devamlilik);
    yakin(topla(mac, "Puan") / mac.length, g.macBasiPuan);
    yakin(topla(mac, "AttigiGol") / mac.length, g.macBasiGol);
    yakin(100 * topla(ist, "BasariliPas") / topla(ist, "Pas"), g.pasIsabeti);
    yakin(topla(puan, "Yuk") / puan.length, g.yuk);
    assert.equal(v.RiskAnalizi.filter(r => r.RiskSeviyesi === "Yüksek").length, 7);
});

test("Power BI dosyasında parola yok ve kayıt sayıları veritabanıyla aynı", () => {
    const v = s.powerBiVerisi();
    assert.ok(!/parola/i.test(JSON.stringify(v)));
    for (const t of ["Oyuncular", "AntrenmanKatilimlari", "Maclar", "MacIstatistikleri"]) assert.equal(v[t].length, s.tekSatir(`SELECT COUNT(*) n FROM ${t}`).n, t);
    assert.ok(v.Oyuncular.every(o => o.Fotograf.startsWith("data:image/jpeg;base64,") && o.Fotograf.length < 32000));
    assert.equal(v.FizikselTestler.length, s.tekSatir("SELECT COUNT(*) n FROM FizikselOlcumler").n);
});

test("Parola veritabanında düz metin durmaz, girilen metin HTML olarak çalışmaz", () => {
    s.sorgu("SELECT ParolaOzeti FROM Kullanicilar").forEach(k => assert.match(k.ParolaOzeti, /^[0-9a-f]{64}$/));
    assert.equal(s.guvenli("<img onerror=x>"), "&lt;img onerror=x&gt;");
});

test("Kayıtlar tarayıcı deposundan geri okunabiliyor", () => {
    s.kaydet(() => s.calistir("UPDATE Oyuncular SET BoyCm = 189 WHERE OyuncuId = 1"));
    const kayit = s.depodanOku();
    assert.equal(Buffer.from(kayit.slice(0, 15)).toString(), "SQLite format 3");
});

test("Sayılar Türkçe biçimde yazılır", () => {
    assert.equal(s.sayi(1234.5, 1), "1.234,5");
    assert.equal(s.isaretli(-0.04, 1), "0,0");
    assert.equal(s.isaretli(1.25, 1), "+1,3");
});
