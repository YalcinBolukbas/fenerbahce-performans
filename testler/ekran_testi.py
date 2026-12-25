"""
Ekran testi: siteyi gerçek bir tarayıcıda açar, kullanıcı gibi gezer ve veri girer.

Kurulum   :  pip install playwright   ve   playwright install chromium
Çalıştırma:  python testler/ekran_testi.py
"""

import asyncio
import sys
from pathlib import Path

from playwright.async_api import async_playwright

KOK = Path(__file__).resolve().parent.parent
ADRES = sys.argv[1] if len(sys.argv) > 1 else (KOK / "index.html").as_uri()
gecen, kalan = [], []


def kontrol(ad, sonuc, ayrinti=""):
    (gecen if sonuc else kalan).append(ad)
    print(("GEÇTİ  " if sonuc else "KALDI  ") + ad, "" if sonuc else ayrinti)


async def main():
    async with async_playwright() as p:
        tarayici = await p.chromium.launch()
        baglam = await tarayici.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True, locale="tr-TR")
        sayfa = await baglam.new_page()
        hatalar = []
        sayfa.on("console", lambda m: hatalar.append(m.text) if m.type == "error" else None)
        sayfa.on("pageerror", lambda e: hatalar.append(str(e)))
        sayfa.on("requestfailed", lambda r: hatalar.append("istek " + r.url))
        sayfa.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        dis = []
        sayfa.on("request", lambda r: dis.append(r.url) if not r.url.startswith((ADRES.rsplit("/", 1)[0], "data:", "blob:")) else None)
        git = lambda h: sayfa.evaluate(f"location.hash='{h}'")
        yazi = lambda secici: sayfa.inner_text(secici)
        await sayfa.goto(ADRES + "#/panel")
        await sayfa.wait_for_selector("#giris-formu")
        kontrol("Girişsiz panel açılmıyor", True)
        await sayfa.fill("[name=kullanici]", "yonetici")
        await sayfa.fill("[name=parola]", "yanlis")
        await sayfa.click('text="Giriş yap"')
        await sayfa.wait_for_selector(".hata")
        kontrol("Yanlış parola uyarısı", "yanlış" in await yazi(".hata"))
        await sayfa.fill("[name=parola]", "Yonetici123")
        await sayfa.click('text="Giriş yap"')
        await sayfa.wait_for_selector(".gostergeler")
        kontrol("Yönetici girişi", "Yönetim paneli" in await yazi("h1"))
        # panel filtreleri
        a = await yazi(".gosterge dd")
        await sayfa.select_option(".arac select >> nth=1", "4")
        await sayfa.wait_for_timeout(200)
        kontrol("Mevki filtresi değeri değiştiriyor", a != await yazi(".gosterge dd"))
        await sayfa.select_option(".arac select >> nth=1", "0")
        await sayfa.select_option(".arac select >> nth=0", "0")
        await sayfa.wait_for_timeout(200)
        kontrol("Tüm sezon", "3 Ağu 2026" in await yazi(".sayfa-basi"))
        await sayfa.select_option(".arac select >> nth=0", "8")
        # oyuncu ekle
        await git("#/oyuncular")
        await sayfa.wait_for_selector(".oyuncu-kart")
        kontrol("24 oyuncu kartı", await sayfa.locator(".oyuncu-kart").count() == 24)
        await sayfa.fill("#ara", "ism")
        kontrol("Arama (İsmail)", await sayfa.locator(".oyuncu-kart").count() == 1)
        await sayfa.fill("#ara", "")
        kontrol(
            "Fotoğraflar yüklü",
            await sayfa.evaluate("[...document.querySelectorAll('.oyuncu-kart img')].filter(i=>{i.loading='eager';return true}).length==24"),
        )
        await sayfa.wait_for_timeout(500)
        kontrol(
            "Bütün fotoğraflar görünüyor", await sayfa.evaluate("[...document.querySelectorAll('.oyuncu-kart img')].every(i=>i.naturalWidth>100)")
        )
        await sayfa.click("text=Yeni oyuncu")
        await sayfa.fill("[name=Ad]", "Deneme")
        await sayfa.fill("[name=Soyad]", "Oyuncu <b>")
        await sayfa.fill("[name=FormaNo]", "10")
        await sayfa.fill("[name=DogumTarihi]", "2005-05-05")
        await sayfa.click("#oyuncu-formu >> text=Kaydet")
        await sayfa.wait_for_selector("dialog .hata")
        kontrol("Aynı forma no uyarısı", "Asensio" in await yazi("dialog .hata"))
        await sayfa.fill("[name=FormaNo]", "99")
        await sayfa.set_input_files("[name=Foto]", KOK / "gorseller" / "oyuncular" / "10.jpg")
        await sayfa.click("#oyuncu-formu >> text=Kaydet")
        await sayfa.wait_for_selector(".kunye")
        kontrol("Oyuncu eklendi ve kartı açıldı", "Deneme Oyuncu <b>" in await yazi("h1"))
        yeni = (await sayfa.evaluate("location.hash")).split("/")[-1]
        await sayfa.reload()
        await sayfa.wait_for_selector(".kunye")
        kontrol("Sayfa yenilenince kayıt duruyor", "Deneme" in await yazi("h1"))
        # antrenman
        await git("#/antrenman/yeni")
        await sayfa.wait_for_selector("#antrenman-formu")
        await sayfa.click("#antrenman-formu >> text=Kaydet")
        await sayfa.wait_for_selector(".hata")
        kontrol("Boş zorluk uyarısı", "zorluk" in await yazi(".hata"))
        n = await sayfa.locator("tr[data-id]").count()
        kontrol("Yeni oyuncu yoklama listesinde", n == 25)
        await sayfa.evaluate(
            """document.querySelectorAll('tr[data-id]').forEach((t,i)=>{if(i==0){const s=t.querySelector('select');s.value='İzinli';s.onchange()}else{t.querySelector('[data-alan=Zorluk]').value=6;t.querySelector('[data-alan=KosuKm]').value='5.4';t.querySelector('[data-alan=AntrenorPuani]').value=7.5}})"""
        )
        await sayfa.fill("[name=Tarih]", "2026-12-21")
        await sayfa.click("#antrenman-formu >> text=Kaydet")
        await sayfa.wait_for_function("location.hash.startsWith('#/antrenmanlar')")
        await sayfa.wait_for_timeout(200)
        satir = await yazi("tbody tr")
        kontrol("Antrenman kaydı listede", "21 Ara 2026" in satir and "24" in satir, satir)
        # maç
        await git("#/mac/yeni")
        await sayfa.wait_for_selector("#mac-formu")
        await sayfa.fill("[name=Rakip]", "Deneme Spor")
        await sayfa.fill("[name=AttigiGol]", "1")
        await sayfa.evaluate(
            """[...document.querySelectorAll('tr[data-id]')].slice(1,12).forEach((t,i)=>{const k=t.querySelector('[type=checkbox]');k.checked=true;k.onchange();const s=(a,v)=>t.querySelector(`[data-alan=${a}]`).value=v;s('Pas',30);s('BasariliPas',25);s('KosuKm',9.5);if(i==8){s('Gol',2);s('IsabetliSut',2)}})"""
        )
        await sayfa.click("#mac-formu >> text=Kaydet")
        await sayfa.wait_for_selector(".hata")
        kontrol("Fazla gol uyarısı", "2 gol yazıldı" in await yazi(".hata"), await yazi(".hata"))
        await sayfa.fill("[name=AttigiGol]", "2")
        await sayfa.fill("[name=Tarih]", "2026-12-27")
        await sayfa.click("#mac-formu >> text=Kaydet")
        await sayfa.wait_for_selector(".sayfa-basi >> text=Düzenle")
        kontrol("Maç kaydedildi", "Deneme Spor" in await yazi("h1"))
        await sayfa.click("text=Düzenle")
        await sayfa.wait_for_selector("#mac-formu")
        kontrol("Maç düzenleme dolu geliyor", await sayfa.input_value("[name=Rakip]") == "Deneme Spor")
        # test
        await git("#/olcumler")
        await sayfa.wait_for_selector("text=Test sonucu gir")
        await sayfa.click("text=Test sonucu gir")
        await sayfa.click("#olcum-formu >> text=Kaydet")
        await sayfa.wait_for_selector("dialog .hata")
        kontrol("Boş test uyarısı", True)
        await sayfa.fill('[data-tur="1"]', "42")
        await sayfa.click("#olcum-formu >> text=Kaydet")
        await sayfa.wait_for_timeout(100)
        kontrol("Birim hatası uyarısı", "birimi" in await yazi("dialog .hata"))
        await sayfa.fill('[data-tur="1"]', "3.82")
        await sayfa.click("#olcum-formu >> text=Kaydet")
        await sayfa.wait_for_timeout(300)
        kontrol("Test kaydedildi, sıralama değişti", "3,82" in await yazi("tbody"))
        # yapay zekâ
        await git("#/yapayzeka")
        await sayfa.wait_for_selector("tbody")
        await sayfa.click('text="Karar ver" >> nth=0')
        await sayfa.wait_for_selector("#g-etki")
        await sayfa.select_option("[name=Karar]", index=1)
        await sayfa.fill("[name=Aciklama]", "Hafif program")
        await sayfa.click("text=Kararı kaydet")
        await git("#/panel")
        await sayfa.wait_for_selector("text=Hafif program")
        kontrol("Karar panelde görünüyor", True)
        # rapor
        await git("#/raporlar")
        await sayfa.wait_for_selector("text=Takım performans raporu")
        async with sayfa.expect_download() as d:
            await sayfa.click("text=Excel için indir")
        f = await (await d.value).path()
        t = open(f, encoding="utf-8-sig").read()
        kontrol("CSV indi, Türkçe karakter doğru", "Škriniar" in t and t.count("\n") >= 24, t[:200])
        # yönetim
        await git("#/yonetim")
        await sayfa.wait_for_selector("#sql")
        await sayfa.fill("#sql", "DELETE FROM Oyuncular")
        await sayfa.click('text="Çalıştır"')
        kontrol("SQL ekranında silme engelli", "yalnızca" in await yazi("#sql-sonuc"))
        await sayfa.fill("#sql", "WITH x AS (SELECT 1) DELETE FROM Roller")
        await sayfa.click('text="Çalıştır"')
        kontrol("WITH ile silme de engelli", "çalışmadı" in await yazi("#sql-sonuc"), await yazi("#sql-sonuc"))
        await sayfa.fill("#sql", "SELECT * FROM Roller")
        await sayfa.click('text="Çalıştır"')
        kontrol("SELECT çalışıyor", "Futbolcu" in await yazi("#sql-sonuc"))
        await sayfa.click("text=Yeni hesap")
        await sayfa.fill("[name=Kullanici]", "asensio")
        await sayfa.fill("[name=Parola]", "kisa")
        await sayfa.click("text=Hesabı oluştur")
        await sayfa.wait_for_selector("dialog .hata")
        kontrol("Zayıf parola uyarısı", "8 karakter" in await yazi("dialog .hata"))
        await sayfa.select_option("[name=Oyuncu]", label="10 Marco Asensio")
        await sayfa.fill("[name=Parola]", "Asensio2026")
        await sayfa.click("text=Hesabı oluştur")
        await sayfa.wait_for_timeout(300)
        kontrol("Hesap oluştu", "asensio" in await yazi("#sayfa"))
        async with sayfa.expect_download() as d:
            await sayfa.click("text=Veritabanını indir")
        f = await (await d.value).path()
        kontrol(".db dosyası geçerli", open(f, "rb").read(15) == b"SQLite format 3")
        # yeni futbolcu ile giriş
        await sayfa.click('text="Çıkış"')
        await sayfa.wait_for_selector("#giris-formu")
        await sayfa.fill("[name=kullanici]", "Asensio")
        await sayfa.fill("[name=parola]", "Asensio2026")
        await sayfa.click('text="Giriş yap"')
        await sayfa.wait_for_selector(".kunye")
        kontrol("Futbolcu kendi profilinde", "Marco Asensio" in await yazi("h1") and await sayfa.locator("text=Düzenle").count() == 0)
        for y in ["panel", "oyuncu/1", "yonetim", "antrenman/5", "mac/3", "raporlar"]:
            await git("#/" + y)
            await sayfa.wait_for_timeout(150)
            h = await sayfa.evaluate("location.hash")
            if h != "#/profil":
                kontrol("Futbolcu " + y + " açamıyor", False, h)
                break
        else:
            kontrol("Futbolcu yönetici ekranlarını açamıyor", True)
        await git("#/antrenmanlarim")
        await sayfa.wait_for_selector("text=Antrenmanlarım")
        kontrol("Antrenmanlarım", await sayfa.locator("tbody tr").count() == 81, await sayfa.locator("tbody tr").count())
        await sayfa.click('text="Çıkış"')
        await sayfa.click("text=Yönetici olarak dene")
        await sayfa.wait_for_selector(".gostergeler")
        await git("#/oyuncu/" + yeni)
        await sayfa.wait_for_selector(".kunye")
        await sayfa.click("text=Düzenle")
        await sayfa.click("text=Kadrodan çıkar")
        await sayfa.wait_for_selector(".oyuncu-kart")
        kontrol("Kadrodan çıkarma", await sayfa.locator(".oyuncu-kart").count() == 24)
        await git("#/yonetim")
        await sayfa.wait_for_selector("text=Örnek veriye dön")
        await sayfa.click('button:has-text("Örnek veriye dön")')
        await sayfa.wait_for_timeout(1200)
        await git("#/antrenmanlar")
        await sayfa.wait_for_timeout(300)
        kontrol("Örnek veriye dönüş", "18 Ara 2026" in await yazi("tbody tr"))
        kontrol("Tarayıcı konsolunda hata yok", not hatalar, hatalar[:4])
        kontrol("Dış siteye istek yok", not dis, dis[:3])
        await baglam.close()
        # telefon
        baglam = await tarayici.new_context(
            viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="tr-TR"
        )
        sayfa = await baglam.new_page()
        await sayfa.goto(ADRES)
        await sayfa.wait_for_selector("#giris-formu")
        await sayfa.wait_for_timeout(300)
        await sayfa.click("text=Yönetici olarak dene")
        await sayfa.wait_for_selector(".gostergeler")
        for y in [
            "panel",
            "oyuncular",
            "oyuncu/8",
            "antrenmanlar",
            "antrenman/80",
            "maclar",
            "mac/18",
            "olcumler",
            "karsilastir",
            "yapayzeka",
            "raporlar",
            "yonetim",
            "proje",
        ]:
            await sayfa.evaluate(f"location.hash='#/{y}'")
            await sayfa.wait_for_timeout(350)
            w = await sayfa.evaluate("document.documentElement.scrollWidth")
            kontrol("Telefon taşma yok: " + y, w <= 390, w)
        await sayfa.click('[aria-label="Menüyü aç"]')
        await sayfa.wait_for_timeout(300)
        await sayfa.click("nav >> text=Maçlar")
        await sayfa.wait_for_timeout(300)
        kontrol("Telefon menüsü", "Maçlar" in await sayfa.inner_text("h1"))
        await tarayici.close()
        print(f"{len(gecen)} geçti, {len(kalan)} kaldı")


if __name__ == "__main__":
    asyncio.run(main())
    sys.exit(1 if kalan else 0)
