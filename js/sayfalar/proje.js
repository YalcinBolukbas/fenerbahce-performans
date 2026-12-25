// Projenin tanıtımı ve diyagramlar. Giriş yapmadan da açılır.

const DIYAGRAMLAR = [
    ["as-is", "Mevcut süreç (AS-IS)", "Veri farklı dosyalarda tutulur, haftalık değerlendirme elle hazırlanır."],
    ["to-be", "Önerilen süreç (TO-BE)", "Veri tek veritabanına girilir, puan ve risk otomatik hesaplanır, kararı teknik ekip verir."],
    ["use-case", "Kullanım durumları (Use Case)", "Yönetici bütün modülleri kullanır, futbolcu yalnızca kendi verisini görür."],
    ["er", "Veritabanı (ER diyagramı)", "13 tablo ve aralarındaki ilişkiler."],
    ["mimari", "Sistem mimarisi", "Arayüz, iş mantığı ve veritabanı tarayıcıda çalışır; model Python ile eğitilir, rapor Power BI ile hazırlanır."],
];

function projeSayfasi() {
    const adimlar = [
        ["İş problemi", "Performans verisi dağınık olduğu için düşüşler geç fark ediliyor."], ["Gereksinim analizi", "İki rol, 18 fonksiyonel ve 8 fonksiyonel olmayan gereksinim."],
        ["Süreç modelleme", "AS-IS ve TO-BE süreçleri çizildi."], ["Veritabanı", "13 tablo ve 5 görünüm (SQLite)."], ["Bilgi sistemi", "Veri girişi, kadro, maç, test ve hesap yönetimi."],
        ["Dashboard", "Sitedeki panelde ve Power BI raporunda 8 gösterge."], ["Yapay zekâ", "Puan tahmini ve düşüş riski (Python, scikit-learn)."], ["Yönetimsel karar", "Karar, gerekçesiyle birlikte sisteme kaydedilir."],
    ];
    sayfayaYaz(`
        <div class="sayfa-basi"><div><h1>Yapay Zekâ Destekli Profesyonel Futbolcu Performans ve Yönetim Bilgi Sistemi</h1><p>Yönetim Bilişim Sistemleri bitirme projesi, Fenerbahçe örneği</p></div></div>
        <section class="panel" style="margin-bottom:16px"><p style="max-width:85ch;margin:0">Bir futbol kulübünde antrenman, maç ve fiziksel test sonuçları çoğu zaman ayrı dosyalarda durur. Bu proje, bu verileri tek bir web sisteminde toplar, her oyuncu için 0–100 arası haftalık bir puan hesaplar ve puanı düşme riski olan oyuncuları önceden gösterir. Kadro bilgileri gerçektir; antrenman, maç ve ölçüm kayıtları örnek olarak üretilmiştir.</p></section>
        <section class="panel" style="margin-bottom:16px"><header><h2>Problemden karara</h2></header><ol class="zincir">${adimlar.map(a => `<li><b>${a[0]}</b><p>${a[1]}</p></li>`).join("")}</ol></section>
        <section class="panel" style="margin-bottom:16px"><header><h2>Puan nasıl hesaplanıyor?</h2></header>
            <div class="tablo-kap"><table><thead><tr><th>Bölüm</th><th class="sayi">Ağırlık</th><th>Hesap</th></tr></thead><tbody>
            <tr><td>Maç</td><td class="sayi">%40</td><td>55 puandan başlar; gol, asist, isabetli şut, top kapma ve pas isabetine göre değişir. Kaleci 62 puandan başlar, kurtarış ve yenen gole bakılır.</td></tr>
            <tr><td>Antrenman</td><td class="sayi">%30</td><td>Antrenör puanının %70'i ve devamlılığın %30'u.</td></tr>
            <tr><td>Fiziksel test</td><td class="sayi">%30</td><td>6 testin mevkiye göre ağırlıklı ortalaması.</td></tr></tbody></table></div></section>
        ${DIYAGRAMLAR.map(d => `<section class="panel" style="margin-bottom:16px"><header><h2>${d[1]}</h2><p>${d[2]}</p></header><div class="diyagram"><img src="gorseller/diyagramlar/${d[0]}.svg" alt="${d[1]} diyagramı" loading="lazy"></div></section>`).join("")}`);
}
