// Veritabanı işlemleri.
// SQLite, sql.js kütüphanesiyle tarayıcının içinde çalışır. İlk açılışta örnek veri yüklenir,
// yapılan her kayıt tarayıcının yerel deposuna yazılır ve sayfa yenilenince kaybolmaz.

const DEPO_ADI = "fb-performans-vt";
const VERI_SURUMU = "2026-12-25";       // örnek veri değişince artırılır, eski kayıt silinir

let vt = null;

async function veritabaniniAc() {
    const SQL = await initSqlJs();
    const kayitli = depodanOku();
    if (kayitli) {
        vt = new SQL.Database(kayitli);
    } else {
        vt = new SQL.Database();
        vt.exec(SEMA_SQL);
        vt.exec(VERI_SQL);
    }
    vt.run("PRAGMA foreign_keys = ON");
}

// SELECT sorgusu çalıştırır, satırları nesne dizisi olarak döndürür
function sorgu(sql, degerler = []) {
    const ifade = vt.prepare(sql);
    try {
        ifade.bind(degerler);
        const satirlar = [];
        while (ifade.step()) satirlar.push(ifade.getAsObject());
        return satirlar;
    } finally {
        ifade.free();
    }
}

function tekSatir(sql, degerler = []) {
    return sorgu(sql, degerler)[0] || null;
}

// Birden fazla kayıt işlemini tek seferde yapar. Biri hata verirse hiçbiri kaydedilmez.
function kaydet(islemler) {
    vt.run("BEGIN");
    try {
        islemler();
        vt.run("COMMIT");
    } catch (hata) {
        vt.run("ROLLBACK");
        throw hata;
    }
    depoyaYaz();
}

function sonEklenenId() {
    return tekSatir("SELECT last_insert_rowid() AS id").id;
}

function depoyaYaz() {
    const bayt = vt.export();
    vt.run("PRAGMA foreign_keys = ON");           // export() bağlantıyı yeniler
    let metin = "";
    for (let i = 0; i < bayt.length; i += 8192) {
        metin += String.fromCharCode.apply(null, bayt.subarray(i, i + 8192));
    }
    try {
        localStorage.setItem(DEPO_ADI, JSON.stringify({ surum: VERI_SURUMU, veri: btoa(metin) }));
    } catch (hata) {
        bildir("Kayıt bu oturumda geçerli, ancak tarayıcı kalıcı saklamaya izin vermiyor.");
    }
}

function depodanOku() {
    try {
        const kayit = JSON.parse(localStorage.getItem(DEPO_ADI));
        if (!kayit || kayit.surum !== VERI_SURUMU) return null;
        return Uint8Array.from(atob(kayit.veri), k => k.charCodeAt(0));
    } catch (hata) {
        return null;
    }
}

function depoyuSil() {
    try { localStorage.removeItem(DEPO_ADI); } catch (hata) { /* depo kapalıysa silinecek bir şey yok */ }
}
