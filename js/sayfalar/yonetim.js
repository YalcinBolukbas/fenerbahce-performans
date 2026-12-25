// Kullanıcı hesapları ve veritabanı ekranı

const ORNEK_SORGULAR = {
    "En çok gol atanlar": "SELECT o.Ad || ' ' || o.Soyad AS Oyuncu, SUM(i.Gol) AS Gol, SUM(i.Dakika) AS Dakika\nFROM MacIstatistikleri i\nJOIN Oyuncular o ON o.OyuncuId = i.OyuncuId\nGROUP BY o.OyuncuId\nORDER BY Gol DESC\nLIMIT 10",
    "Mevkilere göre ortalama puan": "SELECT m.MevkiAdi, ROUND(AVG(h.Puan), 1) AS OrtalamaPuan\nFROM vw_HaftalikPuan h\nJOIN Oyuncular o ON o.OyuncuId = h.OyuncuId\nJOIN Mevkiler m ON m.MevkiId = o.MevkiId\nGROUP BY m.MevkiId",
    "Devamlılığı en düşük 5 oyuncu": "SELECT o.Ad || ' ' || o.Soyad AS Oyuncu,\n       ROUND(100.0 * SUM(k.Durum = 'Katıldı') / SUM(k.Durum <> 'İzinli'), 1) AS Devamlilik\nFROM AntrenmanKatilimlari k\nJOIN Oyuncular o ON o.OyuncuId = k.OyuncuId\nGROUP BY o.OyuncuId\nORDER BY Devamlilik\nLIMIT 5",
};

function yonetimSayfasi() {
    const kullanicilar = sorgu("SELECT k.*, r.RolAdi FROM Kullanicilar k JOIN Roller r ON r.RolId = k.RolId ORDER BY k.KullaniciId");
    const tablolar = sorgu("SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name")
        .map(t => ({ ...t, adet: tekSatir(`SELECT COUNT(*) AS n FROM "${t.name}"`).n }));
    sayfayaYaz(`
        <div class="sayfa-basi"><div><h1>Yönetim</h1><p>Kullanıcı hesapları ve veritabanı</p></div></div>
        <section class="panel" style="margin-bottom:16px"><header><h2>Kullanıcılar</h2><button class="dugme ufak" onclick="kullaniciFormu()">${ikon("ekle")}Yeni hesap</button></header>
            <div class="tablo-kap"><table><thead><tr><th>Ad</th><th>Kullanıcı adı</th><th>Rol</th><th></th></tr></thead><tbody>
            ${kullanicilar.map(k => `<tr><td>${guvenli(k.AdSoyad)}</td><td>${guvenli(k.KullaniciAdi)}</td><td>${k.RolAdi}</td><td class="sag">${k.KullaniciId > 2 ? `<button class="dugme ufak sil" onclick="kullaniciSil(${k.KullaniciId})">Sil</button>` : '<span class="soluk kucuk">Deneme hesabı</span>'}</td></tr>`).join("")}</tbody></table></div></section>
        <div class="izgara" style="grid-template-columns:minmax(0,300px) minmax(0,1fr)" id="vt-izgara">
            <section class="panel"><header><h2>Tablolar</h2><p>Kayıt sayısı</p></header><ul class="siralama">
                ${tablolar.map(t => `<li><a href="javascript:void 0" onclick="sorguyuYaz('SELECT * FROM ${t.name} LIMIT 50')">${t.name}</a><span class="soluk">${sayi(t.adet, 0)}</span></li>`).join("")}</ul></section>
            <section class="panel"><header><h2>SQL sorgusu</h2><p>Yalnızca SELECT çalışır</p></header>
                <div class="arac" style="margin-bottom:10px">${Object.keys(ORNEK_SORGULAR).map(ad => `<button class="dugme ufak" onclick="sorguyuYaz(ORNEK_SORGULAR['${ad}'])">${ad}</button>`).join("")}</div>
                <textarea id="sql" rows="7" spellcheck="false" style="font-family:Consolas,monospace;font-size:14px" aria-label="SQL sorgusu">${ORNEK_SORGULAR["En çok gol atanlar"]}</textarea>
                <div class="son-satir" style="margin:10px 0"><button class="dugme ana-dugme" onclick="sorguyuCalistir()">Çalıştır</button></div>
                <div id="sql-sonuc"></div></section>
        </div>
        <section class="panel" style="margin-bottom:16px"><header><h2>Power BI</h2></header><p>Power BI raporu verisini bu sistemden alır. Yeni kayıt girdikten sonra dosyayı indirin, Power BI klasöründeki eskisinin yerine koyun ve Power BI'da <b>Yenile</b> düğmesine basın.</p>
            <div class="arac"><button class="dugme" onclick="powerBiIndir()">${ikon("indir")}Power BI verisini indir</button></div></section>
        <section class="panel"><header><h2>Yedekleme</h2></header><p>Yaptığınız kayıtlar yalnızca bu tarayıcıda saklanır. Veritabanını dosya olarak indirebilir veya örnek veriye dönebilirsiniz.</p>
            <div class="arac"><button class="dugme" onclick="dosyaIndir('fenerbahce.db', vt.export(), 'application/octet-stream'); vt.run('PRAGMA foreign_keys = ON')">${ikon("indir")}Veritabanını indir (.db)</button><button class="dugme sil" onclick="veriyiSifirla()">Örnek veriye dön</button></div></section>`);
    if (innerWidth < 1000) document.getElementById("vt-izgara").style.gridTemplateColumns = "minmax(0,1fr)";
    sorguyuCalistir();
}

function sorguyuYaz(sql) {
    document.getElementById("sql").value = sql;
    sorguyuCalistir();
}

function sorguyuCalistir() {
    const sql = document.getElementById("sql").value.trim().replace(/;\s*$/, "");
    const hedef = document.getElementById("sql-sonuc");
    if (!/^(select|with)\b/i.test(sql) || sql.includes(";")) { hedef.innerHTML = '<p class="hata">Bu ekranda yalnızca tek bir SELECT sorgusu çalıştırılabilir.</p>'; return; }
    try {
        vt.run("PRAGMA query_only = ON");             // sorgu veriyi değiştiremesin
        const satirlar = sorgu(sql);
        if (!satirlar.length) { hedef.innerHTML = '<p class="soluk">Sorgu çalıştı, sonuç boş.</p>'; return; }
        const adlar = Object.keys(satirlar[0]);
        const goster = v => v === null ? '<span class="soluk">NULL</span>' : typeof v === "number" ? (Number.isInteger(v) ? v : v.toFixed(2)) : guvenli(String(v).slice(0, 60));
        hedef.innerHTML = `<p class="soluk kucuk">${satirlar.length} satır${satirlar.length > 200 ? ", ilk 200 gösteriliyor" : ""}</p><div class="tablo-kap icte" style="max-height:420px;overflow:auto"><table><thead><tr>${adlar.map(a => `<th>${guvenli(a)}</th>`).join("")}</tr></thead><tbody>${satirlar.slice(0, 200).map(s => `<tr>${adlar.map(a => `<td>${goster(s[a])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    } catch (hata) {
        hedef.innerHTML = `<p class="hata">Sorgu çalışmadı: ${guvenli(hata.message)}</p>`;
    } finally {
        vt.run("PRAGMA query_only = OFF");
    }
}

function kullaniciFormu() {
    const bos = sorgu("SELECT OyuncuId, FormaNo, Ad || ' ' || Soyad AS AdSoyad FROM Oyuncular WHERE Aktif = 1 AND OyuncuId NOT IN (SELECT OyuncuId FROM Kullanicilar WHERE OyuncuId IS NOT NULL) ORDER BY FormaNo");
    pencereAc("Yeni hesap", `<form id="kullanici-formu" novalidate>
        <div class="form-izgara">
            <label class="alan">Rol<select name="Rol"><option value="2">Futbolcu</option><option value="1">Yönetici</option></select></label>
            <label class="alan" id="oyuncu-alani">Oyuncu<select name="Oyuncu">${bos.map(o => `<option value="${o.OyuncuId}">${o.FormaNo} ${guvenli(o.AdSoyad)}</option>`).join("")}</select></label>
            <label class="alan gizli" id="ad-alani">Ad soyad<input type="text" name="AdSoyad" maxlength="80"></label>
            <label class="alan">Kullanıcı adı<input type="text" name="Kullanici" maxlength="30" autocapitalize="none" autocomplete="off"></label>
            <label class="alan">Parola<input type="password" name="Parola" autocomplete="new-password"></label>
        </div>
        <p class="soluk kucuk">Parola en az 8 karakter olmalı, harf ve rakam içermelidir.</p>
        <div class="son-satir"><button type="button" class="dugme" onclick="pencereKapat()">Vazgeç</button><button class="dugme ana-dugme">Hesabı oluştur</button></div></form>`);
    const f = document.getElementById("kullanici-formu");
    f.Rol.onchange = () => { const y = f.Rol.value === "1"; document.getElementById("oyuncu-alani").classList.toggle("gizli", y); document.getElementById("ad-alani").classList.toggle("gizli", !y); };
    f.onsubmit = async e => {
        e.preventDefault();
        const yonetici = f.Rol.value === "1", ad = f.Kullanici.value.trim().toLowerCase(), parola = f.Parola.value;
        if (!/^[a-z0-9._-]{3,30}$/.test(ad)) return hataGoster(f, "Kullanıcı adı en az 3 karakter olmalı; küçük harf, rakam, nokta ve tire kullanılabilir.");
        if (tekSatir("SELECT 1 FROM Kullanicilar WHERE KullaniciAdi = ?", [ad])) return hataGoster(f, "Bu kullanıcı adı alınmış.");
        if (parola.length < 8 || !/\p{L}/u.test(parola) || !/\d/.test(parola)) return hataGoster(f, "Parola en az 8 karakter olmalı, harf ve rakam içermelidir.");
        const oyuncu = yonetici ? null : oyuncuBul(Number(f.Oyuncu.value));
        const adSoyad = yonetici ? f.AdSoyad.value.trim() : oyuncu?.AdSoyad;
        if (!adSoyad) return hataGoster(f, yonetici ? "Ad soyad yazılmalı." : "Oyuncu seçin.");
        const ozet = await parolaOzeti(ad, parola);
        kaydet(() => vt.run("INSERT INTO Kullanicilar (KullaniciAdi, ParolaOzeti, AdSoyad, RolId, OyuncuId) VALUES (?,?,?,?,?)", [ad, ozet, adSoyad, Number(f.Rol.value), oyuncu?.OyuncuId ?? null]));
        pencereKapat();
        bildir("Hesap oluşturuldu.");
        yonlendir();
    };
}

function kullaniciSil(id) {
    if (id === oturum.KullaniciId) return bildir("Açık olan kendi hesabınızı silemezsiniz.");
    if (tekSatir("SELECT 1 FROM YonetimKararlari WHERE KullaniciId = ?", [id])) return bildir("Bu kullanıcının kayıtlı kararları var, hesap silinemez.");
    if (!confirm("Bu hesap silinsin mi?")) return;
    kaydet(() => vt.run("DELETE FROM Kullanicilar WHERE KullaniciId = ?", [id]));
    bildir("Hesap silindi.");
    yonlendir();
}

function veriyiSifirla() {
    if (!confirm("Eklediğiniz bütün kayıtlar silinip örnek veriye dönülsün mü?")) return;
    depoyuSil();
    location.reload();
}
