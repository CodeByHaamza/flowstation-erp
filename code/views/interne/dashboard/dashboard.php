<?php
// code/views/interne/dashboard/dashboard.php
session_start();
if (!isset($_SESSION['user_id'])) { 
    header("Location: ../../../login.php"); 
    exit(); 
}
$nom = isset($_SESSION['user_name']) ? $_SESSION['user_name'] : 'Employé';
$is_gerant = isset($_SESSION['is_gerant']) && $_SESSION['is_gerant'] == 1;
$user_id = $_SESSION['user_id'];
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mosaïque ERP - Station 4E</title>
    <link rel="stylesheet" href="dashboard_style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <script>
        const currentUserId = "<?php echo $user_id; ?>";
    </script>
</head>
<body>
<div id="alert-container" class="alert-container"></div>

    <div class="nav-bar-global">
        <span class="user-badge"><i class="fas fa-user-circle"></i> <?php echo htmlspecialchars($nom); ?></span>
        
        <div class="view-switcher nav-left-center" id="switcher-layout">
            <button id="btn-layout-gauche" class="btn-view" onclick="switchLayoutSide('gauche')"><i class="fas fa-arrow-left"></i> Gauche</button>
            <button id="btn-layout-droite" class="btn-view active" onclick="switchLayoutSide('droite')">Droite <i class="fas fa-arrow-right"></i></button>
        </div>

        <div class="view-switcher nav-center" id="switcher-role">
            <button id="btn-view-employe" class="btn-view active" onclick="switchRoleView('employe')"><i class="fas fa-user-tie"></i> Vue Employé</button>
            <?php if ($is_gerant): ?>
                <button id="btn-view-gerant" class="btn-view" onclick="switchRoleView('gerant')"><i class="fas fa-chart-line"></i> Vue Gérant</button>
            <?php endif; ?>
        </div>

        <?php if ($is_gerant): ?>
        <div class="view-switcher nav-right-center hidden" id="switcher-page">
            <button id="btn-page-1" class="btn-view active" onclick="switchGerantPage(1)">1ère page</button>
            <button id="btn-page-2" class="btn-view" onclick="switchGerantPage(2)">2ème page</button>
        </div>
        <?php endif; ?>

        <button onclick="confirmLogout()" class="btn-logout"><i class="fas fa-power-off"></i> Déconnexion</button>
    </div>

    <div class="workspace">
        
        <div class="mosaic-zone" id="mosaic-employe">
            <div class="drop-slot" id="slot-1" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                <div class="widget" id="widget-scan">
                    <div class="widget-header">
                        <span><i class="fas fa-shopping-basket"></i> Caisse & Scan</span>
                        <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                    </div>
                    <iframe src="../employe/scan/scan.php" id="iframe-scan" name="iframe-scan"></iframe>
                </div>
                <div class="resize-handle"></div>
            </div>

            <div class="drop-slot" id="slot-2" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                <div class="widget" id="widget-cce">
                    <div class="widget-header">
                        <span><i class="fas fa-id-card"></i> Gestion CCE</span>
                        <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                    </div>
                    <iframe src="../employe/gestion_cce/gestion_cce.php" id="iframe-cce" name="iframe-cce"></iframe>
                </div>
                <div class="resize-handle"></div>
            </div>

            <div class="drop-slot" id="slot-3" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                <div class="widget" id="widget-pompes">
                    <div class="widget-header">
                        <span><i class="fas fa-tachometer-alt"></i> Consulter Pompes</span>
                        <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                    </div>
                    <iframe src="../employe/pompes/pompes.php" id="iframe-pompes" name="iframe-pompes"></iframe>
                </div>
                <div class="resize-handle"></div>
            </div>

            <div class="drop-slot" id="slot-4" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                <div class="widget" id="widget-transactions">
                    <div class="widget-header">
                        <span><i class="fas fa-file-invoice-dollar"></i> Transaction quotidienne</span>
                        <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                    </div>
                    <iframe src="../employe/transactions/transactions.php" id="iframe-transactions" name="iframe-transactions"></iframe>
                </div>
                <div class="resize-handle"></div>
            </div>
        </div>

        <?php if ($is_gerant): ?>
        <div class="gerant-pages-wrapper hidden-mosaic" id="gerant-wrapper">
            <div class="gerant-slider" id="gerant-slider">
                
                <div class="mosaic-zone gerant-page" id="mosaic-gerant-p1">
                    
                    <div class="drop-slot" id="slot-m1" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                        <div class="widget" id="widget-m-docs">
                            <div class="widget-header">
                                <span><i class="fas fa-paper-plane"></i> Envoi Documents</span>
                                <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                            </div>
                            <iframe src="../gerant/documents/envoyer.php" id="iframe-envoyer" name="iframe-envoyer"></iframe>
                        </div>
                        <div class="resize-handle"></div>
                    </div>

                    <div class="drop-slot" id="slot-m2" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                        <div class="widget" id="widget-m-tarifs">
                            <div class="widget-header">
                                <span><i class="fas fa-tags"></i> Inventaire & Tarifs</span>
                                <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                            </div>
                            <iframe src="../gerant/tarifs/tarifs.php" id="iframe-tarifs" name="iframe-tarifs"></iframe>
                        </div>
                        <div class="resize-handle"></div>
                    </div>

                    <div class="drop-slot" id="slot-m3" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                        <div class="widget" id="widget-m-reappro">
                            <div class="widget-header">
                                <span><i class="fas fa-truck-loading"></i> Réapprovisionnement</span>
                                <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                            </div>
                            <iframe src="../gerant/reappro/reappro.php" id="iframe-reappro" name="iframe-reappro"></iframe>
                        </div>
                        <div class="resize-handle"></div>
                    </div>

                    <div class="drop-slot" id="slot-m4" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                        <div class="widget" id="widget-m-cce-params">
                            <div class="widget-header">
                                <span><i class="fas fa-id-card"></i> Paramètres CCE</span>
                                <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                            </div>
                            <iframe src="../gerant/cce_parametres/cce_parametres.php" id="iframe-cce-params" name="iframe-cce-params"></iframe>
                        </div>
                        <div class="resize-handle"></div>
                    </div>
                </div>

                <div class="mosaic-zone gerant-page" id="mosaic-gerant-p2">
                    <div class="drop-slot" id="slot-m5" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                        <div class="widget" id="widget-m-incidents">
                            <div class="widget-header">
                                <span><i class="fas fa-exclamation-triangle"></i> Fiches Incidents</span>
                                <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                            </div>
                            <iframe src="../gerant/incidents/incidents.php" id="iframe-incidents" name="iframe-incidents"></iframe>
                        </div>
                        <div class="resize-handle"></div>
                    </div>

                    <div class="drop-slot" id="slot-m6" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                        <div class="widget" id="widget-m-historique">
                            <div class="widget-header">
                                <span><i class="fas fa-envelope-open-text"></i> Historique Mails</span>
                                <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                            </div>
                            <iframe src="../gerant/documents/historique.php" id="iframe-historique" name="iframe-historique"></iframe>
                        </div>
                        <div class="resize-handle"></div>
                    </div>

                    <div class="drop-slot" id="slot-m7" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                        <div class="widget" id="widget-m-bilan">
                            <div class="widget-header">
                                <span><i class="fas fa-clipboard-check"></i> Bilan Qualité</span>
                                <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                            </div>
                            <iframe src="../gerant/bilan_qualite/bilan_qualite.php" id="iframe-bilan" name="iframe-bilan"></iframe>
                        </div>
                        <div class="resize-handle"></div>
                    </div>

                    <div class="drop-slot" id="slot-m8" ondrop="drop(event)" ondragover="allowDrop(event)" ondragenter="dragEnter(event)" ondragleave="dragLeave(event)" ondragstart="drag(event)">
                        <div class="widget" id="widget-m-releves">
                            <div class="widget-header">
                                <span><i class="fas fa-chart-bar"></i> Relevés de Transactions</span>
                                <div class="drag-handle"><i class="fas fa-grip-horizontal"></i></div>
                            </div>
                            <iframe src="../gerant/transactions/transactions.php" id="iframe-releves" name="iframe-releves"></iframe>
                        </div>
                        <div class="resize-handle"></div>
                    </div>
                </div>

            </div>
        </div>
        <?php endif; ?>

        <div class="hardware-zone">
            <h3><i class="fas fa-microchip"></i> MATÉRIEL</h3>
            
            <div class="hw-card">
                <h4>Scanner Infrarouge</h4>
                <div class="scanner-visual" id="hw-scanner">
                    <div class="laser"></div>
                    <div class="scan-status">PRÊT</div>
                </div>
                <input type="text" id="hw-search" placeholder="🔍 Taper un code produit..." onkeyup="searchProductHW()">
                <div class="hw-shelf" id="hw-shelf"></div>
            </div>

            <div class="hw-card tpe-inactive" id="hw-tpe-container">
                <h4>TPE - Paiement</h4>
                <div id="hw-tpe-screen" class="tpe-screen">EN ATTENTE...</div>
                
                <div class="tpe-keypad">
                    <button onclick="hwTpePress(1)">1</button><button onclick="hwTpePress(2)">2</button><button onclick="hwTpePress(3)">3</button>
                    <button onclick="hwTpePress(4)">4</button><button onclick="hwTpePress(5)">5</button><button onclick="hwTpePress(6)">6</button>
                    <button onclick="hwTpePress(7)">7</button><button onclick="hwTpePress(8)">8</button><button onclick="hwTpePress(9)">9</button>
                    <button class="k-red" onclick="hwTpeCancel()">C</button><button onclick="hwTpePress(0)">0</button><button class="k-grn" onclick="hwTpeValidate()">O</button>
                </div>
                
                <div style="display:flex; gap:10px; margin-top:10px;">
                    <button id="btn-hw-cb" onclick="hwInsertCB()" class="btn-hw-action cb-btn">💳 Insérer CB</button>
                    <button id="btn-hw-cce" onclick="hwScanCCE()" class="btn-hw-action cce-btn">⛽ Scan CCE</button>
                </div>
            </div>
            
        </div>
    </div>

    <div id="modal-logout" class="modal-overlay hidden">
        <div class="modal-box">
            <i class="fas fa-sign-out-alt" style="font-size: 4em; color: #e67e22; margin-bottom: 20px;"></i>
            <h2>Se déconnecter ?</h2>
            <div style="display:flex; gap:15px; justify-content:center; margin-top:20px;">
                <a href="../../../logout.php" class="btn-red">OUI</a>
                <button onclick="closeLogout()" class="btn-gray">NON</button>
            </div>
        </div>
    </div>

    <script src="dashboard_logic.js"></script>
</body>
</html>