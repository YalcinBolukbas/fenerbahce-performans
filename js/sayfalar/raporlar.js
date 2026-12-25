// Takım raporu: tablo, CSV ve yazdırma

const raporSecimi = { hafta: 4, mevki: 0 };

const RAPOR_SUTUNLARI = [
    ["Forma no", o => o.FormaNo, v => v], ["Oyuncu", o => o.AdSoyad, v => guvenli(v)], ["Mevki", o => o.MevkiAdi, v => v],
    ["Puan", o => o.puan, v => sayi(v)], ["Eğilim", o => o.egim, v => isaretli(v, 1)], ["Maç p.", o => o.macPuani, v => sayi(v)], ["Antr. p.", o => o.antrenmanPuani, v => sayi(v)], ["Fiz. p.", o => o.fizikselPuan, v => sayi(v)],
    ["Devam %", o => o.devamlilik, v => sayi(v, 0)], ["Yük", o => o.yuk, v => sayi(v, 0)], ["Maç", o => o.mac, v => v], ["Dakika", o => o.dakika, v => sayi(v, 0)], ["Gol", o => o.gol, v => v], ["Asist", o => o.asist, v => v],
    ["Pas %", o => o.pasIsabeti, v => sayi(v, 0)], ["Risk", o => o.risk, v => sayi(v, 0)],
];

function raporVerisi() {
    const aralik = donem(raporSecimi.hafta).simdi;
    const liste = oyuncuOzetleri(aralik).filter(o => !raporSecimi.mevki || o.MevkiId === raporSecimi.mevki)
        .map(o => ({ ...o, risk: analizEt(o.OyuncuId)?.risk ?? null })).sort((a, b) => (b.puan ?? 0) - (a.puan ?? 0));
    return { aralik, liste };
}

function raporlarSayfasi() {
    const { aralik, liste } = raporVerisi();
    const g = gostergeler(aralik, raporSecimi.mevki);
    sayfayaYaz(`
        <div class="sayfa-basi">
            <div><h1>Takım performans raporu</h1><p>${tarih(aralik.bas)} – ${tarih(aralik.son)}, ${raporSecimi.mevki ? MEVKILER[raporSecimi.mevki] : "tüm mevkiler"}</p></div>
            <div class="arac">
                ${donemSecici(raporSecimi.hafta, "raporSecimi.hafta = Number(this.value); yonlendir()")}
                ${mevkiSecici(raporSecimi.mevki, "raporSecimi.mevki = Number(this.value); yonlendir()")}
                <button class="dugme" onclick="raporuIndir()">${ikon("indir")}Excel için indir (CSV)</button>
                <button class="dugme ana-dugme" onclick="window.print()">${ikon("yazdir")}Yazdır / PDF</button>
            </div>
        </div>
        <section class="panel" style="margin-bottom:16px"><header><h2>Dönem özeti</h2></header><p style="margin:0;max-width:90ch">${raporOzeti(g, liste)}</p></section>
        <section class="panel uzun"><header><h2>Oyuncu tablosu</h2><p>Puana göre sıralı</p></header><div class="tablo-kap"><table>
            <thead><tr>${RAPOR_SUTUNLARI.map((s, i) => `<th class="${i === 0 || i > 2 ? "sayi" : ""}">${s[0]}</th>`).join("")}</tr></thead>
            <tbody>${liste.map(o => `<tr>${RAPOR_SUTUNLARI.map((s, i) => `<td class="${i === 0 || i > 2 ? "sayi" : ""}">${i === 1 ? `<a href="#/oyuncu/${o.OyuncuId}">${guvenli(o.AdSoyad)}</a>` : s[2](s[1](o))}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`);
}

function raporOzeti(g, liste) {
    const enIyi = liste[0], yukselen = [...liste].sort((a, b) => b.egim - a.egim)[0], riskli = liste.filter(o => o.risk >= RISK_YUKSEK);
    if (!enIyi) return "Bu seçimde kayıt yok.";
    return `Dönemin ortalama performans puanı <b>${sayi(g.puan)}</b>, antrenman devamlılığı <b>${yuzde(g.devamlilik, 1)}</b>. Takım ${g.macSayisi} maçta ${g.galibiyet} galibiyet, ${g.beraberlik} beraberlik ve ${g.maglubiyet} mağlubiyet aldı. `
        + `En yüksek puan <b>${guvenli(enIyi.AdSoyad)}</b> (${sayi(enIyi.puan)}), en çok yükselen oyuncu <b>${guvenli(yukselen.AdSoyad)}</b> (haftada ${isaretli(yukselen.egim)}). `
        + (riskli.length ? `Düşüş riski yüksek oyuncular: ${riskli.map(o => guvenli(o.AdSoyad)).join(", ")}.` : "Düşüş riski yüksek oyuncu yok.");
}

function raporuIndir() {
    const { aralik, liste } = raporVerisi();
    const hucre = v => { const m = v === null || v === undefined ? "" : typeof v === "number" ? String(Math.round(v * 100) / 100).replace(".", ",") : String(v); return /[;"\n]/.test(m) ? `"${m.replace(/"/g, '""')}"` : m; };
    const satirlar = [RAPOR_SUTUNLARI.map(s => s[0]), ...liste.map(o => RAPOR_SUTUNLARI.map(s => s[1](o)))].map(s => s.map(hucre).join(";"));
    dosyaIndir(`takim_raporu_${aralik.bas}_${aralik.son}.csv`, "\uFEFF" + satirlar.join("\r\n"), "text/csv;charset=utf-8");
    bildir("Rapor indirildi.");
}
