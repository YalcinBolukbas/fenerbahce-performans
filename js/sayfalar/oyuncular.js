// Oyuncu listesi, oyuncu ekleme ve düzenleme

const listeSecimi = { ara: "", mevki: 0, sira: "no" };

function oyuncularSayfasi() {
    sayfayaYaz(`
        <div class="sayfa-basi">
            <div><h1>Oyuncular</h1><p>Puanlar son 4 haftanın ortalamasıdır. Ayrıntı için karta tıklayın.</p></div>
            <div class="arac">
                <label class="alan">Ara<input type="search" id="ara" value="${guvenli(listeSecimi.ara)}" placeholder="Ad veya forma no"></label>
                ${mevkiSecici(listeSecimi.mevki, "listeSecimi.mevki = Number(this.value); kadroyuCiz()")}
                <label class="alan">Sıralama<select id="sira">
                    <option value="no">Forma numarası</option><option value="puan">Puan (yüksekten)</option><option value="ad">Ad</option></select></label>
                <button class="dugme ana-dugme" onclick="oyuncuFormu()">${ikon("ekle")}Yeni oyuncu</button>
            </div>
        </div>
        <div class="kadro" id="kadro"></div>`);
    const ara = document.getElementById("ara"), sira = document.getElementById("sira");
    sira.value = listeSecimi.sira;
    ara.oninput = () => { listeSecimi.ara = ara.value; kadroyuCiz(); };
    sira.onchange = () => { listeSecimi.sira = sira.value; kadroyuCiz(); };
    kadroyuCiz();
}

function kadroyuCiz() {
    const aranan = listeSecimi.ara.trim().toLocaleLowerCase("tr");
    const liste = oyuncuOzetleri(donem(4).simdi)
        .filter(o => !listeSecimi.mevki || o.MevkiId === listeSecimi.mevki)
        .filter(o => !aranan || o.AdSoyad.toLocaleLowerCase("tr").includes(aranan) || String(o.FormaNo) === aranan);
    const kart = o => {
        const a = analizEt(o.OyuncuId);
        return `<a class="oyuncu-kart" href="#/oyuncu/${o.OyuncuId}">
            <div class="resim"><span class="no">${o.FormaNo}</span>${o.Fotograf ? `<img src="${guvenli(o.Fotograf)}" alt="${guvenli(o.AdSoyad)}" loading="lazy">` : ""}</div>
            <div class="alt"><b>${guvenli(o.AdSoyad)}</b><span>${guvenli(o.MevkiDetay || o.MevkiAdi)}, ${yas(o.DogumTarihi)} yaş</span>
            <div class="satir"><strong>${sayi(o.puan)}</strong>${a ? `<span class="etiket ${riskSinifi(a.risk)}">${a.seviye} risk</span>` : '<span class="etiket">Veri az</span>'}</div></div></a>`;
    };
    const siralar = { puan: (a, b) => (b.puan ?? -1) - (a.puan ?? -1), ad: (a, b) => a.AdSoyad.localeCompare(b.AdSoyad, "tr"), no: (a, b) => a.FormaNo - b.FormaNo };
    liste.sort(siralar[listeSecimi.sira]);
    let html = "";
    if (listeSecimi.sira === "no") {
        for (const [id, ad] of Object.entries(MEVKILER)) {
            const grup = liste.filter(o => o.MevkiId === Number(id));
            if (grup.length) html += `<h2 class="mevki-baslik">${ad}</h2>` + grup.map(kart).join("");
        }
    } else {
        html = liste.map(kart).join("");
    }
    document.getElementById("kadro").innerHTML = html || '<p class="soluk">Bu aramaya uyan oyuncu yok.</p>';
}

function oyuncuFormu(id) {
    const o = id ? oyuncuBul(id) : { MevkiId: 2 };
    pencereAc(id ? "Oyuncuyu düzenle" : "Yeni oyuncu", `
        <form id="oyuncu-formu" novalidate>
            <div class="form-izgara">
                <label class="alan">Ad<input type="text" name="Ad" maxlength="50" value="${guvenli(o.Ad)}"></label>
                <label class="alan">Soyad<input type="text" name="Soyad" maxlength="50" value="${guvenli(o.Soyad)}"></label>
                <label class="alan">Forma no<input type="number" name="FormaNo" min="1" max="99" value="${o.FormaNo ?? ""}"></label>
                <label class="alan">Mevki<select name="MevkiId">${Object.entries(MEVKILER).map(([m, ad]) => `<option value="${m}" ${Number(m) === o.MevkiId ? "selected" : ""}>${ad}</option>`).join("")}</select></label>
                <label class="alan">Mevki detayı<input type="text" name="MevkiDetay" maxlength="40" value="${guvenli(o.MevkiDetay)}" placeholder="Örn. Sol bek"></label>
                <label class="alan">Doğum tarihi<input type="date" name="DogumTarihi" value="${o.DogumTarihi || ""}"></label>
                <label class="alan">Boy (cm)<input type="number" name="BoyCm" min="140" max="220" value="${o.BoyCm ?? ""}"></label>
                <label class="alan">Fotoğraf<input type="file" name="Foto" accept="image/jpeg,image/png,image/webp"></label>
            </div>
            <div class="son-satir">
                ${id ? `<button type="button" class="dugme sil" onclick="oyuncuyuPasifYap(${id})">Kadrodan çıkar</button>` : ""}
                <button type="button" class="dugme" onclick="pencereKapat()">Vazgeç</button>
                <button class="dugme ana-dugme">Kaydet</button>
            </div>
        </form>`);

    document.getElementById("oyuncu-formu").onsubmit = async e => {
        e.preventDefault();
        const f = e.target;
        const v = {
            Ad: f.Ad.value.trim(), Soyad: f.Soyad.value.trim(), FormaNo: Number(f.FormaNo.value), MevkiId: Number(f.MevkiId.value),
            MevkiDetay: f.MevkiDetay.value.trim() || null, DogumTarihi: f.DogumTarihi.value, BoyCm: f.BoyCm.value ? Number(f.BoyCm.value) : null,
        };
        if (!v.Ad || !v.Soyad) return hataGoster(f, "Ad ve soyad yazılmalı.");
        if (!Number.isInteger(v.FormaNo) || v.FormaNo < 1 || v.FormaNo > 99) return hataGoster(f, "Forma numarası 1 ile 99 arasında olmalı.");
        const ayniNo = tekSatir("SELECT Ad, Soyad FROM Oyuncular WHERE FormaNo = ? AND Aktif = 1 AND OyuncuId <> ?", [v.FormaNo, id || 0]);
        if (ayniNo) return hataGoster(f, `${v.FormaNo} numarayı ${ayniNo.Ad} ${ayniNo.Soyad} giyiyor.`);
        if (!v.DogumTarihi || yas(v.DogumTarihi) < 15 || yas(v.DogumTarihi) > 50) return hataGoster(f, "Geçerli bir doğum tarihi seçin (15-50 yaş).");
        if (v.BoyCm !== null && (v.BoyCm < 140 || v.BoyCm > 220)) return hataGoster(f, "Boy 140 ile 220 cm arasında olmalı.");
        let foto = o.Fotograf || null;
        if (f.Foto.files[0]) {
            try { foto = await fotografiKucult(f.Foto.files[0]); } catch (hata) { return hataGoster(f, "Fotoğraf okunamadı. JPG, PNG veya WEBP seçin."); }
        }
        const degerler = [v.FormaNo, v.Ad, v.Soyad, v.MevkiId, v.MevkiDetay, v.DogumTarihi, v.BoyCm, foto];
        let yeniId = id;
        kaydet(() => {
            if (id) {
                vt.run("UPDATE Oyuncular SET FormaNo=?, Ad=?, Soyad=?, MevkiId=?, MevkiDetay=?, DogumTarihi=?, BoyCm=?, Fotograf=? WHERE OyuncuId=?", [...degerler, id]);
            } else {
                vt.run("INSERT INTO Oyuncular (FormaNo, Ad, Soyad, MevkiId, MevkiDetay, DogumTarihi, BoyCm, Fotograf) VALUES (?,?,?,?,?,?,?,?)", degerler);
                yeniId = sonEklenenId();
            }
        });
        pencereKapat();
        bildir(id ? "Oyuncu bilgileri güncellendi." : "Oyuncu kadroya eklendi.");
        if (location.hash === "#/oyuncu/" + yeniId) yonlendir(); else location.hash = "#/oyuncu/" + yeniId;
    };
}

// Yüklenen fotoğraf veritabanını şişirmesin diye en fazla 300 piksel genişliğe indirilir
async function fotografiKucult(dosya) {
    const resim = await createImageBitmap(dosya);
    const oran = Math.min(1, 300 / resim.width);
    const tuval = document.createElement("canvas");
    tuval.width = Math.round(resim.width * oran);
    tuval.height = Math.round(resim.height * oran);
    const c = tuval.getContext("2d");
    c.fillStyle = "#fff";
    c.fillRect(0, 0, tuval.width, tuval.height);
    c.drawImage(resim, 0, 0, tuval.width, tuval.height);
    return tuval.toDataURL("image/jpeg", 0.85);
}

function oyuncuyuPasifYap(id) {
    const o = oyuncuBul(id);
    if (!confirm(`${o.AdSoyad} kadrodan çıkarılsın mı? Geçmiş kayıtları silinmez.`)) return;
    kaydet(() => vt.run("UPDATE Oyuncular SET Aktif = 0 WHERE OyuncuId = ?", [id]));
    pencereKapat();
    bildir("Oyuncu kadrodan çıkarıldı.");
    location.hash = "#/oyuncular";
}
