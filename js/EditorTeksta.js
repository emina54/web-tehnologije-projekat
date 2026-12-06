

let EditorTeksta = function (divRef) {
    if (!(divRef instanceof HTMLDivElement)) throw new Error("Pogresan tip elementa!");
    if (!divRef.isContentEditable) throw new Error("Neispravan DIV, ne posjeduje contenteditable atribut!");

    const div = divRef;

    
    function dobaviLinije() {
        return div.innerText.replace(/\r/g, "").split("\n");
    }

    function jeLinijaUZagradama(s) {
        if (typeof s !== "string") return false;
        s = s.trim();
        return /^\([^)]*\)$/.test(s);
    }

    function jeNaslovScene(s) {
        if (typeof s !== "string") return false;
        s = s.trim();
        return /^(INT\.|EXT\.).*- (DAY|NIGHT|AFTERNOON|MORNING|EVENING)$/.test(s);
    }

    function jeImeUloge(s) {
        if (typeof s !== "string") return false;
        s = s.trim();
        if (!s) return false;
        return (/^[\p{Lu} ]+$/u.test(s) && /\p{Lu}/u.test(s)) && !jeNaslovScene(s);
    }

    function tokenizeNodeText(text) {
        if (!text) return [];
        let tokens = [];
        let re = /[^\s,\.]+/g;
        let m;
        while ((m = re.exec(text)) !== null) {
            let tok = m[0].replace(/^[^\p{L}\p{N}'-]+|[^\p{L}\p{N}'-]+$/gu, "");
            if (!tok) continue;
            let hasLetter = /\p{L}/u.test(tok);
            tokens.push({ text: tok, start: m.index, end: m.index + m[0].length, hasLetter: hasLetter });
        }
        return tokens;
    }

    function nodeHasFormatting(node, format) {
        if (!node || !node.parentElement) return false;
        let cur = node.parentElement;
        while (cur && cur !== div.parentElement) {
            let tag = cur.tagName;
            if (format === "bold") {
                if (tag === "B" || tag === "STRONG") return true;
                let fw = cur.style.fontWeight || window.getComputedStyle(cur).fontWeight;
                if (fw === "bold" || (parseInt(fw) >= 700)) return true;
            } else if (format === "italic") {
                if (tag === "I" || tag === "EM") return true;
                let fs = cur.style.fontStyle || window.getComputedStyle(cur).fontStyle;
                if (fs === "italic" || fs === "oblique") return true;
            }
            cur = cur.parentElement;
        }
        return false;
    }

    function collectTextNodes(root) {
        let nodes = [];
        function walk(n) {
            if (n.nodeType === Node.TEXT_NODE) nodes.push(n);
            else if (n.nodeType === Node.ELEMENT_NODE) {
                if (n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
                n.childNodes.forEach(walk);
            }
        }
        walk(root);
        return nodes;
    }

    function levenshteinLimited(a, b, limit) {
        if (a === b) return 0;
        if (Math.abs(a.length - b.length) > limit) return limit + 1;
        let n = a.length, m = b.length;
        let prev = new Array(m + 1);
        for (let j = 0; j <= m; j++) prev[j] = j;
        for (let i = 1; i <= n; i++) {
            let cur = [i];
            let minRow = cur[0];
            for (let j = 1; j <= m; j++) {
                let cost = a[i - 1] === b[j - 1] ? 0 : 1;
                let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
                cur[j] = v;
                if (v < minRow) minRow = v;
            }
            if (minRow > limit) return limit + 1;
            prev = cur;
        }
        return prev[m];
    }

    // --- METODE ---
    let dajBrojRijeci = function () {
        let total = 0, bold = 0, italic = 0;
        let textNodes = collectTextNodes(div);
        for (let node of textNodes) {
            let txt = node.textContent || "";
            let tokens = tokenizeNodeText(txt);
            for (let t of tokens) {
                if (!t.hasLetter) continue;
                total++;
                if (nodeHasFormatting(node, "bold")) bold++;
                if (nodeHasFormatting(node, "italic")) italic++;
            }
        }
        return { ukupno: total, boldiranih: bold, italic: italic };
    };

    let dajUloge = function () {
        let lines = dobaviLinije();
        let res = [];
        let seen = new Set();
        for (let i = 0; i < lines.length; i++) {
            let line = lines[i].trim();
            if (!line) continue;
            if (jeImeUloge(line)) {
                let j = i + 1;
                let ima = false;
                while (j < lines.length) {
                    let ln = lines[j].trim();
                    if (!ln) break;
                    if (jeNaslovScene(ln)) break;
                    if (jeImeUloge(ln)) break;
                    if (jeLinijaUZagradama(ln)) { j++; continue; }
                    ima = true;
                    break;
                }
                if (ima && !seen.has(line)) {
                    res.push(line);
                    seen.add(line);
                }
            }
        }
        return res;
    };

    let pogresnaUloga = function () {
        let uloge = dajUloge();
        let lines = dobaviLinije();
        let freq = {};
        uloge.forEach(u => freq[u] = 0);
        for (let ln of lines) {
            let s = ln.trim();
            if (uloge.includes(s)) freq[s]++;
        }
        let potencijalno = new Set();
        for (let i = 0; i < uloge.length; i++) {
            for (let j = 0; j < uloge.length; j++) {
                if (i === j) continue;
                let A = uloge[i], B = uloge[j];
                let threshold = (A.length > 5 && B.length > 5) ? 2 : 1;
                let d = levenshteinLimited(A, B, threshold);
                if (d <= threshold) {
                    if (freq[B] >= 4 && (freq[B] - freq[A]) >= 3) {
                        potencijalno.add(A);
                    }
                }
            }
        }
        return Array.from(potencijalno);
    };

    let brojLinijaTeksta = function (uloga) {
        if (!uloga || typeof uloga !== "string") return 0;
        let target = uloga.trim().toUpperCase();
        let lines = dobaviLinije();
        let count = 0;
        for (let i = 0; i < lines.length; i++) {
            let s = lines[i].trim();
            if (!s) continue;
            if (s.toUpperCase() === target && jeImeUloge(s)) {
                let j = i + 1;
                while (j < lines.length) {
                    let curr = lines[j].trim();
                    if (!curr) break;
                    if (jeNaslovScene(curr)) break;
                    if (jeImeUloge(curr)) break;
                    if (jeLinijaUZagradama(curr)) { j++; continue; }
                    count++;
                    j++;
                }
            }
        }
        return count;
    };


   function parseScenes() {
    const rawLines = dobaviLinije();
    const scenes = [];
    let currentScene = null;

    for (let line of rawLines) {
        const s = line.trim();
        if (!s) { 
            if (currentScene) currentScene.lines.push({type:'blank', raw:line}); 
            continue; 
        }
        if (jeNaslovScene(s)) {
            currentScene = { title: s, lines: [] };
            scenes.push(currentScene);
            continue;
        }
        if (!currentScene) currentScene = { title: null, lines: [] };

        if (jeImeUloge(s)) currentScene.lines.push({type:'role', raw:line});
        else if (jeLinijaUZagradama(s)) currentScene.lines.push({type:'bracket', raw:line});
        else currentScene.lines.push({type:'speech', raw:line}); // sve ostalo je govor
    }
    return scenes;
}


    let scenarijUloge = function (uloga) {
        if (typeof uloga !== 'string') return [];
        const target = uloga.trim().toUpperCase();
        const scenes = parseScenes();
        const results = [];

        for (const scene of scenes) {
            const lines = scene.lines;
            const blocks = [];
            let i = 0;
            while (i < lines.length) {
                const line = lines[i];
                if (line.type === 'role') {
                    const roleOriginal = line.raw.trim();
                    const roleNormalized = roleOriginal.toUpperCase();

                    let j = i + 1;
                    const speechLines = [];
                    while (j < lines.length) {
                        const curr = lines[j];
                        if (curr.type === 'blank' || curr.type === 'bracket') { j++; continue; }
                        if (curr.type === 'action' || curr.type === 'role') break;
                        speechLines.push(curr.raw);
                        j++;
                    }

                    if (speechLines.length > 0) {
                        blocks.push({ roleOriginal, roleNormalized, lines: speechLines, startLine:i, endLine:j-1 });
                        i = j;
                        continue;
                    }
                }
                i++;
            }

            for (let b = 0; b < blocks.length; b++) {
                const block = blocks[b];
                if (block.roleNormalized !== target) continue;

                let prethodni = null;
                for (let k = b - 1; k >= 0; k--) {
                    let akcijaIzmedju = false;
                    for (let m = blocks[k].endLine + 1; m < block.startLine; m++) {
                        if (lines[m].type === 'action') { akcijaIzmedju = true; break; }
                    }
                    if (akcijaIzmedju) break;
                    prethodni = { uloga: blocks[k].roleOriginal, linije: blocks[k].lines.join('\n') };
                    break;
                }

                let sljedeci = null;
                for (let k = b + 1; k < blocks.length; k++) {
                    let akcijaIzmedju = false;
                    for (let m = block.endLine + 1; m < blocks[k].startLine; m++) {
                        if (lines[m].type === 'action') { akcijaIzmedju = true; break; }
                    }
                    if (akcijaIzmedju) break;
                    sljedeci = { uloga: blocks[k].roleOriginal, linije: blocks[k].lines.join('\n') };
                    break;
                }

                results.push({
                    scena: scene.title,
                    pozicijaUTekstu: b + 1,
                    prethodni,
                    trenutni: { uloga: block.roleOriginal, linije: block.lines.join('\n') },
                    sljedeci
                });
            }
        }

        return results;
    };
let grupisiUloge = function () {
    const scenes = parseScenes();
    const groups = [];

    for (const scene of scenes) {
        const L = scene.lines;
        let currentSegment = null;

        for (let i = 0; i < L.length; i++) {
            const entry = L[i];

           
            if (entry.type === 'action' || (entry.raw && entry.raw.trim().toUpperCase().startsWith('AKCIJA'))) {
                if (currentSegment && currentSegment.rolesOrder.length > 0) {
                    groups.push({
                        scena: scene.title,
                        segment: groups.filter(g => g.scena === scene.title).length + 1,
                        uloge: currentSegment.rolesOrder.slice()
                    });
                }
                currentSegment = null;
                continue;
            }

            // Ako naiđemo na ulogu sa govorom
            if (entry.type === 'role') {
                let k = i + 1;
                let hasSpeech = false;
                while (k < L.length) {
                    if (L[k].type === 'blank' || L[k].type === 'bracket') { k++; continue; }
                    if (L[k].type === 'speech') { hasSpeech = true; break; }
                    break;
                }
                if (!hasSpeech) continue;

                if (!currentSegment) currentSegment = { rolesOrder: [], rolesSet: new Set() };
                const roleName = entry.raw.trim();
                if (!currentSegment.rolesSet.has(roleName)) {
                    currentSegment.rolesOrder.push(roleName);
                    currentSegment.rolesSet.add(roleName);
                }
                i = k - 1;
            }
        }

        // Na kraju scene, ako postoji aktivan segment spremi ga
        if (currentSegment && currentSegment.rolesOrder.length > 0) {
            groups.push({
                scena: scene.title,
                segment: groups.filter(g => g.scena === scene.title).length + 1,
                uloge: currentSegment.rolesOrder.slice()
            });
        }
    }

    // Numerisanje segmenata po sceni
    const perSceneCount = {};
    for (const g of groups) {
        const key = g.scena || '__no_title__';
        perSceneCount[key] = (perSceneCount[key] || 0) + 1;
        g.segment = perSceneCount[key];
    }

    return groups;
};


    let formatirajTekst = function (komanda) {
        if (["bold", "italic", "underline"].indexOf(komanda) === -1) return false;
        let sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return false;
        if (sel.isCollapsed) return false;
        for (let i = 0; i < sel.rangeCount; i++) {
            let r = sel.getRangeAt(i);
            let anc = r.commonAncestorContainer.nodeType === Node.ELEMENT_NODE ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
            if (!div.contains(anc)) return false;
        }
        let cmd = komanda === "bold" ? "bold" : komanda === "italic" ? "italic" : "underline";
        document.execCommand(cmd, false, null);
        div.querySelectorAll("b b, strong strong").forEach(n => { let parent = n.parentNode; while (n.firstChild) parent.insertBefore(n.firstChild, n); parent.removeChild(n); });
        div.querySelectorAll("i i, em em").forEach(n => { let parent = n.parentNode; while (n.firstChild) parent.insertBefore(n.firstChild, n); parent.removeChild(n); });
        div.querySelectorAll("b, strong, i, em, u").forEach(n => { if (!n.textContent.trim()) n.remove(); });
        div.normalize();
        return true;
    };

    return { dajBrojRijeci, dajUloge, pogresnaUloga, brojLinijaTeksta, scenarijUloge, grupisiUloge, formatirajTekst };
};

window.EditorTeksta = EditorTeksta;
