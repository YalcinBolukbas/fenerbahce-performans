-- Futbolcu Performans ve Yönetim Bilgi Sistemi
-- Veritabanı şeması (SQLite)

PRAGMA foreign_keys = ON;

CREATE TABLE Roller (
    RolId     INTEGER PRIMARY KEY,
    RolAdi    TEXT NOT NULL UNIQUE
);

CREATE TABLE Mevkiler (
    MevkiId   INTEGER PRIMARY KEY,
    MevkiAdi  TEXT NOT NULL UNIQUE
);

CREATE TABLE Oyuncular (
    OyuncuId     INTEGER PRIMARY KEY,
    FormaNo      INTEGER NOT NULL CHECK (FormaNo BETWEEN 1 AND 99),
    Ad           TEXT NOT NULL,
    Soyad        TEXT NOT NULL,
    MevkiId      INTEGER NOT NULL REFERENCES Mevkiler(MevkiId),
    MevkiDetay   TEXT,
    DogumTarihi  TEXT NOT NULL,
    BoyCm        INTEGER CHECK (BoyCm IS NULL OR BoyCm BETWEEN 140 AND 220),
    Fotograf     TEXT,
    Aktif        INTEGER NOT NULL DEFAULT 1 CHECK (Aktif IN (0, 1))
);
-- Aynı forma numarası iki aktif oyuncuda olamaz
CREATE UNIQUE INDEX UX_Oyuncular_FormaNo ON Oyuncular(FormaNo) WHERE Aktif = 1;

CREATE TABLE Kullanicilar (
    KullaniciId    INTEGER PRIMARY KEY,
    KullaniciAdi   TEXT NOT NULL UNIQUE,
    ParolaOzeti    TEXT NOT NULL,
    AdSoyad        TEXT NOT NULL,
    RolId          INTEGER NOT NULL REFERENCES Roller(RolId),
    OyuncuId       INTEGER UNIQUE REFERENCES Oyuncular(OyuncuId)
);

CREATE TABLE AntrenmanTurleri (
    TurId    INTEGER PRIMARY KEY,
    TurAdi   TEXT NOT NULL UNIQUE
);

CREATE TABLE Antrenmanlar (
    AntrenmanId  INTEGER PRIMARY KEY,
    Tarih        TEXT NOT NULL,
    TurId        INTEGER NOT NULL REFERENCES AntrenmanTurleri(TurId),
    SureDk       INTEGER NOT NULL CHECK (SureDk BETWEEN 15 AND 180),
    Aciklama     TEXT
);

CREATE TABLE AntrenmanKatilimlari (
    KatilimId       INTEGER PRIMARY KEY,
    AntrenmanId     INTEGER NOT NULL REFERENCES Antrenmanlar(AntrenmanId) ON DELETE CASCADE,
    OyuncuId        INTEGER NOT NULL REFERENCES Oyuncular(OyuncuId),
    Durum           TEXT NOT NULL CHECK (Durum IN ('Katıldı', 'Katılmadı', 'İzinli')),
    Zorluk          INTEGER CHECK (Zorluk IS NULL OR Zorluk BETWEEN 1 AND 10),
    KosuKm          REAL    CHECK (KosuKm IS NULL OR KosuKm BETWEEN 0 AND 20),
    AntrenorPuani   REAL    CHECK (AntrenorPuani IS NULL OR AntrenorPuani BETWEEN 1 AND 10),
    UNIQUE (AntrenmanId, OyuncuId)
);

CREATE TABLE Maclar (
    MacId       INTEGER PRIMARY KEY,
    Tarih       TEXT NOT NULL,
    Rakip       TEXT NOT NULL,
    Saha        TEXT NOT NULL CHECK (Saha IN ('İç saha', 'Deplasman')),
    AttigiGol   INTEGER NOT NULL CHECK (AttigiGol >= 0),
    YedigiGol   INTEGER NOT NULL CHECK (YedigiGol >= 0)
);

CREATE TABLE MacIstatistikleri (
    IstatistikId  INTEGER PRIMARY KEY,
    MacId         INTEGER NOT NULL REFERENCES Maclar(MacId) ON DELETE CASCADE,
    OyuncuId      INTEGER NOT NULL REFERENCES Oyuncular(OyuncuId),
    Dakika        INTEGER NOT NULL CHECK (Dakika BETWEEN 1 AND 120),
    Gol           INTEGER NOT NULL DEFAULT 0 CHECK (Gol >= 0),
    Asist         INTEGER NOT NULL DEFAULT 0 CHECK (Asist >= 0),
    IsabetliSut   INTEGER NOT NULL DEFAULT 0 CHECK (IsabetliSut >= Gol),
    Pas           INTEGER NOT NULL DEFAULT 0 CHECK (Pas >= 0),
    BasariliPas   INTEGER NOT NULL DEFAULT 0 CHECK (BasariliPas <= Pas),
    TopKapma      INTEGER NOT NULL DEFAULT 0 CHECK (TopKapma >= 0),
    Kurtaris      INTEGER NOT NULL DEFAULT 0 CHECK (Kurtaris >= 0),
    KosuKm        REAL    NOT NULL DEFAULT 0 CHECK (KosuKm BETWEEN 0 AND 20),
    UNIQUE (MacId, OyuncuId)
);

CREATE TABLE OlcumTurleri (
    OlcumTuruId  INTEGER PRIMARY KEY,
    OlcumAdi     TEXT NOT NULL UNIQUE,
    Birim        TEXT NOT NULL,
    EnDusuk      REAL NOT NULL,
    EnYuksek     REAL NOT NULL,
    YuksekIyi    INTEGER NOT NULL CHECK (YuksekIyi IN (0, 1)),
    CHECK (EnYuksek > EnDusuk)
);

CREATE TABLE MevkiAgirliklari (
    MevkiId      INTEGER NOT NULL REFERENCES Mevkiler(MevkiId),
    OlcumTuruId  INTEGER NOT NULL REFERENCES OlcumTurleri(OlcumTuruId),
    Agirlik      INTEGER NOT NULL CHECK (Agirlik BETWEEN 0 AND 100),
    PRIMARY KEY (MevkiId, OlcumTuruId)
);

CREATE TABLE FizikselOlcumler (
    OlcumId      INTEGER PRIMARY KEY,
    OyuncuId     INTEGER NOT NULL REFERENCES Oyuncular(OyuncuId),
    OlcumTuruId  INTEGER NOT NULL REFERENCES OlcumTurleri(OlcumTuruId),
    Tarih        TEXT NOT NULL,
    Deger        REAL NOT NULL,
    UNIQUE (OyuncuId, OlcumTuruId, Tarih)
);

CREATE TABLE YonetimKararlari (
    KararId       INTEGER PRIMARY KEY,
    OyuncuId      INTEGER NOT NULL REFERENCES Oyuncular(OyuncuId),
    KullaniciId   INTEGER NOT NULL REFERENCES Kullanicilar(KullaniciId),
    Tarih         TEXT NOT NULL,
    RiskYuzde     INTEGER NOT NULL CHECK (RiskYuzde BETWEEN 0 AND 100),
    TahminPuan    REAL NOT NULL,
    Karar         TEXT NOT NULL,
    Aciklama      TEXT
);

CREATE INDEX IX_Katilim_Oyuncu ON AntrenmanKatilimlari(OyuncuId);
CREATE INDEX IX_MacIst_Oyuncu  ON MacIstatistikleri(OyuncuId);
CREATE INDEX IX_Olcum_Oyuncu   ON FizikselOlcumler(OyuncuId, Tarih);


-- ---------------------------------------------------------------
-- GÖRÜNÜMLER: puan hesapları burada yapılır.
-- Site de Python kodu da aynı görünümleri okur, böylece iki yerde
-- farklı sonuç çıkmaz. HaftaBasi her zaman pazartesidir.
-- ---------------------------------------------------------------

-- Antrenman puanı = antrenör puanının %70'i + devamlılığın %30'u
CREATE VIEW vw_AntrenmanHafta AS
SELECT
    k.OyuncuId,
    date(a.Tarih, 'weekday 0', '-6 days') AS HaftaBasi,
    SUM(k.Durum = 'Katıldı')   AS Katildi,
    SUM(k.Durum = 'Katılmadı') AS Katilmadi,
    SUM(CASE WHEN k.Durum = 'Katıldı' THEN k.Zorluk * a.SureDk ELSE 0 END) AS Yuk,
    AVG(CASE WHEN k.Durum = 'Katıldı' THEN k.Zorluk END) AS OrtZorluk,
    0.7 * 10 * AVG(CASE WHEN k.Durum = 'Katıldı' THEN k.AntrenorPuani END)
      + 0.3 * 100.0 * SUM(k.Durum = 'Katıldı')
        / NULLIF(SUM(k.Durum IN ('Katıldı', 'Katılmadı')), 0) AS AntrenmanPuani
FROM AntrenmanKatilimlari k
JOIN Antrenmanlar a ON a.AntrenmanId = k.AntrenmanId
GROUP BY k.OyuncuId, HaftaBasi;

-- Maç puanı 55'ten (kalecide 62'den) başlar, istatistiklere göre artar veya azalır (0-100)
CREATE VIEW vw_MacPuani AS
SELECT
    i.*, m.Tarih, m.Rakip, m.Saha, m.AttigiGol, m.YedigiGol,
    date(m.Tarih, 'weekday 0', '-6 days') AS HaftaBasi,
    MAX(0, MIN(100,
        CASE WHEN o.MevkiId = 1
             THEN 62 + 5.0 * i.Kurtaris - 7.0 * m.YedigiGol
                  + 0.2 * (100.0 * i.BasariliPas / NULLIF(i.Pas, 0) - 70)
             ELSE 55 + 9.0 * i.Gol + 6.0 * i.Asist + 2.0 * (i.IsabetliSut - i.Gol)
                  + 3.0 * i.TopKapma
                  + 0.8 * (100.0 * i.BasariliPas / NULLIF(i.Pas, 0) - 75)
        END)) AS MacPuani
FROM MacIstatistikleri i
JOIN Maclar m     ON m.MacId = i.MacId
JOIN Oyuncular o  ON o.OyuncuId = i.OyuncuId;

-- Her ölçüm 0-100 arası puana çevrilir (sprint gibi ölçümlerde düşük değer iyidir)
CREATE VIEW vw_OlcumPuani AS
SELECT
    f.OlcumId, f.OyuncuId, f.OlcumTuruId, f.Tarih, f.Deger,
    t.OlcumAdi, t.Birim, w.Agirlik,
    100.0 * MAX(0, MIN(1,
        CASE WHEN t.YuksekIyi = 1
             THEN (f.Deger - t.EnDusuk) / (t.EnYuksek - t.EnDusuk)
             ELSE (t.EnYuksek - f.Deger) / (t.EnYuksek - t.EnDusuk) END)) AS Puan
FROM FizikselOlcumler f
JOIN OlcumTurleri t      ON t.OlcumTuruId = f.OlcumTuruId
JOIN Oyuncular o         ON o.OyuncuId = f.OyuncuId
JOIN MevkiAgirliklari w  ON w.MevkiId = o.MevkiId AND w.OlcumTuruId = f.OlcumTuruId;

-- Bir test gününün mevki ağırlıklı fiziksel puanı
CREATE VIEW vw_FizikselPuan AS
SELECT OyuncuId, Tarih,
       SUM(Puan * Agirlik) / SUM(Agirlik) AS FizikselPuan
FROM vw_OlcumPuani
GROUP BY OyuncuId, Tarih;

-- Haftalık performans puanı = maç %40 + antrenman %30 + fiziksel %30
-- O hafta maçı veya testi olmayan oyuncuda kalan ağırlıklar kullanılır.
-- Fiziksel puan için oyuncunun o haftaya kadarki son testi alınır.
CREATE VIEW vw_HaftalikPuan AS
WITH mac AS MATERIALIZED (
    SELECT OyuncuId, HaftaBasi, AVG(MacPuani) AS MacPuani, SUM(Dakika) AS MacDakika
    FROM vw_MacPuani GROUP BY OyuncuId, HaftaBasi
),
fiz AS MATERIALIZED (
    SELECT OyuncuId, Tarih, FizikselPuan FROM vw_FizikselPuan
),
birlesik AS (
    SELECT a.OyuncuId, a.HaftaBasi, a.Yuk, a.OrtZorluk, a.Katildi, a.Katilmadi, a.AntrenmanPuani,
           m.MacPuani, COALESCE(m.MacDakika, 0) AS MacDakika,
           (SELECT f.FizikselPuan FROM fiz f
             WHERE f.OyuncuId = a.OyuncuId AND f.Tarih <= date(a.HaftaBasi, '+6 days')
             ORDER BY f.Tarih DESC LIMIT 1) AS FizikselPuan
    FROM vw_AntrenmanHafta a
    LEFT JOIN mac m ON m.OyuncuId = a.OyuncuId AND m.HaftaBasi = a.HaftaBasi
)
SELECT *,
    (COALESCE(MacPuani, 0) * 0.4 + COALESCE(AntrenmanPuani, 0) * 0.3 + COALESCE(FizikselPuan, 0) * 0.3)
      / ((MacPuani IS NOT NULL) * 0.4 + (AntrenmanPuani IS NOT NULL) * 0.3 + (FizikselPuan IS NOT NULL) * 0.3)
      AS Puan
FROM birlesik
WHERE MacPuani IS NOT NULL OR AntrenmanPuani IS NOT NULL OR FizikselPuan IS NOT NULL;
