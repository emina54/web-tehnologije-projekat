const PoziviAjax = (function () {
    const API = "http://localhost:3000/api";

    function obradiOdgovor(res, callback) {
    if (typeof res.json === "function") {
        res.json()
            .then(data => callback(res.status, data))
            .catch(() => callback(res.status, null));
    } else {
        callback(res.status, null);
    }
}


    function err(cb) {
        cb(0, { message: "Greška u komunikaciji sa serverom" });
    }

    return {
    postScenario(title, cb) {
        fetch(`${API}/scenarios`, {
            method: "POST",
            body: JSON.stringify({ title })
        })
        .then(r => obradiOdgovor(r, cb))
        .catch(() => err(cb));
    },

    getScenario(id, cb) {
        fetch(`${API}/scenarios/${id}`)
            .then(r => obradiOdgovor(r, cb))
            .catch(() => err(cb));
    },

    lockLine(sid, lid, uid, cb) {
        fetch(`${API}/scenarios/${sid}/lines/${lid}/lock`, {
            method: "POST",
            body: JSON.stringify({ userId: uid })
        })
        .then(r => obradiOdgovor(r, cb))
        .catch(() => err(cb));
    },

    updateLine(sid, lid, uid, text, cb) {
        fetch(`${API}/scenarios/${sid}/lines/${lid}`, {
            method: "PUT",
            body: JSON.stringify({ userId: uid, newText: text })
        })
        .then(r => obradiOdgovor(r, cb))
        .catch(() => err(cb));
    },

    getDeltas(sid, since, cb) {
        fetch(`${API}/scenarios/${sid}/deltas?since=${since}`)
            .then(r => obradiOdgovor(r, cb))
            .catch(() => err(cb));
    }
};

})();
window.PoziviAjaxFetch = PoziviAjax;
