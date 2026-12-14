<?php session_start(); ?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Station 4E - Caisse</title>
    <link rel="stylesheet" href="caisse_style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>

    <div class="top-bar">
        <button onclick="window.location.href='../scan/scan.php'" class="btn-retour"><i class="fas fa-arrow-left"></i> Retour Scan</button>
        <span class="step-indicator" id="step-title">En cours...</span>
    </div>

    <div class="caisse-interface">

        <div id="view-m2" class="view hidden">
            <div class="m2-layout">
                <div class="monitor-panel">
                    <div class="basket-section"><div class="section-label">Détails Panier</div><div id="m2-basket-list" class="basket-list-scroll"></div></div>
                    <div class="amount-row"><span>PRIX :</span><span id="m2-total">0.00€</span></div>
                    <div class="payment-feed"><div class="section-label">Versements :</div><div id="payment-list-container" class="feed-content"></div></div>
                    <div class="result-box" id="bg-result"><span>MONNAIE :</span><span id="m2-monnaie">0.00€</span></div>
                </div>
                <div class="keyboard-panel">
                    <div class="keyboard-header"><span class="kb-title">PIÈCES</span></div>
                    <div class="coins-grid">
                        <button class="coin c-red" onclick="addMoney(0.01)">1c</button><button class="coin c-red" onclick="addMoney(0.02)">2c</button><button class="coin c-red" onclick="addMoney(0.05)">5c</button><button class="coin c-yel" onclick="addMoney(0.10)">10c</button>
                        <button class="coin c-yel" onclick="addMoney(0.20)">20c</button><button class="coin c-yel" onclick="addMoney(0.50)">50c</button><button class="coin c-wht" onclick="addMoney(1.00)">1€</button><button class="coin c-wht" onclick="addMoney(2.00)">2€</button>
                    </div>
                    <div class="keyboard-header"><span class="kb-title">BILLETS</span></div>
                    <div class="bills-grid">
                        <img src="../../../../assets/billets/5.jpg" class="bill-btn" onclick="addMoney(5)"> 
                        <img src="../../../../assets/billets/10.png" class="bill-btn" onclick="addMoney(10)"> 
                        <img src="../../../../assets/billets/20.jpg" class="bill-btn" onclick="addMoney(20)"> 
                        <img src="../../../../assets/billets/50.jpg" class="bill-btn" onclick="addMoney(50)"> 
                        <img src="../../../../assets/billets/100.jpg" class="bill-btn" onclick="addMoney(100)">
                    </div>
                    <div class="action-footer"><button class="btn-validate-full" onclick="tryValidateM2()">VALIDER L'ENCAISSEMENT</button></div>
                </div>
            </div>
        </div>

        <div id="view-m4" class="view hidden">
            <div class="recap-grid">
                <div class="recap-card"><h4>Panier</h4><div id="m4-panier" class="recap-list"></div></div>
                <div class="recap-card highlight"><h4>Paiement (<span id="m4-mode"></span>)</h4><div id="m4-paiement" class="recap-list"></div><div class="recap-total-row">Rendu : <span id="m4-rendu"></span></div></div>
            </div>
            <div class="m4-footer">
                <div class="big-total">TOTAL : <span id="m4-total-final"></span></div>
                <button class="btn-save" onclick="goToM5_PrintQuestion()">TERMINER <i class="fas fa-check"></i></button>
            </div>
        </div>

        <div id="view-m3" class="modal-overlay hidden"><div class="modal-box"><div class="icon-warning">!</div><h3 id="m3-title">Erreur</h3><p id="m3-message"></p><button class="btn-ok" onclick="closeM3()">OK</button></div></div>
        <div id="view-m5" class="modal-overlay hidden"><div class="modal-box print-box"><i class="fas fa-print icon-print"></i><h3>Imprimer le reçu ?</h3><div class="modal-actions"><button class="btn-modal-blue" onclick="lancerSequenceImpression()">OUI</button><button class="btn-modal-gray" onclick="finTransaction()">NON</button></div></div></div>
        
        <div id="receipt-anim-container" class="receipt-container hidden">
            <div class="receipt-paper-anim" id="printable-area">
                <div class="r-logo">STATION 4E</div><div class="r-header">Ticket Caisse<br><span id="r-date"></span></div><div class="r-dashed">----------------</div>
                <div id="r-items"></div>
                <div class="r-dashed">----------------</div><div class="r-total">TOTAL: <span id="r-total"></span></div><div class="r-mode">Mode: <span id="r-mode"></span></div><div class="r-footer">Merci et à bientôt !</div><div class="r-barcode">||| |||| || |||||</div>
            </div>
        </div>
    </div> 

    <script src="caisse_logic.js"></script>
</body>
</html>