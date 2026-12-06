// editor.js
// Povezuje HTML dugmad sa EditorTeksta modulom

window.addEventListener("DOMContentLoaded", () => {
    const div = document.getElementById("divEditor");
    const poruke = document.getElementById("poruke");

    // inicijalizacija editora
    const editor = EditorTeksta(div);

    function ispisi(msg) {
        poruke.innerText = msg;
        console.log(msg);
    }

    // BROJ RIJEČI
    document.getElementById("btnBrojRijeci").onclick = () => {
        let rez = editor.dajBrojRijeci();
        ispisi(JSON.stringify(rez, null, 2));
    };

    // ULOGE
    document.getElementById("btnUloge").onclick = () => {
        let rez = editor.dajUloge();
        ispisi(JSON.stringify(rez, null, 2));
    };

    // POGREŠNE ULOGE
    document.getElementById("btnPogresne").onclick = () => {
        let rez = editor.pogresnaUloga();
        ispisi(JSON.stringify(rez, null, 2));
    };

    //  GRUPISANJE ULOGA
    document.getElementById("btnGrupisi").onclick = () => {
        let rez = editor.grupisiUloge();
        ispisi(JSON.stringify(rez, null, 2));
    };

    // SCENARIJ ULOGE
    document.getElementById("btnScenarij").onclick = () => {
        let u = prompt("Unesi ime uloge:");
        let rez = editor.scenarijUloge(u);
        ispisi(JSON.stringify(rez, null, 2));
    };


    // BROJ LINIJA TEKSTA ZA ULOGU
document.getElementById("btnBrojLinija").onclick = () => {
    let u = prompt("Unesi ime uloge:");
    let rez = editor.brojLinijaTeksta(u);
    ispisi(`Uloga "${u}" ima ${rez} linija teksta.`);
};

//  BOLD
document.getElementById("btnBold").onclick = () => {
    let ok = editor.formatirajTekst("bold");
    if (!ok) ispisi("Nema selektovanog teksta za bold.");
};

// ITALIC
document.getElementById("btnItalic").onclick = () => {
    let ok = editor.formatirajTekst("italic");
    if (!ok) ispisi("Nema selektovanog teksta za italic.");
};

//  UNDERLINE
document.getElementById("btnUnderline").onclick = () => {
    let ok = editor.formatirajTekst("underline");
    if (!ok) ispisi("Nema selektovanog teksta za underline.");
};



// ======================
// ZADATAK 2 – AJAX VEZA
// ======================

document.getElementById("btnCreate").onclick = () => {
    PoziviAjax.postScenario(
        document.getElementById("tScenarioTitle").value,
        (status, data) => {
            document.getElementById("poruke").innerText =
                `[${status}] Kreiran scenarij ID=${data?.id}`;
            if (data?.id)
                document.getElementById("tScenarioId").value = data.id;
        }
    );
};

document.getElementById("btnLoad").onclick = () => {
    const sid = Number(document.getElementById("tScenarioId").value);

    PoziviAjax.getScenario(sid, (status, data) => {
        if (status !== 200) {
            poruke.innerText = data?.message;
            return;
        }

        const div = document.getElementById("divEditor");

    
        div.innerText = "";

        // zatim upiši scenarij
        div.innerText = data.content.map(l => l.text).join("\n");

        poruke.innerText = "Scenarij učitan.";
    });
};


document.getElementById("btnLockLine").onclick = () => {
    PoziviAjax.lockLine(
        Number(document.getElementById("tScenarioId").value),
        Number(document.getElementById("tLineId").value),
        Number(document.getElementById("tUserId").value),
        (s, d) =>
            document.getElementById("poruke").innerText = `[${s}] ${d?.message}`
    );
};

document.getElementById("btnUpdateLine").onclick = () => {
    const tekst = document.getElementById("divEditor").innerText.split("\n");
    PoziviAjax.updateLine(
        Number(document.getElementById("tScenarioId").value),
        Number(document.getElementById("tLineId").value),
        Number(document.getElementById("tUserId").value),
        tekst,
        (s, d) =>
            document.getElementById("poruke").innerText = `[${s}] ${d?.message}`
    );
};



});

