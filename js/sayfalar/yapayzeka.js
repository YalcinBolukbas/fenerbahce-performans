// Yapay zekâ ekranı: risk sıralaması, açıklama ve yönetim kararı

const KARARLAR = ["Antrenman yükünü azalt", "Bireysel program uygula", "Maç süresini paylaştır", "Oyuncuyla görüş", "Bir hafta izle", "Değişiklik yapma"];

function yapayZekaSayfasi() {
    const liste = tumAnalizler();
    const say = s => liste.filter(o => o.analiz.seviye === s).length;
    const m = MODEL.olcum, lojistik = m.karsilastirma.find(k => k.model.startsWith("Lojistik"));
    sayfayaYaz(`
        <div class="sayfa-basi"><div><h1>Yapay zekâ</h1><p>Model, her oyuncunun son 4 haftasına bakıp önümüzdeki 2 haftada puanının belirgin biçimde (en az 3 puan) düşme riskini hesaplar. Sonuç öneridir, karar teknik ekibindir.<br>Son analiz haftası: ${tarih([...tamHaftalar()].sort().pop())}. Yeni hafta, en az 3 antrenmanı girilince analize katılır.</p></div></div>
        <dl class="gostergeler">
            <div class="gosterge"><dt>Yüksek risk</dt><dd>${say("Yüksek")}</dd><p>Skor 60 ve üstü</p></div>
            <div class="gosterge"><dt>Orta risk</dt><dd>${say("Orta")}</dd><p>Skor 40–59</p></div>
            <div class="gosterge"><dt>Düşük risk</dt><dd>${say("Düşük")}</dd><p>Skor 40'ın altı</p></div>
            <div class="gosterge"><dt>Puan tahmini hatası</dt><dd>${sayi(m.mae.model, 2)}</dd><p>Basit ortalamada ${sayi(m.mae.ortalama, 2)} puan</p></div>
        </dl>
        <section class="panel" style="margin-bottom:16px"><header><h2>Oyuncuların durumu</h2><p>Riski yüksek olandan başlayarak</p></header><div class="tablo-kap"><table>
            <thead><tr><th>Oyuncu</th><th>Risk skoru</th><th class="sayi">Son 4 hafta</th><th class="sayi">Tahmin</th><th>Neden</th><th>Öneri</th><th></th></tr></thead>
            <tbody>${liste.map(o => { const a = o.analiz; return `<tr><td>${kisi(o)}</td>
                <td><div class="cubuk ${riskSinifi(a.risk)}" style="--d:${a.risk}"><i></i><b>${sayi(a.risk, 0)}</b></div><span class="etiket ${riskSinifi(a.risk)}">${a.seviye}</span></td>
                <td class="sayi">${sayi(a.girdiler.OrtPuan)}</td><td class="sayi">${sayi(a.tahmin)}</td><td style="min-width:170px">${a.neden}</td><td style="min-width:230px">${a.oneriler[0]}</td>
                <td><button class="dugme ufak" onclick="kararPenceresi(${o.OyuncuId})">Karar ver</button></td></tr>`; }).join("")}</tbody></table></div></section>
        <div class="izgara iki">
            <section class="panel"><header><h2>Model ne kadar başarılı?</h2><p>${m.egitim} örnekle eğitildi, ${m.test} örnekle denendi</p></header>
                <div class="tablo-kap"><table><thead><tr><th>Yöntem</th><th class="sayi">Doğruluk</th><th class="sayi">Duyarlılık</th><th class="sayi">F1</th><th class="sayi">AUC</th></tr></thead><tbody>
                ${m.karsilastirma.map(k => `<tr>${[k.model, k.dogruluk, k.duyarlilik, k.f1, k.auc].map((v, i) => { const t = i ? sayi(v, 2) : v; return `<td ${i ? 'class="sayi"' : ""}>${k === lojistik ? `<b>${t}</b>` : t}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
            </section>
            <section class="panel"><header><h2>Bu tablo nasıl okunur?</h2></header>
                <p>Sitede lojistik regresyon kullanılıyor. Deneme haftalarındaki ${m.testDusus} gerçek düşüşün ${m.matris.tp} tanesini önceden yakaladı. Verdiği ${m.matris.tp + m.matris.fp} uyarının ${m.matris.fp} tanesinde ise düşüş olmadı. Bu yüzden sonuç bir uyarı olarak görülmeli, tek başına karar sebebi olmamalı.</p>
                <p>"Hep düşmez" diyen temel yöntemin doğruluğu yüksek görünür, çünkü düşüşler azdır. Ama hiçbir düşüşü bulamaz. Rastgele orman biraz daha iyi ölçüldü, fakat nedenini açıklamak zor. Lojistik regresyonda her girdinin riske etkisi görülebildiği için o seçildi.</p>
                <p style="margin:0" class="soluk">Bu ölçümler örnek veriyle yapıldı. Gerçek kullanımda modelin kulübün kendi verisiyle yeniden eğitilmesi gerekir.</p>
            </section>
        </div>`);
}

function kararPenceresi(id) {
    const o = oyuncuBul(id), a = analizEt(id);
    pencereAc(`${guvenli(o.AdSoyad)} için değerlendirme`, `
        <p><span class="etiket ${riskSinifi(a.risk)}">${a.seviye} risk, skor ${sayi(a.risk, 0)}</span> &nbsp;Son 4 hafta ${sayi(a.girdiler.OrtPuan)}, tahmin ${sayi(a.tahmin)}</p>
        <h3>Riski etkileyenler</h3>
        <div class="grafik" style="height:180px"><canvas id="g-etki" role="img" aria-label="Riski artıran ve azaltan etkenler"></canvas></div>
        <p class="soluk kucuk">Sağa uzayan çubuk riski artırır, sola uzayan azaltır.</p>
        <div class="tablo-kap icte"><table><thead><tr><th>Girdi</th><th class="sayi">Oyuncu</th><th class="sayi">Genel ortalama</th></tr></thead><tbody>
            ${a.etkiler.map(e => { const i = MODEL.risk.girdiler.indexOf(e.ad), b = e.ad === "SonYuk" || e.ad === "MacDakika" ? 0 : 1; return `<tr><td>${MODEL.adlar[e.ad]}</td><td class="sayi">${sayi(a.girdiler[e.ad], b)}</td><td class="sayi">${sayi(MODEL.risk.ortalama[i], b)}</td></tr>`; }).join("")}</tbody></table></div>
        <h3 style="margin-top:16px">Sistemin önerisi</h3><ul style="margin:6px 0 16px;padding-left:20px">${a.oneriler.map(x => `<li>${x}</li>`).join("")}</ul>
        <form id="karar-formu">
            <div class="form-izgara"><label class="alan">Kararınız<select name="Karar">${KARARLAR.map(k => `<option>${k}</option>`).join("")}</select></label></div>
            <label class="alan">Not (isteğe bağlı)<textarea name="Aciklama" maxlength="300"></textarea></label>
            <div class="son-satir"><button type="button" class="dugme" onclick="pencereKapat()">Vazgeç</button><button class="dugme ana-dugme">Kararı kaydet</button></div>
        </form>`);
    const s = a.etkiler;
    sutunGrafik("g-etki", s.map(e => MODEL.adlar[e.ad]), [{ ad: "Etki", veri: s.map(e => e.etki), renkler: s.map(e => renk(e.etki > 0 ? "kotu" : "seri1")) }], { yatay: true, basamak: 2 });
    document.getElementById("karar-formu").onsubmit = e => {
        e.preventDefault();
        kaydet(() => vt.run("INSERT INTO YonetimKararlari (OyuncuId, KullaniciId, Tarih, RiskYuzde, TahminPuan, Karar, Aciklama) VALUES (?,?,?,?,?,?,?)",
            [id, oturum.KullaniciId, veriTarihi(), Math.round(a.risk), Number(a.tahmin.toFixed(1)), e.target.Karar.value, e.target.Aciklama.value.trim() || null]));
        pencereKapat();
        bildir("Karar kaydedildi. Yönetim panelinde görebilirsiniz.");
    };
}
