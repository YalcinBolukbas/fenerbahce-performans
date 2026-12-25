// Chart.js ayarları. Bütün grafikler buradan çizilir ki görünümleri aynı olsun.

let acikGrafikler = [];

function renk(ad) {
    return getComputedStyle(document.documentElement).getPropertyValue("--" + ad).trim();
}

// Açıklama kutuları ile grafik arasında boşluk bırakır
const aciklamaBoslugu = {
    id: "aciklamaBoslugu",
    beforeInit(g) {
        const eski = g.legend?.fit;
        if (eski) g.legend.fit = function () { eski.call(this); this.height += 10; };
    },
};

function saydam(hex, oran) {
    return hex + Math.round(oran * 255).toString(16).padStart(2, "0");
}

function grafikleriTemizle() {
    acikGrafikler.forEach(g => g.destroy());
    acikGrafikler = [];
}

function grafikCiz(id, ayar) {
    const tuval = document.getElementById(id);
    if (!tuval) return null;
    Chart.defaults.font.family = 'Barlow, "Segoe UI", sans-serif';
    Chart.defaults.font.size = 13;
    Chart.defaults.color = renk("soluk");
    Chart.defaults.animation = false;
    Object.assign(Chart.defaults.plugins.tooltip, {
        backgroundColor: renk("lacivert-koyu"), padding: 10, cornerRadius: 6, boxPadding: 5,
        titleFont: { weight: "600" }, borderColor: renk("cizgi"), borderWidth: 1,
    });
    const g = new Chart(tuval, { ...ayar, plugins: [aciklamaBoslugu] });
    acikGrafikler.push(g);
    return g;
}

function eksen(secenek = {}) {
    return {
        grid: { color: renk("cizgi"), drawTicks: false }, border: { display: false },
        ticks: { padding: 8, maxTicksLimit: 6, callback(v) { return typeof v === "number" ? v.toLocaleString("tr-TR") : v; } },
        ...secenek,
    };
}

function kategoriEkseni() {
    return { grid: { display: false }, border: { color: renk("cizgi") }, ticks: { maxRotation: 0, autoSkipPadding: 14 } };
}

function aciklama(goster) {
    return { display: goster, position: "top", align: "start", labels: { boxWidth: 12, boxHeight: 12, borderRadius: 3, useBorderRadius: true, padding: 14, color: renk("metin") } };
}

function ipucu(basamak, birim) {
    return { callbacks: { label: c => ` ${c.dataset.label}: ${sayi(c.parsed.r ?? (c.chart.options.indexAxis === "y" ? c.parsed.x : c.parsed.y), basamak)}${birim || ""}` } };
}

// seriler: [{ ad, veri, renk }]
function cizgiGrafik(id, etiketler, seriler, { basamak = 1, birim = "", alt, ust } = {}) {
    return grafikCiz(id, {
        type: "line",
        data: {
            labels: etiketler,
            datasets: seriler.map((s, i) => ({
                label: s.ad, data: s.veri, borderColor: renk(s.renk || "seri" + (i + 1)), backgroundColor: renk(s.renk || "seri" + (i + 1)),
                borderWidth: 2, tension: 0, spanGaps: true, pointRadius: seriler.length > 1 ? 0 : 3, pointHoverRadius: 5, pointHitRadius: 14,
            })),
        },
        options: {
            responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
            scales: { x: kategoriEkseni(), y: eksen({ suggestedMin: alt, suggestedMax: ust }) },
            plugins: { legend: aciklama(seriler.length > 1), tooltip: ipucu(basamak, birim) },
        },
    });
}

function sutunGrafik(id, etiketler, seriler, { basamak = 0, birim = "", yatay = false, ust } = {}) {
    const deger = eksen({ beginAtZero: true, suggestedMax: ust });
    return grafikCiz(id, {
        type: "bar",
        data: {
            labels: etiketler,
            datasets: seriler.map((s, i) => ({
                label: s.ad, data: s.veri, backgroundColor: s.renkler || renk(s.renk || "seri" + (i + 1)),
                borderRadius: 4, maxBarThickness: 24, categoryPercentage: 0.72, barPercentage: 0.9,
            })),
        },
        options: {
            responsive: true, maintainAspectRatio: false, indexAxis: yatay ? "y" : "x",
            scales: yatay ? { x: deger, y: kategoriEkseni() } : { x: kategoriEkseni(), y: deger },
            plugins: { legend: aciklama(seriler.length > 1), tooltip: ipucu(basamak, birim) },
        },
    });
}

function radarGrafik(id, etiketler, seriler) {
    return grafikCiz(id, {
        type: "radar",
        data: {
            labels: etiketler,
            datasets: seriler.map((s, i) => ({
                label: s.ad, data: s.veri, borderColor: renk("seri" + (i + 1)), backgroundColor: saydam(renk("seri" + (i + 1)), 0.12),
                borderWidth: 2, pointRadius: 3, pointBackgroundColor: renk("seri" + (i + 1)),
            })),
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, backdropColor: "transparent", color: renk("soluk") }, grid: { color: renk("cizgi") }, angleLines: { color: renk("cizgi") }, pointLabels: { color: renk("metin"), font: { size: 13 } } } },
            plugins: { legend: aciklama(seriler.length > 1), tooltip: ipucu(0, " puan") },
        },
    });
}
