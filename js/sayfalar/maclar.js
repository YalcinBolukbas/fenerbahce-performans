// Maç listesi, maç ayrıntısı ve istatistik girişi

function maclarSayfasi() {
    const maclar = sorgu(`SELECT m.*, (SELECT o.OyuncuId FROM vw_MacPuani p JOIN Oyuncular o ON o.OyuncuId = p.OyuncuId
                                       WHERE p.MacId = m.MacId AND p.Dakika >= 45 ORDER BY p.MacPuani DESC LIMIT 1) AS EnIyi,
                                 (SELECT AVG(MacPuani) FROM vw_MacPuani p WHERE p.MacId = m.MacId) AS OrtPuan
                          FROM Maclar m ORDER BY m.Tarih DESC`);
    const kadro = Object.fromEntries(oyuncular(false).map(o => [o.OyuncuId, o]));
    const say = f => maclar.filter(f).length;
    sayfayaYaz(`
        <div class="sayfa-basi">
            <div><h1>Maçlar</h1><p>${maclar.length} maç: ${say(m => m.AttigiGol > m.YedigiGol)} galibiyet, ${say(m => m.AttigiGol === m.YedigiGol)} beraberlik, ${say(m => m.AttigiGol < m.YedigiGol)} mağlubiyet. Sonuçlar örnek veridir.</p></div>
            <div class="arac"><a class="dugme ana-dugme" href="#/mac/yeni">${ikon("ekle")}Yeni maç</a></div>
        </div>
        <section class="panel duz"><div class="tablo-kap"><table>
            <thead><tr><th>Sonuç</th><th>Rakip</th><th>Tarih</th><th>Saha</th><th class="sayi">Ort. oyuncu puanı</th><th>Maçın en iyisi</th></tr></thead>
            <tbody>${maclar.map(m => `<tr class="tiklanir" onclick="location.hash='#/mac/${m.MacId}'"><td><div class="macbilgi">${macSonucu(m)}<span class="skor">${m.AttigiGol}-${m.YedigiGol}</span></div></td>
                <td><a href="#/mac/${m.MacId}">${guvenli(m.Rakip)}</a></td><td>${tarih(m.Tarih)}</td><td>${m.Saha}</td><td class="sayi">${sayi(m.OrtPuan)}</td><td>${m.EnIyi ? guvenli(kadro[m.EnIyi].AdSoyad) : "–"}</td></tr>`).join("")}</tbody>
        </table></div></section>`);
}

function macSayfasi(id, islem) {
    if (id === "yeni" || islem === "duzenle") return macFormu(id === "yeni" ? null : Number(id));
    const m = tekSatir("SELECT * FROM Maclar WHERE MacId = ?", [Number(id)]);
    if (!m) { location.hash = "#/maclar"; return; }
    const s = sorgu(`SELECT p.*, o.Ad, o.Soyad, o.FormaNo, o.Fotograf, o.MevkiDetay, k.MevkiAdi FROM vw_MacPuani p JOIN Oyuncular o ON o.OyuncuId = p.OyuncuId
                     JOIN Mevkiler k ON k.MevkiId = o.MevkiId WHERE p.MacId = ? ORDER BY p.Dakika DESC, o.MevkiId, o.FormaNo`, [m.MacId]);
    sayfayaYaz(`
        <div class="sayfa-basi">
            <div><h1>${m.Saha === "İç saha" ? `Fenerbahçe ${m.AttigiGol}-${m.YedigiGol} ${guvenli(m.Rakip)}` : `${guvenli(m.Rakip)} ${m.YedigiGol}-${m.AttigiGol} Fenerbahçe`}</h1><p>${tarih(m.Tarih)}, ${m.Saha.toLocaleLowerCase("tr")}. Örnek maç kaydı.</p></div>
            <div class="arac"><a class="dugme" href="#/maclar">Maç listesi</a><a class="dugme" href="#/mac/${m.MacId}/duzenle">${ikon("duzenle")}Düzenle</a></div>
        </div>
        <section class="panel"><header><h2>Oyuncu istatistikleri</h2><p>Puan 0–100 arasıdır</p></header><div class="tablo-kap"><table>
            <thead><tr><th>Oyuncu</th><th class="sayi">Dk</th><th class="sayi">Gol</th><th class="sayi">Asist</th><th class="sayi">İsabetli şut</th><th class="sayi">Pas</th><th class="sayi">İsabet</th><th class="sayi">Top kapma</th><th class="sayi">Kurtarış</th><th class="sayi">Km</th><th>Puan</th></tr></thead>
            <tbody>${s.map(x => `<tr><td>${kisi(x, x.MevkiDetay || x.MevkiAdi)}</td><td class="sayi">${x.Dakika}</td><td class="sayi">${x.Gol}</td><td class="sayi">${x.Asist}</td><td class="sayi">${x.IsabetliSut}</td><td class="sayi">${x.BasariliPas}/${x.Pas}</td><td class="sayi">${x.Pas ? yuzde(100 * x.BasariliPas / x.Pas) : "–"}</td><td class="sayi">${x.TopKapma}</td><td class="sayi">${x.Kurtaris || "–"}</td><td class="sayi">${sayi(x.KosuKm)}</td><td>${puanCubugu(x.MacPuani)}</td></tr>`).join("")}</tbody>
        </table></div></section>`);
}

const MAC_ALANLARI = [["Dakika", "Dk", 120], ["Gol", "Gol", 15], ["Asist", "Asist", 15], ["IsabetliSut", "İsb. şut", 30], ["Pas", "Pas", 250], ["BasariliPas", "Başarılı", 250], ["TopKapma", "Top kapma", 40], ["Kurtaris", "Kurtarış", 30], ["KosuKm", "Km", 20]];

function macFormu(id) {
    const m = id ? tekSatir("SELECT * FROM Maclar WHERE MacId = ?", [id]) : { Tarih: sonrakiGun(veriTarihi()), Rakip: "", Saha: "İç saha", AttigiGol: 0, YedigiGol: 0 };
    if (!m) { location.hash = "#/maclar"; return; }
    const kayit = {};
    if (id) sorgu("SELECT * FROM MacIstatistikleri WHERE MacId = ?", [id]).forEach(x => { kayit[x.OyuncuId] = x; });
    const kadro = oyuncular(!id).filter(o => o.Aktif || kayit[o.OyuncuId]);
    sayfayaYaz(`
        <div class="sayfa-basi"><div><h1>${id ? "Maçı düzenle" : "Yeni maç"}</h1><p>Oynayan oyuncuları işaretleyin ve istatistiklerini girin. Boş bırakılan alan 0 sayılır.</p></div></div>
        <form id="mac-formu" class="panel" novalidate>
            <div class="form-izgara">
                <label class="alan">Rakip<input type="text" name="Rakip" maxlength="60" value="${guvenli(m.Rakip)}"></label>
                <label class="alan">Tarih<input type="date" name="Tarih" value="${m.Tarih}"></label>
                <label class="alan">Saha<select name="Saha">${["İç saha", "Deplasman"].map(s => `<option ${s === m.Saha ? "selected" : ""}>${s}</option>`).join("")}</select></label>
                <label class="alan">Fenerbahçe gol<input type="number" name="AttigiGol" min="0" max="20" value="${m.AttigiGol}"></label>
                <label class="alan">Rakip gol<input type="number" name="YedigiGol" min="0" max="20" value="${m.YedigiGol}"></label>
            </div>
            <div class="tablo-kap icte"><table class="kadro-giris">
                <thead><tr><th>Oynadı</th><th>Oyuncu</th>${MAC_ALANLARI.map(a => `<th>${a[1]}</th>`).join("")}</tr></thead>
                <tbody>${kadro.map(o => {
                    const k = kayit[o.OyuncuId];
                    return `<tr data-id="${o.OyuncuId}"><td><input type="checkbox" ${k ? "checked" : ""} aria-label="${guvenli(o.AdSoyad)} oynadı"></td>
                        <td><div class="kisi">${yuz(o)}<div><b>${guvenli(o.AdSoyad)}</b><span>${o.MevkiAdi}</span></div></div></td>
                        ${MAC_ALANLARI.map(a => `<td><input type="number" data-alan="${a[0]}" min="0" max="${a[2]}" step="${a[0] === "KosuKm" ? 0.1 : 1}" value="${k ? k[a[0]] : a[0] === "Dakika" ? 90 : ""}" aria-label="${guvenli(o.AdSoyad)} ${a[1]}"></td>`).join("")}</tr>`;
                }).join("")}</tbody></table></div>
            <div class="son-satir">
                ${id ? `<button type="button" class="dugme sil" onclick="macSil(${id})">Maçı sil</button>` : ""}
                <a class="dugme" href="#/maclar">Vazgeç</a><button class="dugme ana-dugme">Kaydet</button>
            </div>
        </form>`);

    const form = document.getElementById("mac-formu");
    const satirlar = [...form.querySelectorAll("tr[data-id]")];
    satirlar.forEach(tr => {
        const kutu = tr.querySelector("[type=checkbox]");
        const ayarla = () => { tr.classList.toggle("disarida", !kutu.checked); tr.querySelectorAll("[data-alan]").forEach(i => { i.disabled = !kutu.checked; }); };
        kutu.onchange = ayarla;
        ayarla();
    });

    form.onsubmit = e => {
        e.preventDefault();
        const atilan = Number(form.AttigiGol.value), yenen = Number(form.YedigiGol.value), rakip = form.Rakip.value.trim();
        if (!rakip) return hataGoster(form, "Rakip takımın adını yazın.");
        if (!form.Tarih.value) return hataGoster(form, "Tarih seçin.");
        if (![atilan, yenen].every(g => Number.isInteger(g) && g >= 0 && g <= 20)) return hataGoster(form, "Gol sayıları 0 ile 20 arasında olmalı.");
        const kayitlar = [];
        for (const tr of satirlar.filter(t => t.querySelector("[type=checkbox]").checked)) {
            const ad = tr.querySelector("b").textContent, v = {};
            for (const [a, etiket, ust] of MAC_ALANLARI) {
                v[a] = Number(tr.querySelector(`[data-alan=${a}]`).value || 0);
                if (v[a] < 0 || v[a] > ust || (a !== "KosuKm" && !Number.isInteger(v[a]))) return hataGoster(form, `${ad}: "${etiket}" alanı 0 ile ${ust} arasında olmalı.`);
            }
            if (v.Dakika < 1) return hataGoster(form, `${ad}: oynadığı dakika en az 1 olmalı.`);
            if (v.BasariliPas > v.Pas) return hataGoster(form, `${ad}: başarılı pas, toplam pastan fazla olamaz.`);
            if (v.Gol > v.IsabetliSut) return hataGoster(form, `${ad}: gol sayısı isabetli şuttan fazla olamaz.`);
            kayitlar.push([Number(tr.dataset.id), v]);
        }
        if (kayitlar.length < 11 || kayitlar.length > 16) return hataGoster(form, `En az 11, en çok 16 oyuncu işaretlenmeli. Şu an: ${kayitlar.length}.`);
        const dk = toplam(kayitlar.map(k => k[1].Dakika)), gol = toplam(kayitlar.map(k => k[1].Gol)), asist = toplam(kayitlar.map(k => k[1].Asist));
        if (dk > 11 * 120) return hataGoster(form, `Oyuncuların toplam dakikası ${dk}. Sahada aynı anda 11 oyuncu olduğu için en çok 1320 olabilir.`);
        if (gol > atilan) return hataGoster(form, `Oyunculara ${gol} gol yazıldı ama takım ${atilan} gol attı.`);
        if (asist > atilan) return hataGoster(form, `Asist sayısı (${asist}) takımın gol sayısından fazla olamaz.`);
        let mid = id;
        kaydet(() => {
            const bilgi = [form.Tarih.value, rakip, form.Saha.value, atilan, yenen];
            if (id) {
                vt.run("UPDATE Maclar SET Tarih=?, Rakip=?, Saha=?, AttigiGol=?, YedigiGol=? WHERE MacId=?", [...bilgi, id]);
                vt.run("DELETE FROM MacIstatistikleri WHERE MacId = ?", [id]);
            } else {
                vt.run("INSERT INTO Maclar (Tarih, Rakip, Saha, AttigiGol, YedigiGol) VALUES (?,?,?,?,?)", bilgi);
                mid = sonEklenenId();
            }
            const adlar = MAC_ALANLARI.map(a => a[0]);
            kayitlar.forEach(([oid, v]) => vt.run(`INSERT INTO MacIstatistikleri (MacId, OyuncuId, ${adlar.join(", ")}) VALUES (?,?${",?".repeat(adlar.length)})`, [mid, oid, ...adlar.map(a => v[a])]));
        });
        bildir("Maç kaydedildi, puanlar güncellendi.");
        location.hash = "#/mac/" + mid;
    };
}

function macSil(id) {
    if (!confirm("Bu maç ve istatistikleri silinsin mi? Bu işlem geri alınamaz.")) return;
    kaydet(() => vt.run("DELETE FROM Maclar WHERE MacId = ?", [id]));
    bildir("Maç silindi.");
    location.hash = "#/maclar";
}
