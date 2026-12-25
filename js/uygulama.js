// Sayfa geçişleri, menü, açılır pencere ve bildirimler.
// Adres çubuğundaki #/... kısmına göre ilgili ekranın fonksiyonu çağrılır.

const SAYFALAR = {
    giris: { ciz: girisSayfasi, herkes: true },
    proje: { ciz: projeSayfasi, herkes: true, baslik: "Proje hakkında" },
    panel: { ciz: panelSayfasi, rol: YONETICI, baslik: "Yönetim paneli" },
    oyuncular: { ciz: oyuncularSayfasi, rol: YONETICI, baslik: "Oyuncular" },
    oyuncu: { ciz: oyuncuSayfasi, baslik: "Oyuncu" },
    profil: { ciz: () => oyuncuSayfasi(oturum.OyuncuId), rol: FUTBOLCU, baslik: "Profilim" },
    antrenmanlar: { ciz: antrenmanlarSayfasi, rol: YONETICI, baslik: "Antrenmanlar" },
    antrenman: { ciz: antrenmanFormu, rol: YONETICI, baslik: "Antrenman" },
    antrenmanlarim: { ciz: antrenmanlarimSayfasi, rol: FUTBOLCU, baslik: "Antrenmanlarım" },
    maclar: { ciz: maclarSayfasi, rol: YONETICI, baslik: "Maçlar" },
    mac: { ciz: macSayfasi, rol: YONETICI, baslik: "Maç" },
    olcumler: { ciz: olcumlerSayfasi, rol: YONETICI, baslik: "Fiziksel testler" },
    karsilastir: { ciz: karsilastirSayfasi, rol: YONETICI, baslik: "Karşılaştırma" },
    yapayzeka: { ciz: yapayZekaSayfasi, rol: YONETICI, baslik: "Yapay zekâ" },
    raporlar: { ciz: raporlarSayfasi, rol: YONETICI, baslik: "Raporlar" },
    yonetim: { ciz: yonetimSayfasi, rol: YONETICI, baslik: "Yönetim" },
};

const YONETICI_MENUSU = [
    ["panel", "panel", "Yönetim paneli"], ["oyuncular", "oyuncular", "Oyuncular"], ["antrenmanlar", "antrenman", "Antrenmanlar"],
    ["maclar", "mac", "Maçlar"], ["olcumler", "olcum", "Fiziksel testler"], null,
    ["karsilastir", "karsilastir", "Karşılaştırma"], ["yapayzeka", "yapayzeka", "Yapay zekâ"], ["raporlar", "rapor", "Raporlar"], null,
    ["yonetim", "ayar", "Yönetim"], ["proje", "bilgi", "Proje hakkında"],
];
const FUTBOLCU_MENUSU = [["profil", "kisi", "Profilim"], ["antrenmanlarim", "antrenman", "Antrenmanlarım"], null, ["proje", "bilgi", "Proje hakkında"]];
const UST_SAYFA = { oyuncu: "oyuncular", antrenman: "antrenmanlar", mac: "maclar" };

function yonlendir() {
    const [ad, ...parametreler] = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
    let sayfa = SAYFALAR[ad];
    const baslangic = !oturum ? "giris" : yoneticiMi() ? "panel" : "profil";

    // Futbolcu yalnızca kendi kartını açabilir
    const baskasininKarti = ad === "oyuncu" && !yoneticiMi() && Number(parametreler[0]) !== oturum?.OyuncuId;
    if (!sayfa || (!sayfa.herkes && !oturum) || (sayfa.rol && sayfa.rol !== oturum?.RolId) || baskasininKarti || (ad === "giris" && oturum)) {
        if (ad !== baslangic) { location.replace("#/" + baslangic); return; }
        sayfa = SAYFALAR[baslangic];
    }

    grafikleriTemizle();
    document.title = (sayfa.baslik ? sayfa.baslik + " | " : "") + "Futbolcu Performans ve Yönetim Bilgi Sistemi";
    if (ad === "giris") { sayfa.ciz(); return; }
    cerceveCiz(ad);
    sayfa.ciz(...parametreler);
    window.scrollTo(0, 0);
}

function cerceveCiz(ad) {
    const menu = !oturum ? [["giris", "kisi", "Giriş yap"], ["proje", "bilgi", "Proje hakkında"]] : yoneticiMi() ? YONETICI_MENUSU : FUTBOLCU_MENUSU;
    const secili = UST_SAYFA[ad] || ad;
    document.getElementById("kok").innerHTML = `
        <div class="uygulama">
            <aside class="yan" id="yan">
                <div class="kimlik"><img src="gorseller/logo.png" alt="Fenerbahçe logosu"><div><b>Fenerbahçe</b><span>Performans ve Yönetim Bilgi Sistemi</span></div></div>
                <div class="cubuklu"></div>
                <nav aria-label="Ana menü">${menu.map(m => m ? `<a href="#/${m[0]}" class="${m[0] === secili ? "secili" : ""}" ${m[0] === secili ? 'aria-current="page"' : ""}>${ikon(m[1])}${m[2]}</a>` : "<hr>").join("")}</nav>
                <div class="kullanici">
                    ${oturum ? `<b>${guvenli(oturum.AdSoyad)}</b><span>${yoneticiMi() ? "Yönetici" : "Futbolcu"}</span>` : ""}
                    <div><button onclick="temaDegistir()">${document.documentElement.dataset.tema === "koyu" ? "Açık tema" : "Koyu tema"}</button>
                    ${oturum ? '<button onclick="cikisYap()">Çıkış</button>' : ""}</div>
                </div>
            </aside>
            <div class="ana">
                <div class="ust"><button onclick="menuAc(true)" aria-label="Menüyü aç">${ikon("menu")}</button><b>Fenerbahçe</b><img src="gorseller/logo.png" alt=""></div>
                <main id="sayfa"></main>
                <footer>Yönetim Bilişim Sistemleri bitirme projesi. Antrenman, maç ve ölçüm kayıtları örnek veridir, gerçek performansı göstermez. Fenerbahçe SK ile resmî bir bağı yoktur; logo ve fotoğrafların hakları sahiplerine aittir.</footer>
            </div>
        </div>`;
}

function sayfayaYaz(html) {
    document.getElementById("sayfa").innerHTML = html;
}

function menuAc(acik) {
    document.getElementById("yan").classList.toggle("acik", acik);
    document.querySelector(".perde")?.remove();
    if (acik) {
        const perde = document.createElement("div");
        perde.className = "perde";
        perde.onclick = () => menuAc(false);
        document.body.append(perde);
    }
}

function temaDegistir() {
    const yeni = document.documentElement.dataset.tema === "koyu" ? "acik" : "koyu";
    document.documentElement.dataset.tema = yeni;
    try { localStorage.setItem("tema", yeni); } catch (hata) { /* saklanamazsa yalnızca bu oturumda geçerli olur */ }
    yonlendir();
}

// ---------- Ortak parçalar ----------

function yuz(o) {
    return o.Fotograf ? `<img class="yuz" src="${guvenli(o.Fotograf)}" alt="">` : `<span class="yuz bos-yuz">${o.FormaNo}</span>`;
}

function kisi(o, altYazi) {
    return `<a class="kisi" href="#/oyuncu/${o.OyuncuId}">${yuz(o)}<div><b>${guvenli(o.Ad)} ${guvenli(o.Soyad)}</b><span>${altYazi ?? o.MevkiAdi}</span></div></a>`;
}

function pencereAc(baslik, icerik) {
    const p = document.getElementById("pencere");
    p.innerHTML = `<div class="ic"><header><h2>${baslik}</h2><button onclick="pencereKapat()" aria-label="Kapat">×</button></header>${icerik}</div>`;
    if (!p.open) p.showModal();
}

function pencereKapat() {
    document.getElementById("pencere").close();
}

let bildirimSuresi;
function bildir(mesaj) {
    document.getElementById("bildirim-alani").innerHTML = `<div class="bildirim">${guvenli(mesaj)}</div>`;
    clearTimeout(bildirimSuresi);
    bildirimSuresi = setTimeout(() => { document.getElementById("bildirim-alani").innerHTML = ""; }, 4000);
}

function hataGoster(form, mesaj) {
    form.querySelector(".hata")?.remove();
    form.insertAdjacentHTML("afterbegin", `<p class="hata" role="alert">${guvenli(mesaj)}</p>`);
    form.querySelector(".hata").scrollIntoView({ block: "nearest" });
}

function dosyaIndir(ad, icerik, tur) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icerik], { type: tur }));
    a.download = ad;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Başlangıç ----------

window.addEventListener("hashchange", () => { menuKapaliBasla(); yonlendir(); });

function menuKapaliBasla() {
    document.querySelector(".perde")?.remove();
    document.getElementById("pencere").close();
}

(async function basla() {
    try { document.documentElement.dataset.tema = localStorage.getItem("tema") || "acik"; } catch (hata) { /* varsayılan tema kullanılır */ }
    try {
        await veritabaniniAc();
    } catch (hata) {
        document.getElementById("kok").innerHTML = `<p style="padding:40px">Veritabanı açılamadı. Sayfayı yenileyin, olmazsa güncel bir Chrome, Edge veya Firefox ile deneyin.</p>`;
        console.error(hata);
        return;
    }
    oturumuGeriYukle();
    yonlendir();
})();
