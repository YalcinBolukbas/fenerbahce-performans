// Yapay zekâ modülü.
// Modeller Python'da (python/model_egit.py) eğitildi, katsayıları js/veri/model.js dosyasında.
// Burada oyuncunun son 4 haftası modele verilir ve sonuç yorumlanır.

const PENCERE = 4;
const RISK_YUKSEK = 60;
const RISK_ORTA = 40;

function modelGirdileri(haftalar) {
    const p = haftalar.slice(-PENCERE);
    if (p.length < PENCERE) return null;
    const ort = ortalama(p.map(h => h.Puan));
    const son = p[p.length - 1];
    const katildi = toplam(p.map(h => h.Katildi)), hepsi = katildi + toplam(p.map(h => h.Katilmadi));
    return {
        OrtPuan: ort,
        FormFarki: son.Puan - ort,
        Egim: egim(p.map(h => h.Puan)),
        SonYuk: son.Yuk,
        Devamlilik: hepsi ? 100 * katildi / hepsi : 0,
        MacDakika: toplam(p.map(h => h.MacDakika)),
    };
}

// Her girdi önce eğitim verisinin ortalaması ve sapmasıyla ölçeklenir, sonra katsayısıyla çarpılır
function etkiler(model, girdiler) {
    return model.girdiler.map((ad, i) => ({
        ad,
        etki: model.katsayi[i] * (girdiler[ad] - model.ortalama[i]) / model.sapma[i],
    }));
}

function analizEt(oyuncuId) {
    const tam = tamHaftalar();
    const haftalar = sorgu("SELECT * FROM vw_HaftalikPuan WHERE OyuncuId = ? ORDER BY HaftaBasi", [oyuncuId])
        .filter(h => tam.has(h.HaftaBasi));
    const girdiler = modelGirdileri(haftalar);
    if (!girdiler) return null;

    const riskEtkileri = etkiler(MODEL.risk, girdiler);
    const z = MODEL.risk.sabit + toplam(riskEtkileri.map(e => e.etki));
    const risk = 100 / (1 + Math.exp(-z));                               // lojistik fonksiyon
    const tahmin = MODEL.puan.sabit + toplam(etkiler(MODEL.puan, girdiler).map(e => e.etki));

    const analiz = {
        oyuncuId, girdiler, risk,
        tahmin: Math.max(0, Math.min(100, tahmin)),
        etkiler: riskEtkileri.sort((a, b) => Math.abs(b.etki) - Math.abs(a.etki)),
        seviye: risk >= RISK_YUKSEK ? "Yüksek" : risk >= RISK_ORTA ? "Orta" : "Düşük",
        zayif: sonOlcumler(oyuncuId).sort((a, b) => a.Puan - b.Puan)[0] || null,
    };
    analiz.neden = nedenYaz(analiz);
    analiz.oneriler = oneriYaz(analiz);
    return analiz;
}

function tumAnalizler() {
    return oyuncular().map(o => ({ ...o, analiz: analizEt(o.OyuncuId) }))
        .filter(o => o.analiz)
        .sort((a, b) => b.analiz.risk - a.analiz.risk);
}

const NEDENLER = {
    SonYuk: ["son hafta yükü yüksek", "son hafta yükü düşük"],
    MacDakika: ["çok maç oynadı", "az maç oynadı"],
    Egim: ["puanı yükseliyor", "puanı düşüyor"],
    FormFarki: ["son haftası iyi geçti", "son haftası zayıf geçti"],
};

function nedenYaz(a) {
    // Orta ve yüksek riskte riski en çok artıran, düşük riskte en çok azaltan iki etken yazılır
    const yon = a.risk >= RISK_ORTA ? 1 : -1;
    const ilkIki = a.etkiler.filter(x => x.etki * yon > 0.2).slice(0, 2);
    if (!ilkIki.length) return "Belirgin bir etken yok";
    const metin = ilkIki.map(e => {
        const ustunde = a.girdiler[e.ad] > MODEL.risk.ortalama[MODEL.risk.girdiler.indexOf(e.ad)];
        return NEDENLER[e.ad][ustunde ? 0 : 1];
    }).join(", ");
    return metin[0].toLocaleUpperCase("tr") + metin.slice(1);
}

const CALISMALAR = {
    "30 m sprint": "kısa mesafe hızlanma koşuları",
    "Maksimum hız": "uçan 30 metre koşuları",
    "Dayanıklılık (Yo-Yo IR1)": "aralıklı koşu (interval) çalışması",
    "Çeviklik (T-testi)": "yön değiştirme ve merdiven çalışması",
    "Dikey sıçrama": "sıçrama (pliometrik) çalışması",
    "Kuvvet (squat)": "alt vücut kuvvet çalışması",
};

function oneriYaz(a) {
    const o = [];
    const y = MODEL.risk.girdiler.indexOf("SonYuk");
    const yukYuksek = a.girdiler.SonYuk > MODEL.risk.ortalama[y] + MODEL.risk.sapma[y];
    if (a.risk >= RISK_ORTA && yukYuksek) o.push("Önümüzdeki hafta antrenman yükünü azaltmayı değerlendirin.");
    if (a.risk >= RISK_ORTA && a.girdiler.MacDakika >= 300) o.push("Bir sonraki maçta süresini paylaştırmayı düşünün.");
    if (a.girdiler.Devamlilik < 85) o.push("Antrenman devamlılığı için oyuncuyla görüşün.");
    if (a.risk >= RISK_ORTA && a.girdiler.Egim < -0.5) o.push("Puandaki düşüşün nedenini oyuncuyla konuşun.");
    if (a.zayif && a.zayif.Puan < 50 && !(a.risk >= RISK_YUKSEK && yukYuksek)) {
        o.push(`En zayıf testi ${a.zayif.OlcumAdi}: bireysel programa ${CALISMALAR[a.zayif.OlcumAdi] || "ek çalışma"} eklenebilir.`);
    }
    if (!o.length) o.push(a.risk >= RISK_ORTA ? "Bir hafta yakından izleyin, sonra yeniden değerlendirin." : "Mevcut programla devam edilebilir.");
    return o;
}

function riskSinifi(risk) {
    return risk >= RISK_YUKSEK ? "kotu" : risk >= RISK_ORTA ? "orta" : "iyi";
}
