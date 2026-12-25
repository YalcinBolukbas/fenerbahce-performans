"""
Yapay zekâ modellerini eğitir ve sitenin okuyacağı dosyaya yazar.

Her oyuncunun son 4 haftasına bakılır, iki soru yanıtlanır:
  1) Önümüzdeki 2 haftanın ortalama performans puanı kaç olur?   -> doğrusal regresyon
  2) Puan, son 4 hafta ortalamasının en az 3 puan altına düşer mi? -> lojistik regresyon

Çalıştırma:  python model_egit.py     (önce veri_uret.py çalışmış olmalı)
"""
import json
import os
import sqlite3

import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, mean_absolute_error,
                             precision_score, recall_score, roc_auc_score)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

KLASOR = os.path.dirname(os.path.abspath(__file__))
PENCERE = 4          # geriye bakılan hafta
UFUK = 2             # tahmin edilen hafta
DUSUS_ESIGI = 3      # puan
EGITIM_SON_HAFTA = 12

# sitede gösterilecek adlarıyla birlikte girdiler
GIRDILER = {
    "OrtPuan": "Son 4 hafta puan ortalaması",
    "FormFarki": "Son hafta puanı − ortalama",
    "Egim": "Puan eğimi (puan/hafta)",
    "SonYuk": "Son hafta antrenman yükü",
    "Devamlilik": "Antrenman devamlılığı (%)",
    "MacDakika": "Son 4 haftada maç dakikası",
}
SINIF_GIRDILERI = ["FormFarki", "Egim", "SonYuk", "MacDakika"]


def ozellik(p):
    """4 haftalık pencereden modelin girdilerini çıkarır. js/yapayzeka.js aynı hesabı yapar."""
    ort = p["Puan"].mean()
    toplam = p["Katildi"].sum() + p["Katilmadi"].sum()
    return {
        "OrtPuan": ort,
        "FormFarki": p["Puan"].iloc[-1] - ort,
        "Egim": np.polyfit(range(len(p)), p["Puan"], 1)[0],
        "SonYuk": p["Yuk"].iloc[-1],
        "Devamlilik": 100 * p["Katildi"].sum() / toplam if toplam else 0,
        "MacDakika": p["MacDakika"].sum(),
    }


def ornekler(vt):
    veri = pd.read_sql("SELECT * FROM vw_HaftalikPuan ORDER BY OyuncuId, HaftaBasi", vt)
    satirlar, guncel = [], []
    for oyuncu, g in veri.groupby("OyuncuId"):
        g = g.reset_index(drop=True)
        for i in range(PENCERE - 1, len(g)):
            s = ozellik(g.loc[i - PENCERE + 1:i])
            s.update(OyuncuId=int(oyuncu), Hafta=i)
            if i + UFUK < len(g):
                s["Gelecek"] = g.loc[i + 1:i + UFUK, "Puan"].mean()
                s["Dusus"] = int(s["Gelecek"] <= s["OrtPuan"] - DUSUS_ESIGI)
                satirlar.append(s)
            elif i == len(g) - 1:
                guncel.append(s)
    return pd.DataFrame(satirlar), pd.DataFrame(guncel)


def olc(ad, y, tahmin, olasilik):
    return {
        "model": ad,
        "dogruluk": round(accuracy_score(y, tahmin), 3),
        "kesinlik": round(precision_score(y, tahmin, zero_division=0), 3),
        "duyarlilik": round(recall_score(y, tahmin), 3),
        "f1": round(f1_score(y, tahmin), 3),
        "auc": round(roc_auc_score(y, olasilik), 3),
    }


def main():
    vt = sqlite3.connect(os.path.join(KLASOR, "..", "veritabani", "fenerbahce.db"))
    veri, guncel = ornekler(vt)
    tum = list(GIRDILER)

    # Zamana göre ayırma: model eski haftalarla eğitilir, sonraki haftalarda denenir
    egitim, test = veri[veri.Hafta <= EGITIM_SON_HAFTA], veri[veri.Hafta > EGITIM_SON_HAFTA]
    print(f"Örnek: {len(veri)}  eğitim: {len(egitim)}  test: {len(test)}  "
          f"testteki düşüş oranı: %{100 * test.Dusus.mean():.0f}")

    adaylar = {
        "Temel (hep 'düşmez')": DummyClassifier(strategy="most_frequent"),
        "Karar ağacı": DecisionTreeClassifier(max_depth=3, class_weight="balanced", random_state=1),
        "Rastgele orman": RandomForestClassifier(300, max_depth=4, class_weight="balanced", random_state=1),
        "Lojistik regresyon": make_pipeline(StandardScaler(), LogisticRegression(class_weight="balanced")),
    }
    sonuc = []
    for ad, m in adaylar.items():
        m.fit(egitim[SINIF_GIRDILERI], egitim.Dusus)
        o = m.predict_proba(test[SINIF_GIRDILERI])[:, 1]
        sonuc.append(olc(ad, test.Dusus, (o >= 0.5).astype(int), o))
    print(pd.DataFrame(sonuc).to_string(index=False))
    log = adaylar["Lojistik regresyon"]
    o = log.predict_proba(test[SINIF_GIRDILERI])[:, 1]
    tn, fp, fn, tp = confusion_matrix(test.Dusus, o >= 0.5).ravel()

    reg = make_pipeline(StandardScaler(), LinearRegression()).fit(egitim[tum], egitim.Gelecek)
    mae = {
        "model": round(mean_absolute_error(test.Gelecek, reg.predict(test[tum])), 2),
        "ortalama": round(mean_absolute_error(test.Gelecek, test.OrtPuan), 2),
        "sonHafta": round(mean_absolute_error(test.Gelecek, test.OrtPuan + test.FormFarki), 2),
    }
    print("Puan tahmini ortalama mutlak hata:", mae)

    # Ölçümden sonra modeller bütün örneklerle yeniden eğitilir
    log.fit(veri[SINIF_GIRDILERI], veri.Dusus)
    reg.fit(veri[tum], veri.Gelecek)

    def cikar(model, adlar):
        o, m = model[0], model[-1]
        return {
            "girdiler": adlar,
            "ortalama": [round(float(x), 6) for x in o.mean_],
            "sapma": [round(float(x), 6) for x in o.scale_],
            "katsayi": [round(float(x), 6) for x in np.ravel(m.coef_)],
            "sabit": round(float(np.ravel(m.intercept_)[0]), 6),
        }

    guncel["Risk"] = 100 * log.predict_proba(guncel[SINIF_GIRDILERI])[:, 1]
    guncel["Tahmin"] = reg.predict(guncel[tum])
    cikti = {
        "adlar": GIRDILER,
        "risk": cikar(log, SINIF_GIRDILERI),
        "puan": cikar(reg, tum),
        "olcum": {
            "ornek": len(veri), "egitim": len(egitim), "test": len(test),
            "testDusus": int(test.Dusus.sum()),
            "karsilastirma": sonuc, "mae": mae,
            "matris": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
        },
    }
    with open(os.path.join(KLASOR, "..", "js", "veri", "model.js"), "w", encoding="utf-8") as f:
        f.write("// python/model_egit.py tarafından oluşturulur, elle değiştirmeyin.\n")
        f.write("const MODEL = " + json.dumps(cikti, ensure_ascii=False, indent=2) + ";\n")
    # Sitedeki hesabın Python ile aynı çıktığını testte karşılaştırmak için
    guncel[["OyuncuId", "Risk", "Tahmin"]].round(4).to_json(
        os.path.join(KLASOR, "..", "testler", "beklenen_tahminler.json"), orient="records")
    print(guncel[["OyuncuId", "OrtPuan", "Egim", "SonYuk", "MacDakika", "Tahmin", "Risk"]].round(1).to_string(index=False))
    print("Risk katsayıları:", dict(zip(SINIF_GIRDILERI, log[-1].coef_[0].round(2))))


if __name__ == "__main__":
    main()
