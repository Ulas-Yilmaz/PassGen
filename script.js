const TURLER = [
    { id: "kucukHarf", sinif: "kucuk", karakterler: "abcdefghijklmnopqrstuvwxyz" },
    { id: "buyukHarf", sinif: "buyuk", karakterler: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" },
    { id: "rakam", sinif: "rakam", karakterler: "0123456789" },
    { id: "ozelKarakter", sinif: "ozel", karakterler: "-_!?@()[].*/#$%&<>+" },
];

const bul = (id) => document.getElementById(id);
let sifre = "";
let durumZamanlayici;

// 0 ile sinir - 1 arasında, her değerin eşit olasılıkla geldiği güvenli rastgele sayı
function rastgeleSayi(sinir) {
    const ustSinir = Math.floor(2 ** 32 / sinir) * sinir;
    const dizi = new Uint32Array(1);
    do {
        crypto.getRandomValues(dizi);
    } while (dizi[0] >= ustSinir);
    return dizi[0] % sinir;
}

const rastgeleKarakter = (metin) => metin[rastgeleSayi(metin.length)];

function sifreUret(uzunluk, turler) {
    const havuz = turler.map((tur) => tur.karakterler).join("");
    // Seçilen her türden en az bir karakter
    const sonuc = turler.map((tur) => rastgeleKarakter(tur.karakterler));
    while (sonuc.length < uzunluk) sonuc.push(rastgeleKarakter(havuz));
    for (let i = sonuc.length - 1; i > 0; i--) {
        const j = rastgeleSayi(i + 1);
        [sonuc[i], sonuc[j]] = [sonuc[j], sonuc[i]];
    }
    return sonuc.join("");
}

function gucHesapla(uzunluk, turler) {
    const havuz = turler.reduce((toplam, tur) => toplam + tur.karakterler.length, 0);
    const bit = uzunluk * Math.log2(havuz);
    if (bit < 45) return { ad: "Zayıf", seviye: 1 };
    if (bit < 65) return { ad: "Orta", seviye: 2 };
    if (bit < 90) return { ad: "Güçlü", seviye: 3 };
    return { ad: "Çok güçlü", seviye: 4 };
}

const seciliTurler = () => TURLER.filter((tur) => bul(tur.id).checked);

function sifreOlustur() {
    const uzunluk = Number(bul("uzunluk").value);
    const turler = seciliTurler();
    sifre = sifreUret(uzunluk, turler);

    // Her karakter, türünün rengiyle gösterilir
    bul("password").replaceChildren(...[...sifre].map((karakter) => {
        const span = document.createElement("span");
        span.className = TURLER.find((tur) => tur.karakterler.includes(karakter)).sinif;
        span.textContent = karakter;
        return span;
    }));
    sifreyiSigdir();

    const guc = gucHesapla(uzunluk, turler);
    bul("gucMetin").textContent = guc.ad;
    bul("gucDolgu").dataset.seviye = guc.seviye;
    bul("uzunlukDeger").textContent = uzunluk;
    const { min, max } = bul("uzunluk");
    bul("uzunluk").style.setProperty("--oran", `${((uzunluk - min) / (max - min)) * 100}%`);
    durumYaz("");
}

// Şifre hep tek satırda kalır: sığmıyorsa yazı boyutu gerektiği kadar küçülür
function sifreyiSigdir() {
    const alan = bul("password");
    alan.style.fontSize = "";
    if (alan.scrollWidth <= alan.clientWidth) return;
    const boyut = parseFloat(getComputedStyle(alan).fontSize);
    alan.style.fontSize = `${Math.floor(boyut * alan.clientWidth / alan.scrollWidth * 10) / 10}px`;
}

function durumYaz(metin) {
    clearTimeout(durumZamanlayici);
    bul("durum").textContent = metin;
    if (metin) durumZamanlayici = setTimeout(() => durumYaz(""), 3000);
}

async function kopyala() {
    try {
        await navigator.clipboard.writeText(sifre);
        durumYaz("Kopyalandı");
    } catch {
        // Pano kullanılamıyorsa şifreyi seçili bırak
        bul("password").classList.add("secilebilir");
        getSelection().selectAllChildren(bul("password"));
        durumYaz("Kopyalanamadı. Şifre seçildi, elle kopyalayın.");
    }
}

for (const tur of TURLER) {
    bul(tur.id).addEventListener("change", (olay) => {
        if (seciliTurler().length === 0) {
            olay.target.checked = true;
            durumYaz("En az bir karakter türü seçili olmalı.");
            return;
        }
        sifreOlustur();
    });
}
bul("uzunluk").addEventListener("input", sifreOlustur);
bul("olustur").addEventListener("click", sifreOlustur);
bul("kopyala").addEventListener("click", kopyala);
addEventListener("resize", sifreyiSigdir);

// Art arda hızlı dokunuşta yakınlaştırmayı engeller. Engellenen dokunuşun
// tıklaması da iptal olduğundan düğme ve seçenekler elle tıklanır.
let baslangic = null;
let sonDokunus = 0;
document.addEventListener("touchstart", (olay) => {
    const { clientX: x, clientY: y } = olay.touches[0];
    baslangic = olay.touches.length === 1 ? { x, y } : null;
}, { passive: true });
document.addEventListener("touchend", (olay) => {
    const { clientX: x, clientY: y } = olay.changedTouches[0];
    const dokunus = baslangic && Math.hypot(x - baslangic.x, y - baslangic.y) < 10;
    if (!dokunus || olay.target.type === "range") {
        sonDokunus = 0;
        return;
    }
    if (olay.timeStamp - sonDokunus < 500 && olay.cancelable) {
        olay.preventDefault();
        olay.target.closest("button, label")?.click();
    }
    sonDokunus = olay.timeStamp;
}, { passive: false });

document.fonts.ready.then(sifreyiSigdir);

sifreOlustur();
