/* Le tableau de bord : une mosaïque de modules à déplacer et redimensionner, le lecteur de codes-barres et le terminal de paiement. */

// ═══════════════════════════════════════════════════════════════════════════════
// INITIALISATION — exécutée après le chargement complet du DOM
// ═══════════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    // Restaure la disposition des widgets depuis localStorage
    loadLayout();

    // Restaure la vue active (employé ou gérant) pour cet utilisateur
    const savedView = localStorage.getItem(`activeView_${currentUserId}`);
    if (savedView === 'gerant' && document.getElementById('btn-view-gerant')) {
        switchRoleView('gerant');
    } else {
        switchRoleView('employe');
    }

    // Restaure la page gérant active (page 1 ou page 2 du slider)
    const savedPage = localStorage.getItem(`gerantPage_${currentUserId}`) || 1;
    switchGerantPage(parseInt(savedPage));

    // Restaure le côté du layout (panneau gauche ou droite pour les modules)
    const savedLayoutSide = localStorage.getItem(`layoutSide_${currentUserId}`) || 'droite';
    applyLayoutSideCSS(savedLayoutSide);

    // Permettre le changement de page gérant par drag vers les boutons de navigation
    const btnP1 = document.getElementById('btn-page-1');
    const btnP2 = document.getElementById('btn-page-2');
    if (btnP1) {
        btnP1.addEventListener('dragover',  (e) => { e.preventDefault(); switchGerantPage(1); });
        btnP1.addEventListener('dragenter', (e) => { e.preventDefault(); switchGerantPage(1); });
    }
    if (btnP2) {
        btnP2.addEventListener('dragover',  (e) => { e.preventDefault(); switchGerantPage(2); });
        btnP2.addEventListener('dragenter', (e) => { e.preventDefault(); switchGerantPage(2); });
    }

    // Active le drag uniquement quand la souris survole le header du widget
    // (évite de déclencher le drag en cliquant dans le contenu de l'iFrame)
    document.querySelectorAll('.widget-header').forEach(header => {
        header.addEventListener('mouseenter', (e) => {
            const slot = e.target.closest('.drop-slot');
            if (slot && !isResizing) slot.draggable = true;
        });
        header.addEventListener('mouseleave', (e) => {
            const slot = e.target.closest('.drop-slot');
            if (slot && !slot.classList.contains('dragging')) {
                slot.draggable = false;
            }
        });
    });

    // Initialisation des poignées de redimensionnement
    document.querySelectorAll('.resize-handle').forEach(handle => {
        // Empêche la poignée d'être traitée comme un élément draggable
        handle.addEventListener('dragstart', (e) => { e.preventDefault(); e.stopPropagation(); });

        // Démarrage du redimensionnement au mousedown
        handle.addEventListener('mousedown', function(e) {
            e.preventDefault();
            e.stopPropagation();

            isResizing  = true;
            resizeSlot  = this.closest('.drop-slot');
            resizeSlot.draggable = false; // Désactive le drag pendant le resize

            startX = e.clientX;
            startY = e.clientY;

            // Lecture des dimensions actuelles en colonnes/lignes CSS grid
            let colStr = resizeSlot.style.gridColumn || resizeSlot.style.gridColumnEnd || "span 6";
            let rowStr = resizeSlot.style.gridRow    || resizeSlot.style.gridRowEnd    || "span 4";

            let matchCol = colStr.match(/\d+/);
            let matchRow = rowStr.match(/\d+/);

            startCols = matchCol ? parseInt(matchCol[0], 10) : 6;
            startRows = matchRow ? parseInt(matchRow[0], 10) : 4;

            // Largeur du conteneur pour convertir les pixels en colonnes
            const container = resizeSlot.closest('.mosaic-zone');
            containerWidth  = container ? container.clientWidth : window.innerWidth * 0.75;

            resizeSlot.style.transition = 'none'; // Désactive les transitions pendant le resize
            resizeSlot.classList.add('resizing');

            // Désactive les iFrames pendant le resize (évite les captures d'événements souris)
            document.querySelectorAll('iframe').forEach(ifr => ifr.style.pointerEvents = 'none');
        });
    });

    // Vérification des stocks et déclenchement des réappros auto au chargement
    verifierLivraisons();
});

// ═══════════════════════════════════════════════════════════════════════════════
// VARIABLES D'ÉTAT GLOBALES
// ═══════════════════════════════════════════════════════════════════════════════

let draggedSlot   = null;  // Élément .drop-slot en cours de glissement
let isResizing    = false; // Flag redimensionnement en cours
let resizeSlot    = null;  // Élément .drop-slot en cours de redimensionnement
let startX, startY;        // Position souris au début du resize
let startCols, startRows;  // Dimensions en colonnes/lignes au début du resize
let containerWidth;        // Largeur du conteneur mosaic pour les calculs de colonnes

// ═══════════════════════════════════════════════════════════════════════════════
// NAVIGATION GÉRANT — Slider entre Page 1 et Page 2
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Bascule entre les deux pages de widgets gérant.
 * Le slider est un conteneur CSS avec translateX pour l'animation.
 *
 * @param {number} pageNum - Numéro de page (1 ou 2)
 */
window.switchGerantPage = function(pageNum) {
    const slider = document.getElementById('gerant-slider');
    const btn1   = document.getElementById('btn-page-1');
    const btn2   = document.getElementById('btn-page-2');

    if (!slider || !btn1 || !btn2) return;

    if (pageNum === 1) {
        slider.style.transform = 'translateX(0)';    // Page 1 visible
        btn1.classList.add('active');
        btn2.classList.remove('active');
    } else {
        slider.style.transform = 'translateX(-50%)'; // Page 2 visible (décalage 50% de la largeur totale)
        btn2.classList.add('active');
        btn1.classList.remove('active');
    }

    // Sauvegarde de la page active pour restauration à la prochaine connexion
    localStorage.setItem(`gerantPage_${currentUserId}`, pageNum);
};

// ═══════════════════════════════════════════════════════════════════════════════
// LAYOUT — Côté gauche/droite du panneau de modules
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Applique les classes CSS pour le côté actif (gauche ou droite) sans déplacer les modules.
 * Cette fonction est utilisée au chargement pour restaurer la préférence sans animation.
 *
 * @param {string} side - "gauche" ou "droite"
 */
window.applyLayoutSideCSS = function(side) {
    const btnGauche  = document.getElementById('btn-layout-gauche');
    const btnDroite  = document.getElementById('btn-layout-droite');
    const workspace  = document.querySelector('.workspace');

    if (!btnGauche || !btnDroite || !workspace) return;

    if (side === 'gauche') {
        btnGauche.classList.add('active');
        btnDroite.classList.remove('active');
        workspace.classList.add('layout-gauche');
    } else {
        btnDroite.classList.add('active');
        btnGauche.classList.remove('active');
        workspace.classList.remove('layout-gauche');
    }
};

/**
 * Bascule le layout et déplace physiquement les modules (inversion des positions).
 * Sauvegarde la nouvelle préférence dans localStorage.
 *
 * @param {string} side - "gauche" ou "droite"
 */
window.switchLayoutSide = function(side) {
    const currentSide = localStorage.getItem(`layoutSide_${currentUserId}`) || 'droite';
    if (side === currentSide) return; // Pas de changement si déjà sur ce côté

    applyLayoutSideCSS(side);
    invertModulesPosition(); // Échange les positions gauche/droite de chaque widget
    localStorage.setItem(`layoutSide_${currentUserId}`, side);
};

/**
 * Inverse les positions des widgets dans chaque ligne de la mosaïque.
 * Utilise getBoundingClientRect pour grouper par ligne, puis échange paire par paire.
 * Gère correctement les mosaïques masquées (hidden-mosaic) en les rendant temporairement visibles.
 */
function invertModulesPosition() {
    // Initialisation des ordres si non définis
    document.querySelectorAll('.drop-slot').forEach((slot, index) => {
        if (!slot.style.order) slot.style.order = index;
    });

    const containers = [
        document.getElementById('mosaic-employe'),
        document.getElementById('mosaic-gerant-p1'),
        document.getElementById('mosaic-gerant-p2')
    ];

    containers.forEach(zone => {
        if (!zone) return;

        const wrapper   = zone.closest('.gerant-pages-wrapper') || zone;
        const wasHidden = wrapper.classList.contains('hidden-mosaic');

        // Rend la zone temporairement visible pour pouvoir lire les positions
        if (wasHidden) {
            wrapper.classList.remove('hidden-mosaic');
            wrapper.style.visibility = 'hidden';
            wrapper.style.position   = 'absolute';
            wrapper.style.width      = '75vw';
            wrapper.style.display    = 'flex';
        }

        const allSlots = Array.from(zone.querySelectorAll('.drop-slot'));

        // Groupement des slots par ligne (tolérance de 50px pour les lignes irrégulières)
        const rows = {};
        allSlots.forEach(slot => {
            const rect = slot.getBoundingClientRect();
            const top  = Math.round(rect.top / 50) * 50;
            if (!rows[top]) rows[top] = [];
            rows[top].push(slot);
        });

        // Pour chaque ligne, échange les positions de gauche à droite (algorithme two-pointer)
        Object.values(rows).forEach(rowSlots => {
            rowSlots.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);

            let i = 0, j = rowSlots.length - 1;
            while (i < j) {
                let slotA = rowSlots[i];
                let slotB = rowSlots[j];

                let orderA = slotA.style.order || window.getComputedStyle(slotA).order;
                let orderB = slotB.style.order || window.getComputedStyle(slotB).order;

                let colA = slotA.style.gridColumn;
                let rowA = slotA.style.gridRow;
                let colB = slotB.style.gridColumn;
                let rowB = slotB.style.gridRow;

                slotA.style.order      = orderB;
                slotA.style.gridColumn = colB;
                slotA.style.gridRow    = rowB;

                slotB.style.order      = orderA;
                slotB.style.gridColumn = colA;
                slotB.style.gridRow    = rowA;

                i++; j--;
            }
        });

        // Restaure l'état masqué si nécessaire
        if (wasHidden) {
            wrapper.classList.add('hidden-mosaic');
            wrapper.style.visibility = '';
            wrapper.style.position   = '';
            wrapper.style.width      = '';
            wrapper.style.display    = '';
        }
    });

    saveLayout(); // Sauvegarde les nouvelles positions
}

// ═══════════════════════════════════════════════════════════════════════════════
// DRAG & DROP — Déplacement des widgets par glisser-déposer
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Démarre le glissement d'un widget.
 * Désactive les iFrames pour éviter qu'elles capturent les événements souris.
 */
window.drag = function(ev) {
    draggedSlot = ev.target.closest('.drop-slot');
    if (!draggedSlot) return;

    ev.dataTransfer.setData("text/plain", draggedSlot.id);
    setTimeout(() => draggedSlot.classList.add('dragging'), 0);
    document.querySelectorAll('iframe').forEach(ifr => ifr.style.pointerEvents = 'none');
};

/** Autorise le dépôt (nécessaire pour que l'événement drop se déclenche). */
window.allowDrop = function(ev) { ev.preventDefault(); };

/** Applique un style visuel sur la cible survolée pendant le drag. */
window.dragEnter = function(ev) {
    ev.preventDefault();
    let targetSlot = ev.target.closest('.drop-slot');
    if (targetSlot && draggedSlot && targetSlot !== draggedSlot) {
        targetSlot.classList.add('drag-over');
    }
};

/** Retire le style de survol quand on quitte la cible. */
window.dragLeave = function(ev) {
    let targetSlot = ev.target.closest('.drop-slot');
    if (targetSlot) targetSlot.classList.remove('drag-over');
};

/**
 * Effectue l'échange de deux widgets lors du dépôt.
 * Utilise la technique FLIP (First-Last-Invert-Play) pour l'animation :
 *   1. Capture les positions initiales (First)
 *   2. Applique le nouvel état (Last)
 *   3. Calcule les deltas et applique l'inverse en transform (Invert)
 *   4. Anime vers transform(0,0) (Play)
 */
window.drop = function(ev) {
    ev.preventDefault();
    if (draggedSlot) draggedSlot.classList.remove('dragging');

    let targetSlot = ev.target.closest('.drop-slot');
    if (targetSlot) targetSlot.classList.remove('drag-over');

    if (!targetSlot || !draggedSlot || targetSlot === draggedSlot) return;

    // Sauvegarde des propriétés de position des deux widgets
    let order1 = draggedSlot.style.order || window.getComputedStyle(draggedSlot).order;
    let order2 = targetSlot.style.order  || window.getComputedStyle(targetSlot).order;

    let col1 = draggedSlot.style.gridColumn || 'span 6';
    let row1 = draggedSlot.style.gridRow    || 'span 4';
    let col2 = targetSlot.style.gridColumn  || 'span 6';
    let row2 = targetSlot.style.gridRow     || 'span 4';

    // Si les deux ordres sont identiques (état initial), on les réassigne par index
    if (order1 === order2) {
        document.querySelectorAll('.drop-slot').forEach((slot, index) => slot.style.order = index);
        order1 = draggedSlot.style.order;
        order2 = targetSlot.style.order;
    }

    // ── FLIP Step 1 : Capture des positions initiales (First) ────────────────
    const allSlots      = document.querySelectorAll('.drop-slot');
    const firstPositions = {};
    allSlots.forEach(slot => {
        firstPositions[slot.id] = slot.getBoundingClientRect();
        slot.style.transition   = 'none';
    });

    // Si les widgets sont dans des conteneurs différents (pages gérant ≠),
    // on les déplace physiquement dans le DOM avant d'échanger les ordres
    const parent1 = draggedSlot.parentNode;
    const parent2 = targetSlot.parentNode;
    if (parent1 !== parent2) {
        const marker = document.createElement('div');
        parent2.insertBefore(marker, targetSlot);
        parent1.insertBefore(targetSlot, draggedSlot);
        marker.parentNode.insertBefore(draggedSlot, marker);
        marker.remove();
    }

    // ── FLIP Step 2 : Application du nouvel état (Last) ──────────────────────
    draggedSlot.style.order      = order2;
    draggedSlot.style.gridColumn = col2;
    draggedSlot.style.gridRow    = row2;

    targetSlot.style.order      = order1;
    targetSlot.style.gridColumn = col1;
    targetSlot.style.gridRow    = row1;

    // ── FLIP Steps 3 & 4 : Animation Invert + Play ───────────────────────────
    requestAnimationFrame(() => {
        allSlots.forEach(slot => {
            const first  = firstPositions[slot.id];
            const last   = slot.getBoundingClientRect();
            const deltaX = first.left - last.left;
            const deltaY = first.top  - last.top;
            // Invert : replace visuellement chaque slot à sa position initiale
            if (deltaX !== 0 || deltaY !== 0) {
                slot.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
            }
        });

        requestAnimationFrame(() => {
            allSlots.forEach(slot => {
                // Play : anime vers la position finale (transform: 0,0)
                slot.style.transition = 'transform 0.35s cubic-bezier(0.25, 0.8, 0.25, 1)';
                slot.style.transform  = 'translate(0, 0)';
                setTimeout(() => {
                    slot.style.transition = '';
                    slot.style.transform  = '';
                }, 350);
            });
        });
    });

    saveLayout(); // Persiste le nouveau layout
};

/** Nettoyage global de fin de drag (cas où le dépôt n'a pas eu lieu sur une cible valide). */
document.addEventListener("dragend", () => {
    if (draggedSlot) {
        draggedSlot.classList.remove('dragging');
        draggedSlot.draggable = false;
        draggedSlot = null;
    }
    document.querySelectorAll('iframe').forEach(ifr => ifr.style.pointerEvents = 'auto');
    document.querySelectorAll('.drop-slot').forEach(slot => slot.classList.remove('drag-over'));
});

// ═══════════════════════════════════════════════════════════════════════════════
// REDIMENSIONNEMENT — Ajustement de la taille des widgets (grid CSS)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Calcule le nouveau span de colonnes/lignes en fonction du déplacement de la souris.
 * La grille CSS est basée sur 12 colonnes et des lignes de ~110px.
 * Contraintes : min 3 colonnes, max 12 colonnes ; min 2 lignes, max 10 lignes.
 */
document.addEventListener('mousemove', function(e) {
    if (!isResizing || !resizeSlot) return;
    e.preventDefault();

    let dx = e.clientX - startX;
    let dy = e.clientY - startY;

    // En mode layout gauche, le handle est à gauche → inverser la direction
    const isReversed = document.querySelector('.workspace').classList.contains('layout-gauche');
    if (isReversed) dx = -dx;

    let colWidth = containerWidth / 12; // Largeur d'une colonne en pixels
    let rowHeight = parseFloat(getComputedStyle(resizeSlot.parentNode).gridAutoRows) + 10; // Une ligne et son espacement

    let colsToAdd = Math.round(dx / colWidth);
    let rowsToAdd = Math.round(dy / rowHeight);

    let newCols = Math.max(3, Math.min(12, startCols + colsToAdd));
    let newRows = Math.max(2, Math.min(10, startRows + rowsToAdd));

    resizeSlot.style.gridColumn = `span ${newCols}`;
    resizeSlot.style.gridRow    = `span ${newRows}`;
});

/** Fin du redimensionnement : réactive les iFrames et sauvegarde le layout. */
document.addEventListener('mouseup', function() {
    if (isResizing) {
        isResizing = false;
        if (resizeSlot) {
            resizeSlot.style.transition = '';
            resizeSlot.classList.remove('resizing');
            resizeSlot = null;
        }
        document.querySelectorAll('iframe').forEach(ifr => ifr.style.pointerEvents = 'auto');
        saveLayout();
    }
});

// ═══════════════════════════════════════════════════════════════════════════════
// PERSISTANCE DU LAYOUT — localStorage
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Sauvegarde la position et la taille de tous les widgets dans localStorage.
 * Clé : "mosaic_layout_<currentUserId>" (un layout par utilisateur)
 *
 * Données sauvegardées par widget :
 *   - id      : identifiant du .drop-slot (ex: "slot-scan")
 *   - parentId: conteneur parent (mosaic-employe, mosaic-gerant-p1, etc.)
 *   - order   : ordre CSS flex
 *   - colSpan : CSS grid-column (ex: "span 6")
 *   - rowSpan : CSS grid-row (ex: "span 4")
 */
function saveLayout() {
    const layout = [];
    document.querySelectorAll('.drop-slot').forEach(slot => {
        layout.push({
            id:       slot.id,
            parentId: slot.parentNode.id,
            order:    slot.style.order || 0,
            colSpan:  slot.style.gridColumn    || slot.style.gridColumnEnd || 'span 6',
            rowSpan:  slot.style.gridRow       || slot.style.gridRowEnd    || 'span 4'
        });
    });
    localStorage.setItem(`mosaic_layout_${currentUserId}`, JSON.stringify(layout));
}

/**
 * Restaure le layout depuis localStorage au chargement de la page.
 * Gère le cas d'un layout corrompu (tous les ordres à 0) en ignorant les ordres.
 * Déplace les widgets dans le bon conteneur parent si nécessaire (cross-pages gérant).
 */
function loadLayout() {
    const saved = localStorage.getItem(`mosaic_layout_${currentUserId}`);

    // Initialisation des ordres par défaut (index DOM)
    document.querySelectorAll('.drop-slot').forEach((slot, index) => slot.style.order = index);

    if (saved) {
        try {
            const layout = JSON.parse(saved);

            // Détection d'un layout corrompu : tous les ordres à 0 = non initialisés
            const isCorrupted = layout.every(item => item.order == 0);

            layout.forEach(item => {
                const slot = document.getElementById(item.id);
                if (slot) {
                    if (!isCorrupted) slot.style.order = item.order;

                    // Restaure les dimensions (seulement si au format "span N")
                    if (item.colSpan && item.colSpan.includes('span')) {
                        slot.style.gridColumn = item.colSpan;
                    }
                    if (item.rowSpan && item.rowSpan.includes('span')) {
                        slot.style.gridRow = item.rowSpan;
                    }

                    // Déplace le widget dans le bon conteneur parent si nécessaire
                    if (item.parentId && slot.parentNode.id !== item.parentId) {
                        const targetParent = document.getElementById(item.parentId);
                        if (targetParent) targetParent.appendChild(slot);
                    }
                }
            });
        } catch (e) {
            console.error("Erreur de chargement du layout", e);
            // Layout invalide : on conserve l'ordre par défaut (déjà défini ci-dessus)
        }
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// LECTEUR DE CODES-BARRES
// ═══════════════════════════════════════════════════════════════════════════════

let produits = [];

function chargerProduits() {
    lire('catalogue', 'produits').then((reponse) => {
        produits = reponse.produits;
        searchProductHW();
    }).catch(afficherAlerte);
}

/** Chaque article de l'étagère se « scanne » d'un clic : la caisse reçoit son code. */
window.searchProductHW = function() {
    const recherche = elt('hw-search').value.toLowerCase();
    elt('hw-shelf').replaceChildren(...produits
        .filter((p) => p.libelle.toLowerCase().includes(recherche) || p.code.includes(recherche))
        .map((p) => {
            const div = document.createElement('div');
            div.className = 'shelf-item';
            div.innerHTML = `
                <div style="font-size:1.5em">${echapper(p.emoji || '📦')}</div>
                <div>${echapper(p.libelle)}</div>
                <div style="font-size:0.75em; color:#7f8c8d; margin-top:3px; font-family:monospace;">${echapper(p.code)}</div>`;
            div.onclick = () => {
                eclairerLaser();
                diffuser('scanner', { code: p.code });
            };
            return div;
        }));
};

function eclairerLaser() {
    const { style } = document.querySelector('.laser');
    Object.assign(style, { background: '#0f0', boxShadow: '0 0 10px #0f0' });
    setTimeout(() => Object.assign(style, { background: 'red', boxShadow: '0 0 10px red' }), 300);
}

// ═══════════════════════════════════════════════════════════════════════════════
// TERMINAL DE PAIEMENT
// ═══════════════════════════════════════════════════════════════════════════════

/* Un module demande un paiement par le message « payer ». Le terminal lui répond « paiement_ok » ou « paiement_refuse ». */

let paiement   = null;  // { moyen: 'cb' | 'cce', montant, demandeur }, ou null quand le terminal est en veille
let codeSaisi  = '';
let carteLue   = null;  // 'cb', ou le numéro de la carte cliente
let occupe     = false; // Le serveur vérifie, ou l'écran annonce un résultat

ecouter({
    payer({ moyen, montant, demandeur }) {
        paiement = { moyen, montant, demandeur };
        lireCarte(null);
        occupe = false;
        elt('hw-tpe-container').classList.remove('tpe-inactive');
        ecranTpe(`À PAYER : ${euros(montant)}\n${moyen === 'cb' ? 'INSÉREZ LA CB' : 'SCANNEZ LA CCE'}`);
    },
    catalogue_modifie: chargerProduits,
});

function ecranTpe(message) {
    elt('hw-tpe-screen').innerText = message;
}

function demanderCode() {
    codeSaisi = '';
    occupe = false;
    ecranTpe('CODE :\n');
}

function lireCarte(carte) {
    carteLue = carte;
    codeSaisi = '';
    elt('btn-hw-cb').innerText = carte === 'cb' ? 'Retirer CB' : '💳 Insérer CB';
    elt('btn-hw-cb').style.background = carte === 'cb' ? '#e74c3c' : '#3498db';
}

window.hwInsertCB = function() {
    if (paiement?.moyen !== 'cb' || occupe) return;
    if (carteLue) {
        terminerPaiement('ANNULÉ', 'Carte retirée.');
    } else {
        lireCarte('cb');
        demanderCode();
    }
};

window.hwScanCCE = async function() {
    if (paiement?.moyen !== 'cce' || occupe) return;
    const numero = prompt('Numéro de la carte cliente :')?.trim();
    if (!numero) return;
    try {
        const { sans_code: sansCode } = await lire('cartes', 'etat', { carte: numero });
        if (sansCode) {
            ecranTpe('CARTE SANS CODE\nÀ CRÉER AU TPE');
            return;
        }
        lireCarte(numero);
        demanderCode();
    } catch (erreur) {
        ecranTpe(`${ecranRefus(erreur)}\nSCANNEZ LA CCE`);
    }
};

window.hwTpePress = function(chiffre) {
    if (!carteLue || occupe || codeSaisi.length === 4) return;
    codeSaisi += chiffre;
    ecranTpe('CODE :\n' + '*'.repeat(codeSaisi.length));
};

window.hwTpeCancel = function() {
    if (paiement && !occupe) terminerPaiement('ANNULÉ', 'Paiement annulé.');
};

window.hwTpeValidate = async function() {
    if (!carteLue || occupe || codeSaisi.length !== 4) return;
    occupe = true;
    ecranTpe('VÉRIFICATION...');
    const { moyen, montant } = paiement;
    try {
        await (moyen === 'cb'
            ? faire('banque', 'payer', { code: codeSaisi, montant })
            : faire('cartes', 'autoriser', { code: codeSaisi, montant, carte: carteLue }));
        terminerPaiement('PAIEMENT ACCEPTÉ');
    } catch (erreur) {
        if (erreur.motif === 'code') {
            ecranTpe('CODE FAUX');
            setTimeout(demanderCode, 1500);
        } else {
            terminerPaiement(ecranRefus(erreur), erreur.message);
        }
    }
};

/** Annonce le résultat au module qui a demandé le paiement, puis remet le terminal en veille. */
function terminerPaiement(ecran, refus = null) {
    const { demandeur, moyen } = paiement;
    occupe = true;
    ecranTpe(ecran);
    setTimeout(() => {
        paiement = null;
        lireCarte(null);
        elt('hw-tpe-container').classList.add('tpe-inactive');
        ecranTpe('EN ATTENTE...');
        diffuser(refus ? 'paiement_refuse' : 'paiement_ok', { demandeur, moyen, message: refus });
    }, 1500);
}

// ═══════════════════════════════════════════════════════════════════════════════
// DÉCONNEXION
// ═══════════════════════════════════════════════════════════════════════════════

window.confirmLogout = () => ouvrir('modal-logout');
window.closeLogout = () => fermer('modal-logout');

// ═══════════════════════════════════════════════════════════════════════════════
// GESTION DES VUES — Bascule Employé / Gérant
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Affiche la mosaïque correspondant au rôle sélectionné.
 * Sauvegarde la vue active dans localStorage.
 *
 * @param {string} role - "employe" ou "gerant"
 */
window.switchRoleView = function(role) {
    const mosaicEmploye = document.getElementById('mosaic-employe');
    const gerantWrapper = document.getElementById('gerant-wrapper');
    const switcherPage  = document.getElementById('switcher-page');
    const btnEmploye    = document.getElementById('btn-view-employe');
    const btnGerant     = document.getElementById('btn-view-gerant');

    if (role === 'gerant') {
        if (mosaicEmploye) mosaicEmploye.classList.add('hidden-mosaic');
        if (gerantWrapper) gerantWrapper.classList.remove('hidden-mosaic');
        if (switcherPage)  switcherPage.classList.remove('hidden');  // Affiche le switcher de pages
        if (btnEmploye)    btnEmploye.classList.remove('active');
        if (btnGerant)     btnGerant.classList.add('active');
    } else {
        if (gerantWrapper) gerantWrapper.classList.add('hidden-mosaic');
        if (switcherPage)  switcherPage.classList.add('hidden');     // Cache le switcher de pages
        if (mosaicEmploye) mosaicEmploye.classList.remove('hidden-mosaic');
        if (btnGerant)     btnGerant.classList.remove('active');
        if (btnEmploye)    btnEmploye.classList.add('active');
    }

    localStorage.setItem(`activeView_${currentUserId}`, role);
};

// ═══════════════════════════════════════════════════════════════════════════════
// LIVRAISONS ET ALERTES
// ═══════════════════════════════════════════════════════════════════════════════

/** Range les livraisons du jour et commande pour les cuves presque vides. Chaque commande passée donne une alerte. */
function verifierLivraisons() {
    faire('livraisons', 'avancer')
        .then(({ alertes }) => alertes.forEach((message) => afficherAlerte({ message })))
        .catch(afficherAlerte)
        .finally(chargerProduits);
}

function afficherAlerte({ message }) {
    const alerte = document.createElement('div');
    alerte.className = 'auto-reappro-alert';
    alerte.innerHTML = `<span>${echapper(message)}</span><button class="close-btn">&times;</button>`;
    alerte.querySelector('button').onclick = () => alerte.remove();
    elt('alert-container').append(alerte);
}
