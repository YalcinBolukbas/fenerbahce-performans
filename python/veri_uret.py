"""
Örnek veri setini üretir.

Kadro bilgileri (ad, mevki, forma no, doğum tarihi, boy) gerçektir.
Antrenman, maç ve ölçüm kayıtlarının TAMAMI rastgele üretilmiştir;
oyuncuların veya kulübün gerçek performansını göstermez.

Çalıştırma:  python veri_uret.py
Çıktılar  :  ../veritabani/ornek_veri.sql
             ../veritabani/fenerbahce.db
             ../js/veri/ornek-veri.js   (sitenin okuduğu dosya)
"""
import datetime as dt
import hashlib
import json
import os
import sqlite3

import numpy as np

KLASOR = os.path.dirname(os.path.abspath(__file__))
VT = os.path.join(KLASOR, "..", "veritabani")
JS = os.path.join(KLASOR, "..", "js", "veri")

rng = np.random.default_rng(1907)      # sabit tohum: her çalıştırmada aynı veri çıkar

SEZON_BASI = dt.date(2026, 8, 3)       # pazartesi
HAFTA_SAYISI = 20                      # 3 Ağustos - 20 Aralık 2026
MACSIZ_HAFTALAR = {5, 10}              # milli ara

KALECI, DEFANS, ORTASAHA, FORVET = 1, 2, 3, 4

# forma no, ad, soyad, mevki, mevki detayı, doğum tarihi, boy
KADRO = [
    (31, "Ederson", "Moraes", KALECI, "Kaleci", "1993-08-17", 188),
    (34, "Mert", "Günok", KALECI, "Kaleci", "1989-03-01", 196),
    (13, "Tarık", "Çetin", KALECI, "Kaleci", "1997-01-08", 193),
    (3, "Archie", "Brown", DEFANS, "Sol bek", "2002-05-28", 190),
    (14, "Yiğit Efe", "Demir", DEFANS, "Stoper", "2004-08-02", 193),
    (15, "Nathan", "Aké", DEFANS, "Stoper", "1995-02-18", 180),
    (18, "Mert", "Müldür", DEFANS, "Sağ bek", "1999-04-03", 184),
    (22, "Levent", "Mercan", DEFANS, "Sol bek", "2000-12-10", 176),
    (27, "Nélson", "Semedo", DEFANS, "Sağ bek", "1993-11-16", 177),
    (37, "Milan", "Škriniar", DEFANS, "Stoper", "1995-02-11", 188),
    (77, "Ognjen", "Mimović", DEFANS, "Sağ bek", "2004-08-17", 182),
    (5, "İsmail", "Yüksek", ORTASAHA, "Ön libero", "1999-01-26", 183),
    (6, "Mattéo", "Guendouzi", ORTASAHA, "Merkez orta saha", "1999-04-14", 185),
    (8, "Mert Hakan", "Yandaş", ORTASAHA, "Ofansif orta saha", "1994-08-19", 174),
    (10, "Marco", "Asensio", ORTASAHA, "Ofansif orta saha", "1996-01-21", 182),
    (17, "İrfan Can", "Kahveci", ORTASAHA, "Sağ kanat", "1995-07-15", 176),
    (28, "Bartuğ", "Elmaz", ORTASAHA, "Ön libero", "2003-02-19", 179),
    (91, "N'Golo", "Kanté", ORTASAHA, "Ön libero", "1991-03-29", 168),
    (7, "Kerem", "Aktürkoğlu", FORVET, "Sol kanat", "1998-10-21", 173),
    (9, "Romelu", "Lukaku", FORVET, "Santrafor", "1993-05-13", 190),
    (11, "Mason", "Greenwood", FORVET, "Sağ kanat", "2001-10-01", 181),
    (19, "Vedat", "Muriqi", FORVET, "Santrafor", "1994-04-24", 194),
    (45, "Dorgeles", "Nene", FORVET, "Sağ kanat", "2002-12-23", 174),
    (70, "Oğuz", "Aydın", FORVET, "Sol kanat", "2000-10-27", 183),
]

# ölçüm adı, birim, en düşük, en yüksek, yüksek değer iyi mi, ağırlıklar (K, D, O, F)
OLCUMLER = [
    ("30 m sprint", "sn", 3.8, 4.6, 0, (10, 20, 15, 25)),
    ("Maksimum hız", "km/sa", 28, 36, 1, (5, 15, 10, 20)),
    ("Dayanıklılık (Yo-Yo IR1)", "m", 1200, 2800, 1, (10, 20, 35, 15)),
    ("Çeviklik (T-testi)", "sn", 8.5, 11.5, 0, (30, 15, 20, 15)),
    ("Dikey sıçrama", "cm", 30, 60, 1, (30, 15, 5, 15)),
    ("Kuvvet (squat)", "kg", 80, 200, 1, (15, 15, 15, 10)),
]

# haftanın günü (0 = pazartesi), tür, süre, ortalama zorluk
HAFTA_PLANI = [(0, 1, 75, 6.6), (1, 2, 80, 6.0), (3, 3, 90, 6.4), (4, 4, 60, 4.6)]
TURLER = ["Kondisyon", "Teknik", "Taktik", "Maç hazırlığı"]

RAKIPLER = ["Göztepe", "Kasımpaşa", "Samsunspor", "Konyaspor", "Gaziantep FK", "Eyüpspor",
            "Alanyaspor", "Gençlerbirliği", "Kocaelispor", "Çorum FK", "Erzurumspor FK", "Amed SF",
            "Göztepe", "Kasımpaşa", "Samsunspor", "Konyaspor", "Gaziantep FK", "Eyüpspor"]

ILK_ONBIR = [31, 27, 37, 15, 3, 6, 91, 10, 70, 11, 19]     # 4-3-3


def ozet(kullanici, parola):
    """Parola düz yazılmaz, SHA-256 özeti saklanır."""
    return hashlib.sha256(f"{kullanici}:{parola}".encode("utf-8")).hexdigest()


def kirp(x, alt, ust):
    return max(alt, min(ust, x))


def uret():
    t = {}
    t["Roller"] = [(1, "Yönetici"), (2, "Futbolcu")]
    t["Mevkiler"] = [(1, "Kaleci"), (2, "Defans"), (3, "Orta saha"), (4, "Forvet")]
    t["Oyuncular"] = [
        (i + 1, no, ad, soyad, mevki, detay, dogum, boy, f"gorseller/oyuncular/{no}.jpg", 1)
        for i, (no, ad, soyad, mevki, detay, dogum, boy) in enumerate(KADRO)
    ]
    kimlik = {k[0]: i + 1 for i, k in enumerate(KADRO)}      # forma no -> OyuncuId
    t["Kullanicilar"] = [
        (1, "yonetici", ozet("yonetici", "Yonetici123"), "Teknik Ekip", 1, None),
        (2, "futbolcu", ozet("futbolcu", "Futbolcu123"), "İsmail Yüksek", 2, kimlik[5]),
    ]
    t["AntrenmanTurleri"] = [(i + 1, ad) for i, ad in enumerate(TURLER)]
    t["OlcumTurleri"] = [(i + 1, o[0], o[1], o[2], o[3], o[4]) for i, o in enumerate(OLCUMLER)]
    t["MevkiAgirliklari"] = [
        (m, i + 1, o[5][m - 1]) for m in (1, 2, 3, 4) for i, o in enumerate(OLCUMLER)
    ]
    for ad in ("Antrenmanlar", "AntrenmanKatilimlari", "Maclar", "MacIstatistikleri",
               "FizikselOlcumler", "YonetimKararlari"):
        t[ad] = []

    n = len(KADRO)
    mevki = np.array([k[3] for k in KADRO])
    seviye = rng.normal(0, 3.5, n)              # oyuncunun sabit seviyesi
    form = rng.normal(0, 2, n)                  # haftadan haftaya değişen form
    yorgunluk = np.zeros(n)
    devam = rng.uniform(0.86, 0.985, n)         # antrenmana katılma eğilimi
    fiziksel = rng.normal(0.56, 0.09, (n, len(OLCUMLER)))
    gelisim = rng.normal(0.004, 0.006, n)       # haftalık fiziksel gelişim

    mac_no = 0
    for h in range(HAFTA_SAYISI):
        pazartesi = SEZON_BASI + dt.timedelta(weeks=h)
        yogunluk = 1 + 0.15 * np.sin(h * 1.05) + rng.normal(0, 0.05)   # yoğun ve hafif haftalar
        kisisel = rng.normal(1, 0.13, n)
        yuk = np.zeros(n)
        kacan = np.zeros(n)

        # --- antrenmanlar
        for gun, tur, sure, zorluk in HAFTA_PLANI:
            aid = len(t["Antrenmanlar"]) + 1
            t["Antrenmanlar"].append((aid, str(pazartesi + dt.timedelta(days=gun)), tur, sure, None))
            for i in range(n):
                kid = len(t["AntrenmanKatilimlari"]) + 1
                z = rng.random()
                if z > devam[i]:
                    durum = "Katılmadı" if rng.random() < 0.62 else "İzinli"
                    kacan[i] += durum == "Katılmadı"
                    t["AntrenmanKatilimlari"].append((kid, aid, i + 1, durum, None, None, None))
                    continue
                rpe = int(kirp(round(zorluk * yogunluk * kisisel[i] + rng.normal(0, 0.6)), 1, 10))
                km = round(kirp((3.2 if mevki[i] == KALECI else 5.6) * sure / 75 * yogunluk
                                + rng.normal(0, 0.45), 1, 12), 1)
                puan = kirp(6.9 + 0.11 * (seviye[i] + form[i]) + rng.normal(0, 0.35), 1, 10)
                t["AntrenmanKatilimlari"].append((kid, aid, i + 1, "Katıldı", rpe, km, round(puan * 2) / 2))
                yuk[i] += rpe * sure

        # --- fiziksel testler (iki haftada bir, çarşamba)
        if h % 2 == 0:
            for i in range(n):
                for j, (_, _, alt, ust, iyi, _) in enumerate(OLCUMLER):
                    oran = kirp(fiziksel[i, j] + gelisim[i] * h + 0.008 * form[i] + rng.normal(0, 0.035), 0.05, 0.97)
                    deger = alt + (ust - alt) * (oran if iyi else 1 - oran)
                    basamak = 2 if ust < 20 else (0 if ust > 150 else 1)
                    deger = round(deger, basamak)
                    if ust == 2800:
                        deger = round(deger / 40) * 40        # Yo-Yo testi 40 m'lik turlarla ölçülür
                    t["FizikselOlcumler"].append((len(t["FizikselOlcumler"]) + 1, i + 1, j + 1,
                                                  str(pazartesi + dt.timedelta(days=2)), deger))

        # --- maç
        dakika = np.zeros(n)
        if h not in MACSIZ_HAFTALAR:
            mid = mac_no + 1
            tarih = pazartesi + dt.timedelta(days=5 if mac_no % 3 else 6)
            evde = mac_no % 2 == 0
            ilk = [kimlik[x] - 1 for x in ILK_ONBIR]
            # formu düşen iki saha oyuncusu bazen yedeğe çekilir
            for m in (DEFANS, ORTASAHA, FORVET):
                yedek = [i for i in range(n) if mevki[i] == m and i not in ilk]
                asil = [i for i in ilk if mevki[i] == m]
                if rng.random() < 0.55:
                    ilk[ilk.index(min(asil, key=lambda i: form[i] + rng.normal(0, 2)))] = \
                        max(yedek, key=lambda i: form[i] + rng.normal(0, 2))
            for i in ilk:
                dakika[i] = 90
            for m, adet in ((DEFANS, 1), (ORTASAHA, 2), (FORVET, 2)):      # 5 değişiklik
                cikan = rng.choice([i for i in ilk if mevki[i] == m], adet, replace=False)
                giren = rng.choice([i for i in range(n) if mevki[i] == m and i not in ilk], adet, replace=False)
                for c, g in zip(cikan, giren):
                    dk = int(rng.integers(55, 86))
                    dakika[c], dakika[g] = dk, 90 - dk

            oynayan = [i for i in range(n) if dakika[i] > 0]
            takim = np.mean([seviye[i] + form[i] for i in ilk])
            atilan = int(min(5, rng.poisson(max(0.4, 1.35 + 0.10 * takim + (0.25 if evde else 0)))))
            yenen = int(min(4, rng.poisson(max(0.4, 1.25 - 0.08 * takim))))

            hucum = {KALECI: 0, DEFANS: 0.35, ORTASAHA: 1.0, FORVET: 2.6}
            w = np.array([hucum[mevki[i]] * dakika[i] / 90 * np.exp(0.08 * (seviye[i] + form[i])) for i in oynayan])
            gol = dict.fromkeys(oynayan, 0)
            asist = dict.fromkeys(oynayan, 0)
            for _ in range(atilan):
                atan = rng.choice(oynayan, p=w / w.sum())
                gol[atan] += 1
                if rng.random() < 0.78:
                    w2 = np.array([0 if i == atan else (0.05 + hucum[mevki[i]]) * dakika[i] / 90 for i in oynayan])
                    asist[rng.choice(oynayan, p=w2 / w2.sum())] += 1

            t["Maclar"].append((mid, str(tarih), RAKIPLER[mac_no], "İç saha" if evde else "Deplasman", atilan, yenen))
            for i in oynayan:
                p, dk = seviye[i] + form[i], dakika[i] / 90
                sut = gol[i] + int(rng.poisson({1: 0, 2: 0.2, 3: 0.6, 4: 1.1}[mevki[i]] * dk))
                kapma = int(rng.poisson(max(0.05, {1: 0.1, 2: 3.4, 3: 2.9, 4: 1.9}[mevki[i]] + 0.18 * p) * dk))
                pas = max(3, int(rng.normal({1: 28, 2: 50, 3: 56, 4: 30}[mevki[i]] * dk, 5 * dk + 1)))
                isabet = kirp(rng.normal({1: 0.74, 2: 0.83, 3: 0.86, 4: 0.79}[mevki[i]] + 0.007 * p, 0.03), 0.5, 0.98)
                kurtaris = int(rng.poisson(max(1.0, 3.2 + 0.15 * p))) if mevki[i] == KALECI else 0
                km = round(kirp(rng.normal({1: 5.2, 2: 10.1, 3: 11.2, 4: 10.2}[mevki[i]] * dk, 0.4 * dk + 0.05), 0.2, 13.5), 1)
                t["MacIstatistikleri"].append((len(t["MacIstatistikleri"]) + 1, mid, i + 1, int(dakika[i]), gol[i],
                                               asist[i], sut, pas, int(round(pas * isabet)), kapma, kurtaris, km))
            mac_no += 1

        # --- yük ve devamsızlık bir sonraki haftanın formunu etkiler
        yorgunluk = 0.5 * yorgunluk + 3.0 * (yuk / 1750 - 1) + 0.7 * (dakika / 90) - 0.2
        form = 0.75 * form - 3.4 * np.maximum(0, yorgunluk) - 5.0 * (kacan / 4) + 2.0 + rng.normal(0, 1.2, n)
    return t


def sql_deger(v):
    if v is None:
        return "NULL"
    if isinstance(v, str):
        return "'" + v.replace("'", "''") + "'"
    return repr(v.item() if hasattr(v, "item") else v)


def yaz(t):
    satirlar = ["-- Örnek veri seti. Antrenman, maç ve ölçüm kayıtları rastgele üretilmiştir, gerçek değildir.",
                "-- Bu dosya python/veri_uret.py ile oluşturuldu.", "BEGIN TRANSACTION;"]
    for ad, kayitlar in t.items():
        for i in range(0, len(kayitlar), 200):
            parca = ",\n".join("(" + ",".join(sql_deger(v) for v in k) + ")" for k in kayitlar[i:i + 200])
            satirlar.append(f"INSERT INTO {ad} VALUES\n{parca};")
    satirlar.append("COMMIT;")
    veri = "\n".join(satirlar) + "\n"
    with open(os.path.join(VT, "sema.sql"), encoding="utf-8") as f:
        sema = f.read()
    with open(os.path.join(VT, "ornek_veri.sql"), "w", encoding="utf-8") as f:
        f.write(veri)

    yol = os.path.join(VT, "fenerbahce.db")
    if os.path.exists(yol):
        os.remove(yol)
    vt = sqlite3.connect(yol)
    vt.executescript(sema)
    vt.executescript(veri)
    assert not vt.execute("PRAGMA foreign_key_check").fetchall()
    vt.close()

    os.makedirs(JS, exist_ok=True)
    with open(os.path.join(JS, "ornek-veri.js"), "w", encoding="utf-8") as f:
        f.write("// python/veri_uret.py tarafından oluşturulur, elle değiştirmeyin.\n")
        f.write("const SEMA_SQL = " + json.dumps(sema, ensure_ascii=False) + ";\n")
        f.write("const VERI_SQL = " + json.dumps(veri, ensure_ascii=False) + ";\n")


if __name__ == "__main__":
    tablolar = uret()
    yaz(tablolar)
    for ad, k in tablolar.items():
        print(f"{ad:22s}{len(k):6d} kayıt")
