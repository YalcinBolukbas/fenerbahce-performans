// Antrenman listesi ve yoklama formu

function antrenmanlarSayfasi(ay) {
    const aylar = sorgu("SELECT DISTINCT substr(Tarih, 1, 7) AS ay FROM Antrenmanlar ORDER BY ay DESC").map(x => x.ay);
    const secili = aylar.includes(ay) ? ay : aylar[0];
    const liste = sorgu(`SELECT a.*, t.TurAdi, SUM(k.Durum = 'Katıldı') AS Katildi, SUM(k.Durum = 'Katılmadı') AS Katilmadi, SUM(k.Durum = 'İzinli') AS Izinli,
                                AVG(k.Zorluk) AS Zorluk, AVG(k.KosuKm) AS Km, AVG(k.AntrenorPuani) AS Puan
                         FROM Antrenmanlar a JOIN AntrenmanTurleri t ON t.TurId = a.TurId
                         LEFT JOIN AntrenmanKatilimlari k ON k.AntrenmanId = a.AntrenmanId
                         WHERE a.Tarih LIKE ? || '%' GROUP BY a.AntrenmanId ORDER BY a.Tarih DESC, a.AntrenmanId DESC`, [secili || ""]);
    const ayAdi = a => `${AYLAR[Number(a.slice(5)) - 1]} ${a.slice(0, 4)}`;
    sayfayaYaz(`
        <div class="sayfa-basi">
            <div><h1>Antrenmanlar</h1><p>Yoklama, zorluk ve antrenör puanı burada girilir. Bir satıra tıklayarak kaydı düzenleyebilirsiniz.</p></div>
            <div class="arac">
                <label class="alan">Ay<select onchange="location.hash = '#/antrenmanlar/' + this.value">${aylar.map(a => `<option value="${a}" ${a === secili ? "selected" : ""}>${ayAdi(a)}</option>`).join("")}</select></label>
                <a class="dugme ana-dugme" href="#/antrenman/yeni">${ikon("ekle")}Yeni antrenman</a>
            </div>
        </div>
        <section class="panel duz"><div class="tablo-kap"><table>
            <thead><tr><th>Tarih</th><th>Tür</th><th class="sayi">Süre</th><th class="sayi">Katıldı</th><th class="sayi">Katılmadı</th><th class="sayi">İzinli</th><th class="sayi">Ort. zorluk</th><th class="sayi">Ort. km</th><th class="sayi">Antrenör puanı</th></tr></thead>
            <tbody>${liste.map(a => `<tr class="tiklanir" onclick="location.hash='#/antrenman/${a.AntrenmanId}'"><td><a href="#/antrenman/${a.AntrenmanId}">${tarih(a.Tarih)}</a></td><td>${a.TurAdi}</td><td class="sayi">${a.SureDk} dk</td><td class="sayi">${a.Katildi ?? 0}</td><td class="sayi">${a.Katilmadi ?? 0}</td><td class="sayi">${a.Izinli ?? 0}</td><td class="sayi">${sayi(a.Zorluk)}</td><td class="sayi">${sayi(a.Km)}</td><td class="sayi">${sayi(a.Puan)}</td></tr>`).join("")}</tbody>
        </table></div></section>`);
}

function antrenmanFormu(id) {
    const yeni = id === "yeni";
    const a = yeni ? { Tarih: sonrakiGun(veriTarihi()), TurId: 1, SureDk: 75 } : tekSatir("SELECT * FROM Antrenmanlar WHERE AntrenmanId = ?", [Number(id)]);
    if (!a) { location.hash = "#/antrenmanlar"; return; }
    const kayit = {};
    if (!yeni) sorgu("SELECT * FROM AntrenmanKatilimlari WHERE AntrenmanId = ?", [a.AntrenmanId]).forEach(k => { kayit[k.OyuncuId] = k; });
    const kadro = oyuncular(yeni).filter(o => o.Aktif || kayit[o.OyuncuId]);

    sayfayaYaz(`
        <div class="sayfa-basi"><div><h1>${yeni ? "Yeni antrenman" : "Antrenman kaydı"}</h1><p>Zorluk: antrenman sonunda oyuncunun 1 (çok kolay) ile 10 (en zor) arasında verdiği puandır.</p></div></div>
        <form id="antrenman-formu" class="panel" novalidate>
            <div class="form-izgara">
                <label class="alan">Tarih<input type="date" name="Tarih" value="${a.Tarih}"></label>
                <label class="alan">Tür<select name="TurId">${sorgu("SELECT * FROM AntrenmanTurleri").map(t => `<option value="${t.TurId}" ${t.TurId === a.TurId ? "selected" : ""}>${t.TurAdi}</option>`).join("")}</select></label>
                <label class="alan">Süre (dk)<input type="number" name="SureDk" min="15" max="180" value="${a.SureDk}"></label>
                <label class="alan">Not<input type="text" name="Aciklama" maxlength="120" value="${guvenli(a.Aciklama)}"></label>
            </div>
            <div class="tablo-kap icte"><table class="kadro-giris">
                <thead><tr><th>Oyuncu</th><th>Durum</th><th>Zorluk (1-10)</th><th>Koşu (km)</th><th>Antrenör puanı (1-10)</th></tr></thead>
                <tbody>${kadro.map(o => {
                    const k = kayit[o.OyuncuId] || { Durum: "Katıldı" };
                    return `<tr data-id="${o.OyuncuId}"><td><div class="kisi">${yuz(o)}<div><b>${guvenli(o.AdSoyad)}</b><span>${o.MevkiAdi}</span></div></div></td>
                        <td><select data-alan="Durum" aria-label="${guvenli(o.AdSoyad)} durum">${["Katıldı", "Katılmadı", "İzinli"].map(d => `<option ${d === k.Durum ? "selected" : ""}>${d}</option>`).join("")}</select></td>
                        <td><input type="number" data-alan="Zorluk" min="1" max="10" step="1" value="${k.Zorluk ?? ""}" aria-label="${guvenli(o.AdSoyad)} zorluk"></td>
                        <td><input type="number" data-alan="KosuKm" min="0" max="20" step="0.1" value="${k.KosuKm ?? ""}" aria-label="${guvenli(o.AdSoyad)} koşu"></td>
                        <td><input type="number" data-alan="AntrenorPuani" min="1" max="10" step="0.5" value="${k.AntrenorPuani ?? ""}" aria-label="${guvenli(o.AdSoyad)} antrenör puanı"></td></tr>`;
                }).join("")}</tbody></table></div>
            <div class="son-satir">
                ${yeni ? "" : `<button type="button" class="dugme sil" onclick="antrenmanSil(${a.AntrenmanId})">Antrenmanı sil</button>`}
                <a class="dugme" href="#/antrenmanlar">Vazgeç</a><button class="dugme ana-dugme">Kaydet</button>
            </div>
        </form>`);

    const form = document.getElementById("antrenman-formu");
    const satirlar = [...form.querySelectorAll("tr[data-id]")];
    const alan = (tr, ad) => tr.querySelector(`[data-alan=${ad}]`);
    satirlar.forEach(tr => {
        const durum = alan(tr, "Durum");
        const ayarla = () => ["Zorluk", "KosuKm", "AntrenorPuani"].forEach(ad => {
            alan(tr, ad).disabled = durum.value !== "Katıldı";
            if (durum.value !== "Katıldı") alan(tr, ad).value = "";
        });
        durum.onchange = ayarla;
        ayarla();
    });

    form.onsubmit = e => {
        e.preventDefault();
        const sure = Number(form.SureDk.value);
        if (!form.Tarih.value) return hataGoster(form, "Tarih seçin.");
        if (!Number.isInteger(sure) || sure < 15 || sure > 180) return hataGoster(form, "Süre 15 ile 180 dakika arasında olmalı.");
        const kayitlar = [];
        for (const tr of satirlar) {
            const ad = tr.querySelector("b").textContent, durum = alan(tr, "Durum").value;
            let z = null, km = null, p = null;
            if (durum === "Katıldı") {
                z = Number(alan(tr, "Zorluk").value); km = alan(tr, "KosuKm").value; p = Number(alan(tr, "AntrenorPuani").value);
                if (!Number.isInteger(z) || z < 1 || z > 10) return hataGoster(form, `${ad}: zorluk 1 ile 10 arasında tam sayı olmalı.`);
                if (km === "" || Number(km) < 0 || Number(km) > 20) return hataGoster(form, `${ad}: koşu mesafesi 0 ile 20 km arasında olmalı.`);
                if (!(p >= 1 && p <= 10)) return hataGoster(form, `${ad}: antrenör puanı 1 ile 10 arasında olmalı.`);
                km = Number(km);
            }
            kayitlar.push([Number(tr.dataset.id), durum, z, km, p]);
        }
        kaydet(() => {
            const bilgi = [form.Tarih.value, Number(form.TurId.value), sure, form.Aciklama.value.trim() || null];
            let aid = a.AntrenmanId;
            if (yeni) {
                vt.run("INSERT INTO Antrenmanlar (Tarih, TurId, SureDk, Aciklama) VALUES (?,?,?,?)", bilgi);
                aid = sonEklenenId();
            } else {
                vt.run("UPDATE Antrenmanlar SET Tarih=?, TurId=?, SureDk=?, Aciklama=? WHERE AntrenmanId=?", [...bilgi, aid]);
                vt.run("DELETE FROM AntrenmanKatilimlari WHERE AntrenmanId = ?", [aid]);
            }
            kayitlar.forEach(k => vt.run("INSERT INTO AntrenmanKatilimlari (AntrenmanId, OyuncuId, Durum, Zorluk, KosuKm, AntrenorPuani) VALUES (?,?,?,?,?,?)", [aid, ...k]));
        });
        bildir("Antrenman kaydedildi, puanlar güncellendi.");
        location.hash = "#/antrenmanlar/" + form.Tarih.value.slice(0, 7);
    };
}

function antrenmanSil(id) {
    if (!confirm("Bu antrenman ve yoklaması silinsin mi? Bu işlem geri alınamaz.")) return;
    kaydet(() => vt.run("DELETE FROM Antrenmanlar WHERE AntrenmanId = ?", [id]));
    bildir("Antrenman silindi.");
    location.hash = "#/antrenmanlar";
}

function sonrakiGun(t) {
    const d = new Date(t + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
}
