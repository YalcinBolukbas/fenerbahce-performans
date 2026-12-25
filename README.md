# Futbolcu Performans ve Yönetim Bilgi Sistemi

Yönetim Bilişim Sistemleri bitirme projesi. Bir futbol takımının antrenman, maç ve fiziksel test verilerini tek yerde toplar, her oyuncu için haftalık performans puanı hesaplar ve puanı düşme riski olan oyuncuları gösterir. Örnek işletme olarak Fenerbahçe seçilmiştir.

> Öğrenci projesidir, Fenerbahçe SK ile resmî bir bağı yoktur. Kadro bilgileri gerçektir. Antrenman, maç ve ölçüm kayıtları rastgele üretilmiş örnek veridir. Logo ve fotoğrafların hakları sahiplerine aittir, yalnızca eğitim amacıyla kullanılmıştır.

## Deneme hesapları

| Rol | Kullanıcı adı | Parola |
| --- | --- | --- |
| Yönetici (teknik ekip) | `yonetici` | `Yonetici123` |
| Futbolcu | `futbolcu` | `Futbolcu123` |

## Çalıştırma

Kurulum gerekmez. `index.html` dosyasına çift tıklamak yeterlidir, internet bağlantısı da istemez.

Yapılan kayıtlar yalnızca o tarayıcıda saklanır. Baştan başlamak için **Yönetim > Örnek veriye dön** kullanılır.

## Klasörler

| Klasör | İçerik |
| --- | --- |
| `js/` | `veritabani.js` (SQL işlemleri), `hesaplar.js` (göstergeler), `yapayzeka.js` (tahmin ve öneri), `powerbi.js` (Power BI veri dosyası), `sayfalar/` (her ekran için bir dosya) |
| `css/` | Görünüm |
| `veritabani/` | `sema.sql` (tablolar ve görünümler), `ornek_veri.sql`, `fenerbahce.db` |
| `python/` | `veri_uret.py` (örnek veri), `model_egit.py` (yapay zekâ modeli) |
| `testler/` | Otomatik testler |
| `kutuphane/` | Hazır kütüphaneler: sql.js, Chart.js |
| `gorseller/` | Logo, oyuncu fotoğrafları, diyagramlar |

## Power BI raporu

Yönetim raporu Power BI Desktop ile hazırlanmıştır. **Yönetim > Power BI verisini indir** düğmesi `powerbi_veri.json` dosyasını üretir. Dosya Power BI klasöründeki eskisinin yerine konup **Yenile** denince rapor güncellenir.

## Testler ve model

```
node --test testler/test.js

cd python
pip install -r requirements.txt
python veri_uret.py
python model_egit.py
```

## Kullanılanlar

HTML, CSS, JavaScript, SQLite ([sql.js](https://sql.js.org)), [Chart.js](https://www.chartjs.org), Python (pandas, scikit-learn), Power BI Desktop, Barlow yazı tipi, Lucide ikonları.
