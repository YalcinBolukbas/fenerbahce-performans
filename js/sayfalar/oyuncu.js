// Oyuncu kartı. Futbolcu rolünde "Profilim" olarak aynı ekran açılır.

function oyuncuSayfasi(id) {
    id = Number(id);
    const o = oyuncuBul(id);
    if (!o) { sayfayaYaz('<h1>Oyuncu bulunamadı</h1><p><a href="#/oyuncular">Oyuncu listesine dön</a></p>'); return; }
    const tum = oyuncuOzetleri(donem(0).simdi).find(x => x.OyuncuId === id) || {};
    const son4 = oyuncuOzetleri(donem(4).simdi).find(x => x.OyuncuId === id) || {};
    const haftalar = sorgu("SELECT * FROM vw_HaftalikPuan WHERE OyuncuId = ? ORDER BY HaftaBasi", [id]);
    const olcumler = sonOlcumler(id);
    const maclar = sorgu("SELECT * FROM vw_MacPuani WHERE OyuncuId = ? ORDER BY Tarih DESC LIMIT 8", [id]);
    const antrenmanlar = antrenmanKayitlari(id, 8);
    const a = analizEt(id);
    const kaleci = o.MevkiId === 1;

    const kutu = (ad, deger, alt) => `<div class="gosterge"><dt>${ad}</dt><dd>${deger}</dd><p>${alt || "&nbsp;"}</p></div>`;
    const kurtaris = tekSatir("SELECT SUM(Kurtaris) k, SUM(YedigiGol) y FROM vw_MacPuani WHERE OyuncuId = ?", [id]);

    sayfayaYaz(`
        <section class="kunye">
            <div class="foto">${o.Fotograf ? `<img src="${guvenli(o.Fotograf)}" alt="${guvenli(o.AdSoyad)}">` : ""}</div>
            <div class="ad">
                <h1>${guvenli(o.AdSoyad)}</h1>
                <p>${o.FormaNo} numara, ${guvenli(o.MevkiDetay || o.MevkiAdi)}<br>${yas(o.DogumTarihi)} yaşında (${tarih(o.DogumTarihi)})${o.BoyCm ? `, ${o.BoyCm} cm` : ""}${o.Aktif ? "" : ", kadro dışı"}<br><small>Performans kayıtları örnek veridir.</small></p>
                <div class="dugmeler">
                    <button class="dugme ufak" onclick="window.print()">${ikon("yazdir")}Karneyi yazdır</button>
                    ${yoneticiMi() ? `<button class="dugme ufak" onclick="oyuncuFormu(${id})">${ikon("duzenle")}Düzenle</button>
                    <a class="dugme ufak" href="#/karsilastir/${id}">${ikon("karsilastir")}Karşılaştır</a>` : ""}
                </div>
            </div>
            <div class="forma cubuklu"><b>${o.FormaNo}</b></div>
        </section>

        <dl class="gostergeler">
            ${kutu("Son 4 hafta puanı", sayi(son4.puan), `Sezon ortalaması ${sayi(tum.puan)}`)}
            ${kutu("Antrenman devamlılığı", yuzde(tum.devamlilik), `${tum.katildi ?? 0} katıldı, ${tum.katilmadi ?? 0} katılmadı`)}
            ${kutu("Oynadığı maç", tum.mac ?? 0, `${sayi(tum.dakika ?? 0, 0)} dakika`)}
            ${kaleci ? kutu("Kurtarış", kurtaris.k ?? 0, `Yenen gol: ${kurtaris.y ?? 0}`) : kutu("Gol ve asist", `${tum.gol ?? 0} + ${tum.asist ?? 0}`, `Pas isabeti ${yuzde(tum.pasIsabeti)}`)}
        </dl>

        <div class="izgara genis-dar">
            <section class="panel"><header><h2>Haftalık puan gelişimi</h2></header><div class="grafik"><canvas id="g-gelisim" role="img" aria-label="Oyuncunun haftalık puanı ve mevki ortalaması"></canvas></div></section>
            <section class="panel"><header><h2>Yapay zekâ değerlendirmesi</h2></header>${a ? oyuncuAnalizi(a) : '<p class="soluk">Analiz için en az 4 haftalık kayıt gerekiyor.</p>'}</section>
        </div>
        <div class="izgara iki">
            <section class="panel"><header><h2>Fiziksel profil</h2><p>Son test, 0–100 puan</p></header>${olcumler.length ? '<div class="grafik" style="height:300px"><canvas id="g-profil" role="img" aria-label="Fiziksel test puanları"></canvas></div>' : '<p class="soluk">Henüz test kaydı yok.</p>'}</section>
            <section class="panel"><header><h2>Son test sonuçları</h2><p>${olcumler[0] ? tarih(olcumler[0].Tarih) : ""}</p></header>
                <div class="tablo-kap"><table><thead><tr><th>Test</th><th class="sayi">Sonuç</th><th>Puan</th></tr></thead><tbody>
                ${olcumler.map(x => `<tr><td>${x.OlcumAdi}</td><td class="sayi">${sayi(x.Deger, x.Birim === "sn" ? 2 : x.Birim === "m" ? 0 : 1)} ${x.Birim}</td><td>${puanCubugu(x.Puan)}</td></tr>`).join("")}</tbody></table></div></section>
        </div>
        <div class="izgara iki">
            <section class="panel son-kayitlar"><header><h2>Son maçları</h2></header>${maclar.length ? `<div class="tablo-kap"><table><thead><tr><th>Maç</th><th class="sayi">Dk</th><th class="sayi">${kaleci ? "Kurtarış" : "G+A"}</th><th class="sayi">Pas</th><th class="sayi">Puan</th></tr></thead><tbody>
                ${maclar.map(m => `<tr><td><div class="macbilgi">${macSonucu(m)}<div>${guvenli(m.Rakip)}<br><span class="soluk kucuk">${kisaTarih(m.Tarih)}</span></div></div></td><td class="sayi">${m.Dakika}</td><td class="sayi">${kaleci ? m.Kurtaris : `${m.Gol}+${m.Asist}`}</td><td class="sayi">${m.Pas ? yuzde(100 * m.BasariliPas / m.Pas) : "–"}</td><td class="sayi"><b>${sayi(m.MacPuani, 0)}</b></td></tr>`).join("")}</tbody></table></div>` : '<p class="soluk">Bu sezon maç kaydı yok.</p>'}</section>
            <section class="panel son-kayitlar"><header><h2>Son antrenmanları</h2></header>${antrenmanTablosu(antrenmanlar)}</section>
        </div>`);

    const mevkiOrt = {};
    sorgu(`SELECT h.HaftaBasi, AVG(h.Puan) AS Ort FROM vw_HaftalikPuan h JOIN Oyuncular o ON o.OyuncuId = h.OyuncuId
           WHERE o.MevkiId = ? AND o.Aktif = 1 GROUP BY h.HaftaBasi`, [o.MevkiId]).forEach(x => { mevkiOrt[x.HaftaBasi] = x.Ort; });
    cizgiGrafik("g-gelisim", haftalar.map(h => kisaTarih(h.HaftaBasi)), [
        { ad: o.Soyad, veri: haftalar.map(h => h.Puan) }, { ad: o.MevkiAdi + " ortalaması", veri: haftalar.map(h => mevkiOrt[h.HaftaBasi]) },
    ], { alt: 50, ust: 90 });
    if (olcumler.length) {
        const ort = mevkiTestOrtalamasi(o.MevkiId);
        radarGrafik("g-profil", olcumler.map(x => x.OlcumAdi.replace(/ \(.*\)/, "")), [
            { ad: o.Soyad, veri: olcumler.map(x => x.Puan) }, { ad: o.MevkiAdi + " ortalaması", veri: olcumler.map(x => ort[x.OlcumTuruId]) },
        ]);
    }
}

// Mevkideki oyuncuların son testlerinin ortalama puanı
function mevkiTestOrtalamasi(mevkiId) {
    const g = grupla(oyuncular().filter(o => o.MevkiId === mevkiId).flatMap(o => sonOlcumler(o.OyuncuId)), "OlcumTuruId");
    return Object.fromEntries(Object.entries(g).map(([id, s]) => [id, ortalama(s.map(x => x.Puan))]));
}

function oyuncuAnalizi(a) {
    return `<p><span class="etiket ${riskSinifi(a.risk)}">${a.seviye} düşüş riski</span> &nbsp;Risk skoru ${sayi(a.risk, 0)}/100</p>
        <p>Son 4 hafta ortalaması <b>${sayi(a.girdiler.OrtPuan)}</b>, önümüzdeki 2 hafta için tahmin <b>${sayi(a.tahmin)}</b>.</p>
        <p class="soluk">${a.neden}.</p>
        <h3>Öneri</h3><ul style="padding-left:20px;margin:6px 0 0">${a.oneriler.map(x => `<li>${x}</li>`).join("")}</ul>`;
}

function puanCubugu(p) {
    return `<div class="cubuk" style="--d:${Math.max(0, Math.min(100, p))}"><i></i><b>${sayi(p, 0)}</b></div>`;
}

function antrenmanKayitlari(oyuncuId, sinir) {
    return sorgu(`SELECT k.*, a.Tarih, a.SureDk, t.TurAdi FROM AntrenmanKatilimlari k
                  JOIN Antrenmanlar a ON a.AntrenmanId = k.AntrenmanId JOIN AntrenmanTurleri t ON t.TurId = a.TurId
                  WHERE k.OyuncuId = ? ORDER BY a.Tarih DESC LIMIT ?`, [oyuncuId, sinir]);
}

function durumEtiketi(d) {
    return `<span class="etiket ${{ "Katıldı": "iyi", "Katılmadı": "kotu", "İzinli": "orta" }[d]}">${d}</span>`;
}

function antrenmanTablosu(kayitlar) {
    if (!kayitlar.length) return '<p class="soluk">Henüz antrenman kaydı yok.</p>';
    return `<div class="tablo-kap"><table><thead><tr><th>Antrenman</th><th>Durum</th><th class="sayi">Zorluk</th><th class="sayi">Km</th><th class="sayi">Antrenör puanı</th></tr></thead><tbody>
        ${kayitlar.map(k => `<tr><td>${k.TurAdi}<br><span class="soluk kucuk">${tarih(k.Tarih)}, ${k.SureDk} dk</span></td><td>${durumEtiketi(k.Durum)}</td><td class="sayi">${k.Zorluk ?? "–"}</td><td class="sayi">${sayi(k.KosuKm)}</td><td class="sayi">${sayi(k.AntrenorPuani)}</td></tr>`).join("")}</tbody></table></div>`;
}

function antrenmanlarimSayfasi() {
    const k = antrenmanKayitlari(oturum.OyuncuId, 200);
    const say = d => k.filter(x => x.Durum === d).length;
    sayfayaYaz(`<div class="sayfa-basi"><div><h1>Antrenmanlarım</h1><p>${say("Katıldı")} antrenmana katıldın, ${say("Katılmadı")} antrenmana katılmadın, ${say("İzinli")} antrenmanda izinliydin.</p></div></div>
        <section class="panel">${antrenmanTablosu(k)}</section>`);
}
