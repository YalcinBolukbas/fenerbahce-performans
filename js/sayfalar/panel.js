// Yönetim paneli: 8 gösterge, grafikler ve dikkat edilmesi gereken oyuncular

const panelSecimi = { hafta: 8, mevki: 0 };

function donemSecici(secili, degisince) {
    const s = [[4, "Son 4 hafta"], [8, "Son 8 hafta"], [0, "Tüm sezon"]];
    return `<label class="alan">Dönem<select onchange="${degisince}">${s.map(x => `<option value="${x[0]}" ${x[0] === secili ? "selected" : ""}>${x[1]}</option>`).join("")}</select></label>`;
}

function mevkiSecici(secili, degisince) {
    return `<label class="alan">Mevki<select onchange="${degisince}"><option value="0">Tüm mevkiler</option>${Object.entries(MEVKILER).map(([id, ad]) => `<option value="${id}" ${Number(id) === secili ? "selected" : ""}>${ad}</option>`).join("")}</select></label>`;
}

function fark(simdi, onceki, basamak = 1, azalmasiIyi = false, birim = "") {
    if (simdi === null || onceki === null || onceki === undefined) return "";
    const f = Number((simdi - onceki).toFixed(basamak));
    if (f === 0) return "Önceki dönemle aynı";
    const iyi = azalmasiIyi === null ? "" : (f > 0) !== azalmasiIyi ? "artis" : "azalis";
    return `<span class="${iyi}">${isaretli(f, basamak)}${birim}</span> önceki döneme göre`;
}

function panelSayfasi() {
    const d = donem(panelSecimi.hafta);
    const mevki = panelSecimi.mevki;
    const g = gostergeler(d.simdi, mevki);
    const o = d.onceki ? gostergeler(d.onceki, mevki) : {};
    const ozet = oyuncuOzetleri(d.simdi).filter(x => !mevki || x.MevkiId === mevki);
    const analizler = tumAnalizler().filter(x => !mevki || x.MevkiId === mevki);
    const riskli = analizler.filter(a => a.analiz.risk >= RISK_YUKSEK);

    const kutu = (ad, deger, alt, aciklama) => `<div class="gosterge" title="${aciklama}"><dt>${ad}</dt><dd>${deger}</dd><p>${alt || "&nbsp;"}</p></div>`;

    sayfayaYaz(`
        <div class="sayfa-basi">
            <div><h1>Yönetim paneli</h1><p>${tarih(d.simdi.bas)} – ${tarih(d.simdi.son)} arasındaki kayıtlar</p></div>
            <div class="arac">
                ${donemSecici(panelSecimi.hafta, "panelSecimi.hafta = Number(this.value); yonlendir()")}
                ${mevkiSecici(mevki, "panelSecimi.mevki = Number(this.value); yonlendir()")}
            </div>
        </div>

        <dl class="gostergeler">
            ${kutu("Performans puanı", sayi(g.puan), fark(g.puan, o.puan), "Haftalık puanların ortalaması (maç %40, antrenman %30, fiziksel test %30)")}
            ${kutu("Antrenman devamlılığı", yuzde(g.devamlilik, 1), fark(g.devamlilik, o.devamlilik, 1, false, " puan"), "Katıldı / (Katıldı + Katılmadı). İzinli günler hesaba girmez.")}
            ${kutu("Maç başına puan", sayi(g.macBasiPuan, 2), `${g.macSayisi} maç: ${g.galibiyet} G, ${g.beraberlik} B, ${g.maglubiyet} M`, "Galibiyet 3, beraberlik 1 puan. Takım geneli, mevki seçiminden etkilenmez.")}
            ${kutu("Maç başına gol", sayi(g.macBasiGol, 2), `Yenen gol: ${sayi(g.yenenGol, 2)}`, "Atılan gol / maç sayısı. Takım geneli, mevki seçiminden etkilenmez.")}
            ${kutu("Pas isabeti", yuzde(g.pasIsabeti, 1), fark(g.pasIsabeti, o.pasIsabeti, 1, false, " puan"), "Başarılı pas / toplam pas")}
            ${kutu("Haftalık antrenman yükü", sayi(g.yuk, 0), fark(g.yuk, o.yuk, 0, null), "Oyuncu başına ortalama: antrenman süresi (dk) × zorluk (1-10)")}
            ${kutu("Puanı yükselen oyuncular", yuzde(g.gelisenOran), "Dönem içindeki eğilimi artı olanlar", "Haftalık puanlarının eğimi sıfırdan büyük olan oyuncuların oranı")}
            ${kutu("Düşüş riski yüksek", `${riskli.length} <small>/ ${analizler.length} oyuncu</small>`, '<a href="#/yapayzeka">Yapay zekâ analizine git</a>', "Yapay zekâ modelinin risk skoru 60 ve üstü olan oyuncu sayısı (güncel)")}
        </dl>

        <div class="izgara genis-dar">
            <section class="panel"><header><h2>Haftalık performans puanı</h2><p>Haftanın başladığı gün</p></header><div class="grafik"><canvas id="g-puan" role="img" aria-label="Haftalık performans puanı çizgi grafiği"></canvas></div></section>
            <section class="panel"><header><h2>Dikkat edilmesi gerekenler</h2><p>Risk skoru 60 ve üstü</p></header>
                ${riskli.length ? `<ul class="siralama">${riskli.slice(0, 5).map(a => `<li>${kisi(a, a.analiz.neden)}<strong>${sayi(a.analiz.risk, 0)}</strong></li>`).join("")}</ul>${riskli.length > 5 ? `<p style="margin:10px 0 0"><a href="#/yapayzeka">${riskli.length - 5} oyuncu daha</a></p>` : ""}` : '<p class="soluk">Bu seçimde riski yüksek oyuncu yok.</p>'}
            </section>
        </div>
        <div class="izgara iki">
            <section class="panel"><header><h2>Mevkilere göre puanlar</h2><p>Dönem ortalaması, 0–100</p></header><div class="grafik"><canvas id="g-mevki" role="img" aria-label="Mevkilere göre maç, antrenman ve fiziksel puan"></canvas></div></section>
            <section class="panel"><header><h2>Haftalık antrenman yükü</h2><p>Oyuncu başına ortalama</p></header><div class="grafik"><canvas id="g-yuk" role="img" aria-label="Haftalık ortalama antrenman yükü"></canvas></div></section>
        </div>
        <div class="izgara uc">
            <section class="panel"><header><h2>En yüksek puanlı 5 oyuncu</h2></header>${panelListesi(ozet, x => x.puan, x => sayi(x.puan))}</section>
            <section class="panel"><header><h2>En çok yükselen 5 oyuncu</h2><p>Haftada ortalama</p></header>${panelListesi(ozet, x => x.egim, x => `<span class="artis">${isaretli(x.egim)}</span>`)}</section>
            <section class="panel"><header><h2>Son maçlar</h2><p><a href="#/maclar">Tümü</a></p></header>
                <ul class="siralama">${sorgu("SELECT * FROM Maclar ORDER BY Tarih DESC LIMIT 5").map(m => `<li><div class="macbilgi">${macSonucu(m)}<div><b>${guvenli(m.Rakip)}</b><br><span class="soluk kucuk">${kisaTarih(m.Tarih)}, ${m.Saha.toLocaleLowerCase("tr")}</span></div></div><strong>${m.AttigiGol}-${m.YedigiGol}</strong></li>`).join("")}</ul>
            </section>
        </div>
        ${sonKararlar()}`);

    const haftalik = grupla(ozet.length ? sorgu(`SELECT h.*, o.MevkiId FROM vw_HaftalikPuan h JOIN Oyuncular o ON o.OyuncuId = h.OyuncuId
        WHERE o.Aktif = 1 AND h.HaftaBasi BETWEEN ? AND ? ${mevki ? "AND o.MevkiId = " + mevki : ""}`, [d.simdi.bas, d.simdi.son]) : [], "HaftaBasi");
    const haftalar = d.simdi.haftalar.filter(h => haftalik[h]);
    cizgiGrafik("g-puan", haftalar.map(kisaTarih), [{ ad: "Ortalama puan", veri: haftalar.map(h => ortalama(haftalik[h].map(x => x.Puan))) }], { alt: 60, ust: 80 });
    const tam = tamHaftalar(), yukHaftalari = haftalar.filter(h => tam.has(h));
    sutunGrafik("g-yuk", yukHaftalari.map(kisaTarih), [{ ad: "Ortalama yük", veri: yukHaftalari.map(h => ortalama(haftalik[h].map(x => x.Yuk))) }]);
    const mevkiler = Object.keys(MEVKILER).map(Number).filter(m => !mevki || m === mevki);
    const mevkiOrt = (m, alan) => ortalama(ozet.filter(x => x.MevkiId === m).map(x => x[alan]));
    sutunGrafik("g-mevki", mevkiler.map(m => MEVKILER[m]), [
        { ad: "Maç", veri: mevkiler.map(m => mevkiOrt(m, "macPuani")) },
        { ad: "Antrenman", veri: mevkiler.map(m => mevkiOrt(m, "antrenmanPuani")) },
        { ad: "Fiziksel test", veri: mevkiler.map(m => mevkiOrt(m, "fizikselPuan")) },
    ], { basamak: 1, ust: 100 });
}

function panelListesi(liste, deger, yaz) {
    const ilk5 = liste.filter(x => deger(x) !== null).sort((a, b) => deger(b) - deger(a)).slice(0, 5);
    return `<ul class="siralama">${ilk5.map(x => `<li>${kisi(x)}<strong>${yaz(x)}</strong></li>`).join("")}</ul>`;
}

function macSonucu(m) {
    const s = m.AttigiGol > m.YedigiGol ? "G" : m.AttigiGol === m.YedigiGol ? "B" : "M";
    return `<span class="sonuc ${s}" title="${{ G: "Galibiyet", B: "Beraberlik", M: "Mağlubiyet" }[s]}">${s}</span>`;
}

function sonKararlar() {
    const k = sorgu(`SELECT k.*, o.Ad, o.Soyad, o.Fotograf, o.FormaNo, m.MevkiAdi FROM YonetimKararlari k
                     JOIN Oyuncular o ON o.OyuncuId = k.OyuncuId JOIN Mevkiler m ON m.MevkiId = o.MevkiId
                     ORDER BY k.KararId DESC LIMIT 8`);
    return `<section class="panel"><header><h2>Son yönetim kararları</h2><p>Yapay zekâ ekranında verilen kararlar</p></header>
        ${k.length ? `<div class="tablo-kap"><table><thead><tr><th>Oyuncu</th><th>Tarih</th><th class="sayi">Risk</th><th>Karar</th><th>Not</th></tr></thead><tbody>
        ${k.map(x => `<tr><td>${kisi(x)}</td><td>${tarih(x.Tarih)}</td><td class="sayi">${x.RiskYuzde}</td><td>${guvenli(x.Karar)}</td><td>${guvenli(x.Aciklama) || "–"}</td></tr>`).join("")}</tbody></table></div>`
        : '<p class="soluk">Henüz karar kaydedilmedi. <a href="#/yapayzeka">Yapay zekâ</a> ekranında bir oyuncu için karar verdiğinizde burada görünür.</p>'}</section>`;
}
