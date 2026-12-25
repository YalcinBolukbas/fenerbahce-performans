function girisSayfasi() {
    document.getElementById("kok").innerHTML = `
        <div class="giris">
            <div class="forma-yuzu"><img src="gorseller/logo.png" alt="Fenerbahçe logosu"></div>
            <div class="form">
                <h1>Futbolcu Performans ve Yönetim Bilgi Sistemi</h1>
                <p>Antrenman, maç ve fiziksel test verileri tek yerde. Teknik ekip takımı, futbolcu kendi gelişimini görür.</p>
                <form id="giris-formu">
                    <label class="alan">Kullanıcı adı<input type="text" name="kullanici" autocomplete="username" autocapitalize="none" required autofocus></label>
                    <label class="alan">Parola<input type="password" name="parola" autocomplete="current-password" required></label>
                    <button class="dugme ana-dugme">Giriş yap</button>
                </form>
                <div class="demo">
                    <b>Deneme hesapları</b>
                    <div>
                        <button class="dugme ufak" onclick="demoDoldur('yonetici', 'Yonetici123')">Yönetici olarak dene</button>
                        <button class="dugme ufak" onclick="demoDoldur('futbolcu', 'Futbolcu123')">Futbolcu olarak dene</button>
                    </div>
                    <a href="#/proje">Proje hakkında bilgi</a>
                    <p class="soluk kucuk" style="margin-top:14px">Öğrenci projesidir, Fenerbahçe SK ile resmî bir bağı yoktur. Performans kayıtları örnek veridir.</p>
                </div>
            </div>
        </div>`;

    document.getElementById("giris-formu").onsubmit = async e => {
        e.preventDefault();
        const f = e.target;
        if (await girisYap(f.kullanici.value, f.parola.value)) {
            location.hash = yoneticiMi() ? "#/panel" : "#/profil";
        } else {
            hataGoster(f, "Kullanıcı adı veya parola yanlış.");
        }
    };
}

function demoDoldur(kullanici, parola) {
    const f = document.getElementById("giris-formu");
    f.kullanici.value = kullanici;
    f.parola.value = parola;
    f.requestSubmit();
}
