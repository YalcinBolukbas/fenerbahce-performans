// Fiziksel test girişi ve test sıralaması

let seciliTest = 1;

function testBasamagi(birim) {
    return birim === "sn" ? 2 : birim === "m" || birim === "kg" ? 0 : 1;
}

function olcumlerSayfasi() {
    const turler = sorgu("SELECT * FROM OlcumTurleri ORDER BY OlcumTuruId");
    const tur = turler.find(t => t.OlcumTuruId === seciliTest);
    const liste = oyuncular().map(o => ({ ...o, test: sonOlcumler(o.OyuncuId).find(x => x.OlcumTuruId === seciliTest), ilk: tekSatir("SELECT Deger FROM FizikselOlcumler WHERE OyuncuId = ? AND OlcumTuruId = ? ORDER BY Tarih LIMIT 1", [o.OyuncuId, seciliTest]) }))
        .filter(o => o.test).sort((a, b) => b.test.Puan - a.test.Puan);
    const b = testBasamagi(tur.Birim);
    sayfayaYaz(`
        <div class="sayfa-basi">
            <div><h1>Fiziksel testler</h1><p>Her sonuç, tanımlı alt ve üst değere göre 0–100 puana çevrilir. ${tur.YuksekIyi ? "" : "Bu testte düşük süre daha iyidir."}</p></div>
            <div class="arac">
                <label class="alan">Test<select onchange="seciliTest = Number(this.value); yonlendir()">${turler.map(t => `<option value="${t.OlcumTuruId}" ${t.OlcumTuruId === seciliTest ? "selected" : ""}>${t.OlcumAdi}</option>`).join("")}</select></label>
                <button class="dugme ana-dugme" onclick="olcumFormu()">${ikon("ekle")}Test sonucu gir</button>
            </div>
        </div>
        <div class="izgara genis-dar">
            <section class="panel"><header><h2>${tur.OlcumAdi} sıralaması</h2><p>Oyuncuların son testi</p></header><div class="tablo-kap"><table>
                <thead><tr><th class="sayi">Sıra</th><th>Oyuncu</th><th>Tarih</th><th class="sayi">Sonuç</th><th class="sayi">Sezon başına göre</th><th>Puan</th></tr></thead>
                <tbody>${liste.map((o, i) => {
                    const f = Number((o.test.Deger - o.ilk.Deger).toFixed(b));
                    const iyi = f === 0 ? "" : (f > 0) === Boolean(tur.YuksekIyi) ? "artis" : "azalis";
                    return `<tr><td class="sayi">${i + 1}</td><td>${kisi(o)}</td><td>${kisaTarih(o.test.Tarih)}</td><td class="sayi">${sayi(o.test.Deger, b)} ${tur.Birim}</td><td class="sayi"><span class="${iyi}">${isaretli(f, b)}</span></td><td>${puanCubugu(o.test.Puan)}</td></tr>`;
                }).join("")}</tbody></table></div></section>
            <div>
                <section class="panel" style="margin-bottom:16px"><header><h2>Takım ortalaması</h2><p>${tur.Birim}</p></header><div class="grafik"><canvas id="g-test" role="img" aria-label="Takımın test ortalaması"></canvas></div></section>
                <section class="panel"><header><h2>Puanlama aralığı</h2></header><p>0 puan: <b>${sayi(tur.YuksekIyi ? tur.EnDusuk : tur.EnYuksek, b)} ${tur.Birim}</b><br>100 puan: <b>${sayi(tur.YuksekIyi ? tur.EnYuksek : tur.EnDusuk, b)} ${tur.Birim}</b></p>
                <p class="soluk kucuk" style="margin:0">Mevkideki ağırlığı: ${sorgu("SELECT w.Agirlik, m.MevkiAdi FROM MevkiAgirliklari w JOIN Mevkiler m ON m.MevkiId = w.MevkiId WHERE w.OlcumTuruId = ? ORDER BY m.MevkiId", [seciliTest]).map(x => `${x.MevkiAdi} %${x.Agirlik}`).join(", ")}</p></section>
            </div>
        </div>`);
    const seri = sorgu("SELECT Tarih, AVG(Deger) AS Ort FROM FizikselOlcumler WHERE OlcumTuruId = ? GROUP BY Tarih ORDER BY Tarih", [seciliTest]);
    cizgiGrafik("g-test", seri.map(s => kisaTarih(s.Tarih)), [{ ad: "Ortalama", veri: seri.map(s => s.Ort) }], { basamak: b, birim: " " + tur.Birim });
}

function olcumFormu() {
    const turler = sorgu("SELECT * FROM OlcumTurleri ORDER BY OlcumTuruId");
    pencereAc("Test sonucu gir", `
        <form id="olcum-formu" novalidate>
            <div class="form-izgara">
                <label class="alan">Oyuncu<select name="Oyuncu">${oyuncular().map(o => `<option value="${o.OyuncuId}">${o.FormaNo} ${guvenli(o.AdSoyad)}</option>`).join("")}</select></label>
                <label class="alan">Test tarihi<input type="date" name="Tarih" value="${sonrakiGun(veriTarihi())}"></label>
            </div>
            <div class="form-izgara">${turler.map(t => `<label class="alan">${t.OlcumAdi} (${t.Birim})<input type="number" step="any" data-tur="${t.OlcumTuruId}" placeholder="${sayi(t.EnDusuk, testBasamagi(t.Birim))} – ${sayi(t.EnYuksek, testBasamagi(t.Birim))}"></label>`).join("")}</div>
            <p class="soluk kucuk">Yapılmayan testi boş bırakın. Aynı oyuncu ve tarih için önceki kayıt varsa yenisiyle değiştirilir.</p>
            <div class="son-satir"><button type="button" class="dugme" onclick="pencereKapat()">Vazgeç</button><button class="dugme ana-dugme">Kaydet</button></div>
        </form>`);
    const f = document.getElementById("olcum-formu");
    f.onsubmit = e => {
        e.preventDefault();
        if (!f.Tarih.value) return hataGoster(f, "Test tarihini seçin.");
        const kayitlar = [];
        for (const t of turler) {
            const g = f.querySelector(`[data-tur="${t.OlcumTuruId}"]`);
            if (g.value === "" && !g.validity.badInput) continue;
            const v = Number(g.value), pay = (t.EnYuksek - t.EnDusuk) / 2;
            if (g.validity.badInput || v < t.EnDusuk - pay || v > t.EnYuksek + pay) return hataGoster(f, `${t.OlcumAdi}: değer beklenen aralığın çok dışında, birimi kontrol edin (${t.Birim}).`);
            kayitlar.push([t.OlcumTuruId, v]);
        }
        if (!kayitlar.length) return hataGoster(f, "En az bir test sonucu girin.");
        kaydet(() => kayitlar.forEach(([tur, deger]) => vt.run(`INSERT INTO FizikselOlcumler (OyuncuId, OlcumTuruId, Tarih, Deger) VALUES (?,?,?,?)
            ON CONFLICT (OyuncuId, OlcumTuruId, Tarih) DO UPDATE SET Deger = excluded.Deger`, [Number(f.Oyuncu.value), tur, f.Tarih.value, deger])));
        pencereKapat();
        bildir("Test sonuçları kaydedildi.");
        yonlendir();
    };
}
