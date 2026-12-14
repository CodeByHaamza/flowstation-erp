/**
 * code/views/interne/gerant/cce_parametres/cce_parametres_logic.js
 * Module gérant — Paramètres des bonus CCE
 *
 * Ce module permet au gérant de configurer le système de points bonus
 * appliqués lors du rechargement des cartes CCE :
 *
 * Fonctionnalités :
 *   - Consultation des paliers de bonus actifs (table BonusCCE)
 *   - Ajout d'un nouveau palier (tranche en € → points bonus)
 *   - Suppression d'un palier (déplacé dans la corbeille DeleteBonusCCE via trigger MySQL)
 *   - Restauration de paliers depuis la corbeille
 *   - Configuration du montant minimum de rechargement (min_cce.txt)
 *
 * Fonctionnement des bonus :
 *   Lors d'un rechargement, on cherche le palier le plus élevé ≤ montant rechargé.
 *   Ex: paliers [50€→5pts, 100€→15pts], rechargement de 75€ → bonus de 5pts.
 *
 * La corbeille (DeleteBonusCCE) est gérée par un trigger MySQL sur la table BonusCCE :
 *   - DELETE FROM BonusCCE → enregistrement automatique dans DeleteBonusCCE
 *   - Les paliers dans DeleteBonusCCE peuvent être restaurés manuellement
 *
 * API utilisée :
 *   gerant_tarifs.php?action=get_all           → Récupère les paliers BonusCCE
 *   gerant_tarifs.php (POST add_bonus_cce)     → Ajoute un palier
 *   gerant_tarifs.php (POST delete_bonus_cce)  → Supprime un palier
 *   gerant_tarifs.php (POST set_min_cce)       → Modifie le montant minimum
 *   cce.php?action=get_deleted_bonuses         → Liste la corbeille
 *   cce.php?action=cleanup_deleted_bonuses     → Nettoie la corbeille après restauration
 *
 * État du module :
 *   bonusData        — Cache des paliers actifs
 *   deletedBonusData — Cache des paliers dans la corbeille
 */

// ─── ÉTAT DU MODULE ───────────────────────────────────────────────────────────
let bonusData        = []; // Paliers bonus actifs (BonusCCE)
let deletedBonusData = []; // Paliers supprimés récupérables (DeleteBonusCCE)

document.addEventListener('DOMContentLoaded', () => {
    loadData();              // Charge les paliers actifs et le min CCE
    loadDeletedBonusData();  // Charge la corbeille au démarrage
});

function loadData() {
    fetch('../../../../api/gerant_tarifs.php?action=get_all')
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                bonusData = data.data.bonus;
                renderCCE();
                document.getElementById('min-crediter').value = data.data.min_cce || 10;
            }
        });
}

function loadDeletedBonusData() {
    fetch('../../../../api/cce.php?action=get_deleted_bonuses')
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                deletedBonusData = data.data;
                updateRecoverButton();
            }
        });
}

function updateRecoverButton() {
    const btn = document.getElementById('btn-recover-bonus');
    if (btn) {
        if (deletedBonusData.length > 0) {
            btn.disabled = false;
            btn.innerText = `Récupérer Bonus (${deletedBonusData.length})`;
            btn.style.opacity = "1";
            btn.style.cursor = "pointer";
        } else {
            btn.disabled = true;
            btn.innerText = `Récupérer Bonus`;
            btn.style.opacity = "0.5";
            btn.style.cursor = "not-allowed";
            document.getElementById('modal-recover').classList.add('hidden');
        }
    }
}

function renderCCE() {
    const list = document.getElementById('list-bonus');
    list.innerHTML = '';
    bonusData.forEach((b, index) => {
        const div = document.createElement('div');
        div.className = 'bonus-row';
        div.innerHTML = `
            <span>Tranche ${index + 1} :</span>
            <input type="number" class="t-tranche" value="${b.tranche}" placeholder="€">
            <span>Bonus :</span>
            <input type="number" class="t-bonus" value="${b.bonus}" placeholder="Pts">
            <button class="btn-del-bonus" onclick="removeBonusRow(this)">X</button>
        `;
        list.appendChild(div);
    });
}

function addBonusRow() {
    bonusData.push({ tranche: '', bonus: '' });
    renderCCE();
    const list = document.getElementById('list-bonus');
    list.scrollTop = list.scrollHeight;
}

let rowToRemove = null;

function removeBonusRow(btn) {
    rowToRemove = btn.parentElement;
    document.getElementById('modal-confirm-tranche').classList.remove('hidden');
}

function confirmRemoveTranche() {
    if (rowToRemove) rowToRemove.remove();
    rowToRemove = null;
    document.getElementById('modal-confirm-tranche').classList.add('hidden');
}

function cancelRemoveTranche() {
    rowToRemove = null;
    document.getElementById('modal-confirm-tranche').classList.add('hidden');
}

// LOGIQUE DE RECUPERATION
function openRecoverModal() {
    const list = document.getElementById('list-deleted-bonus');
    list.innerHTML = '';
    if (deletedBonusData.length === 0) {
        list.innerHTML = '<p style="text-align:center; color:#7f8c8d;">Aucun bonus à récupérer.</p>';
    } else {
        deletedBonusData.forEach((b, index) => {
            const div = document.createElement('div');
            div.style.display = 'flex';
            div.style.justifyContent = 'space-between';
            div.style.alignItems = 'center';
            div.style.padding = '10px';
            div.style.borderBottom = '1px solid #eee';
            
            div.innerHTML = `
                <span style="color:#2c3e50;">Tranche: <b>${b.tranche} €</b> - Bonus: <b>${b.bonus} Pts</b></span>
                <button onclick="recoverBonus(${index})" style="background:#2ecc71; color:white; border:none; padding:5px 12px; border-radius:5px; cursor:pointer; font-weight:bold; font-size:1.1em;">+</button>
            `;
            list.appendChild(div);
        });
    }
    document.getElementById('modal-recover').classList.remove('hidden');
}

function recoverBonus(index) {
    const b = deletedBonusData[index];
    
    // Vérifier si la tranche existe déjà dans le tableau actif (évite les doublons)
    // On doit vérifier à la fois dans `bonusData` et dans les inputs actuellement saisis
    const currentInputs = document.querySelectorAll('.t-tranche');
    let exists = false;
    currentInputs.forEach(input => {
        if (input.value == b.tranche) exists = true;
    });

    if (exists) {
        document.getElementById('modal-recover').classList.add('hidden');
        showError("Cette tranche est déjà présente dans votre liste !");
        return;
    }
    
    // Ajoute à la liste active
    bonusData.push({ tranche: b.tranche, bonus: b.bonus });
    // Retire de la liste supprimée
    deletedBonusData.splice(index, 1);
    
    renderCCE();
    updateRecoverButton();
    openRecoverModal(); // Rafraîchit la pop-up
}

function closeModals() { document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden')); }
function showError(msg) { document.getElementById('error-msg').innerText = msg; document.getElementById('modal-error').classList.remove('hidden'); }
function showSuccess(msg) { document.getElementById('success-msg').innerText = msg; document.getElementById('modal-success').classList.remove('hidden'); loadData(); }

function saveMinCrediter() {
    const val = parseFloat(document.getElementById('min-crediter').value);
    if (isNaN(val) || val <= 0) {
        showError("Valeur interdite !");
    } else {
        const formData = new FormData();
        formData.append('action', 'update_min_cce');
        formData.append('val', val);

        fetch('../../../../api/gerant_tarifs.php', { method: 'POST', body: formData })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') showSuccess("Minimum mis à jour pour toute la station !");
                else showError("Erreur serveur.");
            });
    }
}

function saveBonus() {
    const rows = document.querySelectorAll('.bonus-row'); let tranches = [];
    rows.forEach(row => {
        const t = row.querySelector('.t-tranche').value; const b = row.querySelector('.t-bonus').value;
        if (t && b) tranches.push({ tranche: t, bonus: b });
    });
    const formData = new FormData(); 
    formData.append('action', 'update_bonus'); 
    formData.append('tranches', JSON.stringify(tranches));
    fetch('../../../../api/gerant_tarifs.php', { method: 'POST', body: formData })
        .then(res => res.json())
        .then(data => { 
            if (data.status === 'success') {
                // Dès que c'est enregistré, on demande à cce.php de nettoyer DeleteBonusCCE
                fetch('../../../../api/cce.php?action=cleanup_deleted_bonuses')
                .then(() => {
                    showSuccess("Bonus enregistrés avec succès !"); 
                    loadDeletedBonusData(); // Rafraîchit le bouton de récupération
                });
            }
            else showError("Erreur lors de la sauvegarde."); 
        });
}