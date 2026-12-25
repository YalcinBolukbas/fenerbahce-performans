// Giriş, çıkış ve yetki kontrolü

const YONETICI = 1;
const FUTBOLCU = 2;

let oturum = null;      // { KullaniciId, AdSoyad, RolId, OyuncuId }

async function parolaOzeti(kullanici, parola) {
    const bayt = new TextEncoder().encode(kullanici + ":" + parola);
    const ozet = await crypto.subtle.digest("SHA-256", bayt);
    return Array.from(new Uint8Array(ozet), b => b.toString(16).padStart(2, "0")).join("");
}

async function girisYap(kullanici, parola) {
    const ad = kullanici.trim().toLowerCase();
    const k = tekSatir("SELECT * FROM Kullanicilar WHERE KullaniciAdi = ? AND ParolaOzeti = ?", [ad, await parolaOzeti(ad, parola)]);
    if (!k) return false;
    oturum = k;
    sessionStorage.setItem("oturum", k.KullaniciId);
    return true;
}

function oturumuGeriYukle() {
    const id = sessionStorage.getItem("oturum");
    oturum = id ? tekSatir("SELECT * FROM Kullanicilar WHERE KullaniciId = ?", [Number(id)]) : null;
}

function cikisYap() {
    oturum = null;
    sessionStorage.removeItem("oturum");
    location.hash = "#/giris";
}

function yoneticiMi() {
    return oturum && oturum.RolId === YONETICI;
}
