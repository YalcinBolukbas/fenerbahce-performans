// Power BI raporunun okuduğu veri dosyasını hazırlar.
// Tablolar ve görünümler tek bir JSON dosyasına yazılır, Power BI "Yenile" denince bu dosyayı okur.

function powerBiVerisi() {
    const kadro = oyuncular();
    const kadroda = `OyuncuId IN (${kadro.map(o => o.OyuncuId).join(",") || "NULL"})`;
    const haftaBasi = alan => `date(${alan}, 'weekday 0', '-6 days')`;
    const tam = tamHaftalar();
    const haftalar = haftaListesi();

    return {
        Oyuncular: kadro.map(o => ({
            OyuncuId: o.OyuncuId, FormaNo: o.FormaNo, AdSoyad: o.AdSoyad, MevkiSira: o.MevkiId, Mevki: o.MevkiAdi, MevkiDetay: o.MevkiDetay,
            DogumTarihi: o.DogumTarihi, Yas: yas(o.DogumTarihi), BoyCm: o.BoyCm, Fotograf: FOTOGRAFLAR[o.Fotograf] || o.Fotograf,
        })),
        Haftalar: haftalar.map((h, i) => ({ HaftaBasi: h, HaftaNo: i + 1, Hafta: kisaTarih(h), TamHafta: tam.has(h) ? 1 : 0 })),
        // Panelde seçilen dönemin hangi haftaları kapsadığı
        Donemler: [["Son 4 hafta", 4], ["Son 8 hafta", 8], ["Tüm sezon", haftalar.length]].flatMap(([ad, n], i) =>
            haftalar.slice(-n).map(h => ({ Donem: ad, DonemSira: i + 1, HaftaBasi: h }))),
        HaftalikPuan: sorgu(`SELECT OyuncuId, HaftaBasi, MacPuani, AntrenmanPuani, FizikselPuan, Puan, Katildi, Katilmadi, Yuk, MacDakika
                             FROM vw_HaftalikPuan WHERE ${kadroda} ORDER BY OyuncuId, HaftaBasi`),
        AntrenmanKatilimlari: sorgu(`SELECT k.OyuncuId, ${haftaBasi("a.Tarih")} AS HaftaBasi, k.AntrenmanId, a.Tarih, t.TurAdi AS Tur, a.SureDk,
                                            k.Durum, k.Zorluk, k.Zorluk * a.SureDk AS Yuk, k.KosuKm, k.AntrenorPuani
                                     FROM AntrenmanKatilimlari k JOIN Antrenmanlar a ON a.AntrenmanId = k.AntrenmanId
                                     JOIN AntrenmanTurleri t ON t.TurId = a.TurId WHERE k.${kadroda} ORDER BY a.Tarih, k.OyuncuId`),
        Maclar: sorgu(`SELECT MacId, ${haftaBasi("Tarih")} AS HaftaBasi, Tarih, Rakip, Saha, AttigiGol, YedigiGol FROM Maclar ORDER BY Tarih`).map(m => ({
            ...m, Mac: `${kisaTarih(m.Tarih)} ${m.Rakip}`, Skor: `${m.AttigiGol}-${m.YedigiGol}`,
            Sonuc: m.AttigiGol > m.YedigiGol ? "Galibiyet" : m.AttigiGol === m.YedigiGol ? "Beraberlik" : "Mağlubiyet",
            Puan: m.AttigiGol > m.YedigiGol ? 3 : m.AttigiGol === m.YedigiGol ? 1 : 0,
        })),
        MacIstatistikleri: sorgu(`SELECT MacId, OyuncuId, Dakika, Gol, Asist, IsabetliSut, Pas, BasariliPas, TopKapma, Kurtaris, KosuKm, MacPuani
                                  FROM vw_MacPuani WHERE ${kadroda} ORDER BY MacId, OyuncuId`),
        FizikselTestler: sorgu(`SELECT OyuncuId, ${haftaBasi("Tarih")} AS HaftaBasi, Tarih, OlcumTuruId AS TestSira, OlcumAdi AS Test, Birim, Deger, Puan
                                FROM vw_OlcumPuani WHERE ${kadroda} ORDER BY Tarih, OyuncuId, OlcumTuruId`),
        RiskAnalizi: tumAnalizler().map(o => ({
            OyuncuId: o.OyuncuId, SonPuan: o.analiz.girdiler.OrtPuan, TahminPuan: o.analiz.tahmin, RiskSkoru: Math.round(o.analiz.risk),
            RiskSeviyesi: o.analiz.seviye, Neden: o.analiz.neden, Oneri: o.analiz.oneriler[0],
        })),
        YonetimKararlari: sorgu(`SELECT KararId, OyuncuId, Tarih, RiskYuzde, TahminPuan, Karar, Aciklama FROM YonetimKararlari WHERE ${kadroda} ORDER BY KararId`),
    };
}

async function powerBiIndir() {
    if (typeof FOTOGRAFLAR === "undefined") await dosyaYukle("js/veri/fotograflar.js");
    dosyaIndir("powerbi_veri.json", JSON.stringify(powerBiVerisi()), "application/json");
    bildir("Dosya indirildi. Power BI klasöründeki eskisinin yerine koyup Yenile düğmesine basın.");
}

function dosyaYukle(yol) {
    return new Promise((tamam, hata) => {
        const s = document.createElement("script");
        s.src = yol;
        s.onload = tamam;
        s.onerror = hata;
        document.head.append(s);
    });
}
