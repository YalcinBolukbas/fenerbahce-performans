// İki oyuncuyu yan yana karşılaştırma

function karsilastirSayfasi(birinci, ikinci) {
    const kadro = oyuncular();
    const a = kadro.find(o => o.OyuncuId === Number(birinci)) || kadro.find(o => o.FormaNo === 19) || kadro[0];
    const b = kadro.find(o => o.OyuncuId === Number(ikinci) && o.OyuncuId !== a.OyuncuId) || kadro.find(o => o.MevkiId === a.MevkiId && o.OyuncuId !== a.OyuncuId) || kadro.find(o => o.OyuncuId !== a.OyuncuId);
    const ozet = oyuncuOzetleri(donem(0).simdi);
    const [x, y] = [a, b].map(o => ozet.find(s => s.OyuncuId === o.OyuncuId));
    const secici = (secili, yer) => `<select aria-label="Oyuncu seç" onchange="location.hash = '#/karsilastir/' + ${yer === 0 ? `this.value + '/${b.OyuncuId}'` : `'${a.OyuncuId}/' + this.value`}">${kadro.map(o => `<option value="${o.OyuncuId}" ${o.OyuncuId === secili ? "selected" : ""}>${o.FormaNo} ${guvenli(o.AdSoyad)}</option>`).join("")}</select>`;
    const satirlar = [
        ["Performans puanı", "puan", v => sayi(v)], ["Maç puanı", "macPuani", v => sayi(v)], ["Antrenman puanı", "antrenmanPuani", v => sayi(v)], ["Fiziksel puan", "fizikselPuan", v => sayi(v)],
        ["Antrenman devamlılığı", "devamlilik", v => yuzde(v)], ["Oynadığı dakika", "dakika", v => sayi(v, 0)], ["Gol", "gol", v => sayi(v, 0)], ["Asist", "asist", v => sayi(v, 0)], ["Pas isabeti", "pasIsabeti", v => yuzde(v)],
        ["Puan eğilimi (haftada)", "egim", v => isaretli(v, 2)],
    ];
    const kart = (o, yer) => `<section class="panel" style="display:flex;gap:18px;align-items:center">${o.Fotograf ? `<img src="${guvenli(o.Fotograf)}" alt="" style="height:128px;border-radius:6px;background:#fff">` : ""}<div style="flex:1;min-width:0"><label class="alan">Oyuncu${secici(o.OyuncuId, yer)}</label><p style="margin:10px 0 0">${guvenli(o.MevkiDetay || o.MevkiAdi)}, ${yas(o.DogumTarihi)} yaş<br><a href="#/oyuncu/${o.OyuncuId}">Oyuncu kartı</a></p></div></section>`;

    sayfayaYaz(`
        <div class="sayfa-basi"><div><h1>Karşılaştırma</h1><p>Sezon başından bugüne iki oyuncunun değerleri. Koyu yazılan değer daha yüksektir.</p></div></div>
        <div class="izgara iki">${kart(a, 0)}${kart(b, 1)}</div>
        <div class="izgara iki">
            <section class="panel"><header><h2>Fiziksel profil</h2><p>Son test, 0–100 puan</p></header><div class="grafik" style="height:320px"><canvas id="g-radar" role="img" aria-label="İki oyuncunun fiziksel test puanları"></canvas></div></section>
            <section class="panel"><header><h2>Sezon değerleri</h2></header><div class="tablo-kap"><table><thead><tr><th></th><th class="sayi">${guvenli(a.Soyad)}</th><th class="sayi">${guvenli(b.Soyad)}</th></tr></thead><tbody>
                ${satirlar.map(([ad, alan, yaz]) => { const [u, v] = [x[alan], y[alan]]; return `<tr><td>${ad}</td><td class="sayi">${u > v ? `<b>${yaz(u)}</b>` : yaz(u)}</td><td class="sayi">${v > u ? `<b>${yaz(v)}</b>` : yaz(v)}</td></tr>`; }).join("")}</tbody></table></div></section>
        </div>
        <section class="panel"><header><h2>Haftalık puan</h2></header><div class="grafik"><canvas id="g-iki" role="img" aria-label="İki oyuncunun haftalık puanı"></canvas></div></section>`);

    const [oa, ob] = [sonOlcumler(a.OyuncuId), sonOlcumler(b.OyuncuId)];
    const turler = sorgu("SELECT * FROM OlcumTurleri ORDER BY OlcumTuruId");
    const puanlar = l => turler.map(t => l.find(z => z.OlcumTuruId === t.OlcumTuruId)?.Puan ?? null);
    radarGrafik("g-radar", turler.map(t => t.OlcumAdi.replace(/ \(.*\)/, "")), [{ ad: a.Soyad, veri: puanlar(oa) }, { ad: b.Soyad, veri: puanlar(ob) }]);
    const haftalar = haftaListesi();
    const seri = id => { const h = Object.fromEntries(sorgu("SELECT HaftaBasi, Puan FROM vw_HaftalikPuan WHERE OyuncuId = ?", [id]).map(s => [s.HaftaBasi, s.Puan])); return haftalar.map(w => h[w] ?? null); };
    cizgiGrafik("g-iki", haftalar.map(kisaTarih), [{ ad: a.Soyad, veri: seri(a.OyuncuId) }, { ad: b.Soyad, veri: seri(b.OyuncuId) }], { alt: 50, ust: 90 });
}
