// python/model_egit.py tarafından oluşturulur, elle değiştirmeyin.
const MODEL = {
  "adlar": {
    "OrtPuan": "Son 4 hafta puan ortalaması",
    "FormFarki": "Son hafta puanı − ortalama",
    "Egim": "Puan eğimi (puan/hafta)",
    "SonYuk": "Son hafta antrenman yükü",
    "Devamlilik": "Antrenman devamlılığı (%)",
    "MacDakika": "Son 4 haftada maç dakikası"
  },
  "risk": {
    "girdiler": [
      "FormFarki",
      "Egim",
      "SonYuk",
      "MacDakika"
    ],
    "ortalama": [
      0.196334,
      0.134222,
      1688.472222,
      143.0
    ],
    "sapma": [
      3.356183,
      1.901588,
      415.25464,
      113.246167
    ],
    "katsayi": [
      -0.619893,
      -0.497036,
      1.283084,
      0.391739
    ],
    "sabit": -0.550143
  },
  "puan": {
    "girdiler": [
      "OrtPuan",
      "FormFarki",
      "Egim",
      "SonYuk",
      "Devamlilik",
      "MacDakika"
    ],
    "ortalama": [
      69.697075,
      0.196334,
      0.134222,
      1688.472222,
      95.839171,
      143.0
    ],
    "sapma": [
      3.923901,
      3.356183,
      1.901588,
      415.25464,
      5.397344,
      113.246167
    ],
    "katsayi": [
      3.007097,
      0.937483,
      0.597086,
      -1.459403,
      -0.280805,
      -0.553215
    ],
    "sabit": 70.399627
  },
  "olcum": {
    "ornek": 360,
    "egitim": 240,
    "test": 120,
    "testDusus": 26,
    "karsilastirma": [
      {
        "model": "Temel (hep 'düşmez')",
        "dogruluk": 0.783,
        "kesinlik": 0.0,
        "duyarlilik": 0.0,
        "f1": 0.0,
        "auc": 0.5
      },
      {
        "model": "Karar ağacı",
        "dogruluk": 0.658,
        "kesinlik": 0.368,
        "duyarlilik": 0.808,
        "f1": 0.506,
        "auc": 0.728
      },
      {
        "model": "Rastgele orman",
        "dogruluk": 0.733,
        "kesinlik": 0.429,
        "duyarlilik": 0.692,
        "f1": 0.529,
        "auc": 0.83
      },
      {
        "model": "Lojistik regresyon",
        "dogruluk": 0.683,
        "kesinlik": 0.375,
        "duyarlilik": 0.692,
        "f1": 0.486,
        "auc": 0.81
      }
    ],
    "mae": {
      "model": 3.01,
      "ortalama": 3.66,
      "sonHafta": 3.74
    },
    "matris": {
      "tn": 64,
      "fp": 30,
      "fn": 8,
      "tp": 18
    }
  }
};
