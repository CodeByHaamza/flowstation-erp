<?php session_start(); ?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Module Scan</title>
    <link rel="stylesheet" href="scan_style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        /* BOUTONS VERTICAUX */
        .payment-zone { 
            display: flex; flex-direction: column; gap: 10px; 
            width: 100%; margin-top: auto; padding-top: 15px; border-top: 2px dashed #bdc3c7;
        }
        .btn-pay { 
            width: 100%; padding: 12px; border: none; border-radius: 8px; 
            font-weight: bold; color: white; cursor: pointer; font-size: 1.1em; 
            transition: all 0.3s ease; display: flex; align-items: center; justify-content: center; gap: 10px;
        }
        .btn-pay:disabled { opacity: 0.4; cursor: not-allowed; filter: grayscale(100%); }
        .btn-pay.cb { background: #3498db; }
        .btn-pay.cce { background: #f39c12; }
        .btn-pay.cash { background: #27ae60; }
        .btn-pay.mixte { background: #8e44ad; }
    </style>
</head>
<body style="background: transparent; height: 100vh; margin: 0; padding: 10px; box-sizing: border-box;">

    <div class="caisse-interface">
        
        <div class="main-content">
            <div class="panier-container">
                <div style="background: #2c3e50; color: white; padding: 8px 10px; display: flex; justify-content: space-between; align-items: center; font-weight: bold;">
                    <span>Panier en cours</span>
                    <button id="btn-historique" onclick="ouvrirHistorique()" title="Voir les articles supprimés" style="background:none; border:none; color:#bdc3c7; cursor:pointer; font-size:1.1em;">
                        <i class="fas fa-history"></i> Historique
                    </button>
                </div>

                <div class="panier-header">
                    <span class="col-name">Article</span>
                    <span class="col-price">Prix</span>
                    <span class="col-check">Sel.</span>
                    <span class="col-qty">Qté</span>
                    <span class="col-del"></span>
                </div>
                
                <div id="panier-list" class="panier-body"></div>
            </div>

            <div class="actions-container">
                <button id="btn-manual-code" class="btn-maquette blue"><i class="fas fa-keyboard"></i> Code Manuel</button>
                <button id="btn-fuel" class="btn-maquette orange" onclick="openFuelModal()"><i class="fas fa-charging-station"></i> Ajout Énergie</button>
                <div class="spacer"></div>
                
                <div class="payment-zone">
                    <button id="btn-pay-cb" class="btn-pay cb" disabled onclick="initiatePayment('CB')"><i class="fas fa-credit-card"></i> Paiement CB</button>
                    <button id="btn-pay-cce" class="btn-pay cce" disabled onclick="initiatePayment('CCE')"><i class="fas fa-gas-pump"></i> Paiement CCE</button>
                    <button id="btn-pay-cash" class="btn-pay cash" disabled onclick="initiatePayment('CASH')"><i class="fas fa-coins"></i> Paiement Espèces</button>
                    <button id="btn-pay-mixte" class="btn-pay mixte" disabled onclick="openSplitModal()"><i class="fas fa-sliders-h"></i> Paiement Mixte</button>
                </div>
            </div>
        </div>

        <div class="footer-caisse">
            <div class="total-box"><span class="lbl">TOTAL :</span><span id="total-display" class="val">0.00€</span></div>
            <button id="btn-new-basket" class="btn-maquette red btn-bottom"><i class="fas fa-trash"></i> Vider</button>
        </div>
    </div>

    <div id="modal-input" class="modal hidden">
        <div class="modal-content input-style">
            <div class="modal-header-blue">Code Produit <button class="close-x" onclick="closeModal('modal-input')">×</button></div>
            <div class="modal-body-blue">
                <input type="text" id="manual-code-input" placeholder="____" autocomplete="off">
                <button class="btn-validate" onclick="validateManual()"><i class="fas fa-check"></i></button>
            </div>
        </div>
    </div>

    <div id="modal-fuel" class="modal hidden">
        <div class="modal-content fuel-modal-style">
            <div class="modal-header-orange">⛽ Pompe / Borne <button class="close-x" onclick="closeModal('modal-fuel')">×</button></div>
            <div class="fuel-body">
                <div class="fuel-form" style="width:100%;">
                    <label>Type d'énergie</label>
                    <select id="fuel-type" class="fuel-select" onchange="updateFuelParams()">
                        <option>Chargement...</option>
                    </select>
                    <div id="fuel-min-livrable-info" style="display:none; background:#fff3cd; border:1px solid #ffc107; border-radius:5px; padding:8px 12px; font-size:0.9em; color:#856404; margin-top:5px;">
                        <i class="fas fa-info-circle"></i> Minimum livrable : <strong id="fuel-min-livrable-val">--</strong>
                    </div>
                    <label style="margin-top:10px;">Montant Total (€)</label>
                    <input type="number" id="fuel-amount" placeholder="0.00" class="big-input">
                    <button class="btn-validate btn-orange-full" onclick="validateFuel()">VALIDER <i class="fas fa-check"></i></button>
                    <div id="fuel-error-msg" style="display:none; color:#c0392b; font-weight:bold; margin-top:8px; font-size:0.9em;"></div>
                </div>
            </div>
        </div>
    </div>

    <div id="modal-cash" class="modal hidden">
        <div class="modal-content input-style" style="width: 400px; max-width: 90%;">
            <div style="background: #27ae60; color: white; padding: 15px; font-weight: bold; display: flex; justify-content: space-between; font-size: 1.2em; border-radius: 8px 8px 0 0;">
                <i class="fas fa-coins"></i> Paiement Espèces 
                <button class="close-x" style="background:none; border:none; color:white; cursor:pointer; font-size: 1.2em;" onclick="closeModal('modal-cash')">×</button>
            </div>
            <div class="modal-body" style="padding: 20px; background: #fff; border-radius: 0 0 8px 8px; text-align: left;">
                <div style="font-size: 1.3em; margin-bottom: 15px; text-align: center;">
                    Total à payer : <strong id="cash-total-display" style="color: #2c3e50;">0.00 €</strong>
                </div>
                
                <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
                    <label style="font-weight: bold; color: #7f8c8d;">Montant donné par le client (€) :</label>
                    <input type="number" id="input-montant-donne" step="0.01" min="0" placeholder="Ex: 50.00" style="padding: 12px; font-size: 1.5em; border: 2px solid #bdc3c7; border-radius: 5px; text-align: right; font-family: monospace;">
                    <button style="background: #3498db; color: white; padding: 12px; border: none; border-radius: 5px; font-weight: bold; cursor: pointer; font-size: 1em;" onclick="calculerRendu()">
                        Calculer le Rendu
                    </button>
                </div>

                <div id="rendu-details" style="background: #fdfdfd; border: 1px solid #ddd; border-radius: 5px; padding: 15px; min-height: 80px; margin-bottom: 20px;">
                </div>

                <button id="btn-valider-especes" disabled style="width: 100%; padding: 15px; font-size: 1.1em; font-weight: bold; background: #27ae60; color: white; border: none; border-radius: 5px; cursor: pointer; transition: 0.3s;" onclick="validerPaiementEspeces()">
                    VALIDER L'ENCAISSEMENT
                </button>
            </div>
        </div>
    </div>

    <div id="modal-print" class="modal hidden">
        <div class="modal-content input-style" style="text-align: center; max-width: 400px; width: 90vw;">
            <div style="background: #34495e; color: white; padding: 20px; font-weight: bold; border-radius: 8px 8px 0 0; font-size: 1.5em;">
                <i class="fas fa-print"></i> Imprimer le reçu ?
            </div>
            <div class="modal-body" style="padding: 30px; background: #fff; border-radius: 0 0 8px 8px;">
                <div style="display: flex; gap: 20px; justify-content: center;">
                    <button style="flex: 1; padding: 15px; font-size: 1.2em; background: #3498db; color: white; border: none; border-radius: 5px; cursor: pointer;" onclick="lancerSequenceImpression()">OUI</button>
                    <button style="flex: 1; padding: 15px; font-size: 1.2em; background: #95a5a6; color: white; border: none; border-radius: 5px; cursor: pointer;" onclick="finTransaction()">NON</button>
                </div>
            </div>
        </div>
    </div>

    <div id="receipt-anim-container" class="receipt-container hidden">
        <div class="receipt-paper-anim" id="printable-area">
            <div class="r-logo">STATION 4E</div>
            <div class="r-header">Ticket Caisse<br><span id="r-date"></span></div>
            <div class="r-dashed">----------------</div>
            <div id="r-items"></div>
            <div class="r-dashed">----------------</div>
            <div class="r-total">TOTAL: <span id="r-total"></span></div>
            <div class="r-mode">Mode: <span id="r-mode"></span></div>
            <div class="r-footer">Merci et à bientôt !</div>
            <div class="r-barcode">||| |||| || |||||</div>
        </div>
    </div>

    <div id="modal-confirm-del-panier" class="modal-overlay hidden" style="
        position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.6); 
        z-index: 99999; display: none; align-items: center; justify-content: center; backdrop-filter: blur(3px);">
        <div class="modal-box" style="
            text-align: center; width: 90%; max-width: 400px; padding: 30px; border: 4px solid #c0392b; 
            border-radius: 15px; background: white; box-shadow: 0 10px 25px rgba(0,0,0,0.3);
            transform: scale(0.9); transition: transform 0.3s ease;">
            
            <i class="fas fa-trash-alt" style="font-size: 3em; color: #c0392b; margin-bottom: 15px;"></i>
            <h3 style="margin-top: 0; color: #2c3e50; font-size: 1.5em;">Retirer l'article ?</h3>
            <p style="color: #7f8c8d; font-size: 1.1em; margin-bottom: 25px;">Cet article sera retiré du panier en cours.</p>
            <div style="display:flex; gap:15px; justify-content:center;">
                <button onclick="confirmRemoveItem()" style="background: #c0392b; color: white; padding: 12px 35px; border:none; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 1.1em; transition: background 0.2s;">OUI</button>
                <button onclick="cancelRemoveItem()" style="background: #95a5a6; color: white; padding: 12px 35px; border:none; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 1.1em; transition: background 0.2s;">NON</button>
            </div>
        </div>
    </div>

    <div id="modal-split" class="modal hidden">
        <div class="modal-content" style="width:430px; max-width:95%; border-radius:10px; border-top:5px solid #8e44ad; text-align:left;">
            <div style="background:#8e44ad; color:white; padding:14px 18px; font-weight:bold; font-size:1.1em; display:flex; justify-content:space-between; align-items:center; border-radius:5px 5px 0 0;">
                <span><i class="fas fa-sliders-h"></i> Paiement Mixte</span>
                <button class="close-x" style="position:static;" onclick="closeSplitModal()">×</button>
            </div>
            <div style="padding:20px; background:#fff; border-radius:0 0 10px 10px;">
                <div style="text-align:center; font-size:1.25em; margin-bottom:18px; color:#2c3e50;">
                    Total à répartir : <strong id="split-total-display">0.00 €</strong>
                </div>

                <div id="split-row-cce" style="display:none; align-items:center; gap:8px; margin-bottom:6px;">
                    <span style="width:130px; font-weight:bold; color:#f39c12; font-size:0.9em;"><i class="fas fa-gas-pump"></i> CCE (carburant) :</span>
                    <input type="number" id="split-cce" value="0" min="0" step="0.01" style="flex:1; padding:8px; border:2px solid #f39c12; border-radius:5px; font-size:1em;" oninput="updateSplitRemainder()">
                    <span style="color:#7f8c8d; font-size:0.9em;">€</span>
                    <button onclick="setSplitRemainder('cce')" style="padding:5px 8px; background:#f39c12; color:white; border:none; border-radius:4px; cursor:pointer; font-size:0.8em;">Reste</button>
                </div>
                
                <div id="split-cce-info" style="display:none; background:#fff8e1; border-left:3px solid #f39c12; padding:5px 10px; font-size:0.82em; color:#856404; margin-bottom:10px; border-radius:3px;">
                    <i class="fas fa-info-circle"></i> La part CCE sera débitée via le TPE en premier.
                </div>

                <div style="display:flex; align-items:center; gap:8px; margin-bottom:10px;">
                    <span style="width:130px; font-weight:bold; color:#3498db; font-size:0.9em;"><i class="fas fa-credit-card"></i> CB :</span>
                    <input type="number" id="split-cb" value="0" min="0" step="0.01" style="flex:1; padding:8px; border:2px solid #3498db; border-radius:5px; font-size:1em;" oninput="updateSplitRemainder()">
                    <span style="color:#7f8c8d; font-size:0.9em;">€</span>
                    <button onclick="setSplitRemainder('cb')" style="padding:5px 8px; background:#3498db; color:white; border:none; border-radius:4px; cursor:pointer; font-size:0.8em;">Reste</button>
                </div>

                <div style="display:flex; align-items:center; gap:8px; margin-bottom:14px;">
                    <span style="width:130px; font-weight:bold; color:#27ae60; font-size:0.9em;"><i class="fas fa-coins"></i> Espèces :</span>
                    <input type="number" id="split-especes" value="0" min="0" step="0.01" style="flex:1; padding:8px; border:2px solid #27ae60; border-radius:5px; font-size:1em;" oninput="updateSplitRemainder()">
                    <span style="color:#7f8c8d; font-size:0.9em;">€</span>
                    <button onclick="setSplitRemainder('especes')" style="padding:5px 8px; background:#27ae60; color:white; border:none; border-radius:4px; cursor:pointer; font-size:0.8em;">Reste</button>
                </div>

                <div style="text-align:center; font-size:0.95em; margin-bottom:14px; color:#7f8c8d;">
                    Reste à allouer : <strong id="split-remainder" style="color:#2c3e50;">0.00 €</strong>
                </div>

                <div id="split-error" style="display:none; color:#c0392b; font-weight:bold; text-align:center; margin-bottom:10px; font-size:0.9em;"></div>

                <button id="btn-valider-split" onclick="validateSplitPayment()" disabled style="width:100%; padding:13px; background:#95a5a6; color:white; border:none; border-radius:6px; font-weight:bold; cursor:not-allowed; font-size:1em; transition:background 0.2s;">
                    <i class="fas fa-check-double"></i> LANCER LE PAIEMENT MIXTE
                </button>
            </div>
        </div>
    </div>

    <div id="modal-historique" class="modal hidden">
        <div class="modal-content input-style" style="width: 400px;">
            <div class="modal-header-blue" style="background: #7f8c8d;">
                <i class="fas fa-trash-restore"></i> Produits retirés
                <button class="close-x" onclick="fermerHistorique()">×</button>
            </div>
            <div class="modal-body" style="padding: 15px; background: #fff; text-align: left; max-height: 300px; overflow-y: auto;">
                <div id="liste-historique">
                    </div>
            </div>
        </div>
    </div>

    <script src="scan_logic.js"></script>
</body>
</html>