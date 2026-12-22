#!/usr/bin/env python3
"""Se sert de la station dans un vrai navigateur. Usage : test_navigateur.py http://localhost:8081 [dossier des captures]

Il faut Playwright : pip install playwright && playwright install chromium
"""

import re
import sys
import unittest
import uuid
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

CAPTURES = Path(sys.argv.pop(2)) if len(sys.argv) > 2 else None
BASE = sys.argv.pop(1).rstrip("/") if len(sys.argv) > 1 else "http://localhost:8081"


class Navigateur(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.chrome = cls.playwright.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.chrome.close()
        cls.playwright.stop()

    def setUp(self):
        self.page = self.chrome.new_context(viewport={"width": 1680, "height": 1050}, locale="fr-FR", timezone_id="Europe/Paris").new_page()
        self.page.set_default_timeout(15_000)
        self.page.add_init_script("window.print = () => {}")
        self.erreurs, self.alertes, self.reponse = [], [], "1"
        self.page.on("pageerror", lambda erreur: self.erreurs.append(str(erreur)))
        self.page.on("dialog", self.repondre)
        self.addCleanup(self.page.context.close)

    def tearDown(self):
        self.assertEqual(self.erreurs, [], "erreurs JavaScript")

    def repondre(self, fenetre):
        if fenetre.type == "alert":
            self.alertes.append(fenetre.message)
        fenetre.accept(self.reponse if fenetre.type == "prompt" else None)

    def capturer(self, nom):
        if CAPTURES:
            self.page.screenshot(path=CAPTURES / f"{nom}.png")

    def connecter(self, identifiant="1", mot_de_passe="admin"):
        self.page.goto(f"{BASE}/login.php")
        self.page.fill("[name=identifiant]", identifiant)
        self.page.fill("[name=mot_de_passe]", mot_de_passe)
        self.page.click("button[type=submit]")
        if mot_de_passe != "faux":
            self.page.wait_for_url("**/dashboard.php")  # Tous les modules sont chargés

    def cadre(self, nom):
        return self.page.frame_locator(f"#iframe-{nom}")

    def taper(self, code):
        for chiffre in code:
            self.page.click(f"#hw-tpe-container .tpe-keypad button:text-is('{chiffre}')")
        self.page.click("#hw-tpe-container .k-grn")

    def sans_ticket(self):
        self.cadre("scan").locator("#modal-print button:text('NON')").click()

    # ------------------------------------------------------------------ connexion

    def test_connexion(self):
        self.connecter(mot_de_passe="faux")
        expect(self.page.locator("#erreur")).to_have_text("Identifiant ou mot de passe incorrect.")
        self.connecter()
        expect(self.page.locator(".user-badge")).to_be_visible()
        self.page.click(".btn-logout")
        self.page.click("#modal-logout a")
        self.page.goto(f"{BASE}/views/interne/dashboard/dashboard.php")
        self.assertIn("login.php", self.page.url)

    # ------------------------------------------------------------------ caisse

    def test_vendre_en_especes_et_par_carte(self):
        self.connecter("2", "employe1")
        self.assertEqual(self.page.locator("#btn-view-gerant").count(), 0)
        caisse, ventes = self.cadre("scan"), self.cadre("transactions")
        expect(caisse.locator("#btn-pay-cb")).to_be_disabled()
        self.page.locator(".shelf-item").nth(0).click()
        self.page.locator(".shelf-item").nth(1).click()
        expect(caisse.locator(".product-row")).to_have_count(2)
        expect(caisse.locator("#btn-pay-cce")).to_be_disabled()
        self.capturer("caisse")

        total = caisse.locator("#total-display").inner_text()
        caisse.locator("#btn-pay-cash").click()
        caisse.locator("#input-montant-donne").fill("1")
        caisse.locator("text=Calculer le Rendu").click()
        expect(caisse.locator("#btn-valider-especes")).to_be_disabled()
        caisse.locator("#input-montant-donne").fill("100")
        caisse.locator("text=Calculer le Rendu").click()
        caisse.locator("#btn-valider-especes").click()
        self.sans_ticket()
        expect(caisse.locator(".product-row")).to_have_count(0)
        expect(ventes.locator(".trans-price").first).to_have_text(total)
        expect(ventes.locator(".trans-type").first).to_have_text("ESPECE")

        self.page.locator(".shelf-item").nth(2).click()
        caisse.locator("#btn-pay-cb").click()
        self.page.click("#btn-hw-cb")
        self.taper("0000")
        expect(self.page.locator("#hw-tpe-screen")).to_contain_text("CODE FAUX")
        expect(self.page.locator("#hw-tpe-screen")).to_contain_text("CODE :")
        self.taper("1234")
        self.capturer("terminal")
        self.sans_ticket()
        expect(ventes.locator(".trans-type").first).to_have_text("CB")

        # Un paiement annulé laisse le panier intact, et le terminal repart de zéro
        self.page.locator(".shelf-item").nth(2).click()
        caisse.locator("#btn-pay-cb").click()
        self.page.click("#btn-hw-cb")
        self.page.click("#btn-hw-cb")
        self.page.wait_for_function("document.getElementById('hw-tpe-screen').innerText.includes('EN ATTENTE')")
        expect(self.page.locator("#btn-hw-cb")).to_contain_text("Insérer")
        expect(caisse.locator(".product-row")).to_have_count(1)
        self.assertEqual(self.alertes, ["Paiement refusé : Carte retirée."])

    def test_paiement_mixte_avec_une_carte_cliente(self):
        numero, nom = str(uuid.uuid4().int % 10**9), uuid.uuid4().hex[:8]
        self.connecter("2", "employe1")
        cartes, caisse = self.cadre("cce"), self.cadre("scan")
        for champ, valeur in {"nom": nom, "prenom": "Camille", "email": f"{nom}@example.org", "tel": "0600000000"}.items():
            cartes.locator(f"#c-{champ}").fill(valeur)
        cartes.locator("text=Valider la Création").click()
        self.reponse = numero
        cartes.locator("#modal-btn-action").click()
        expect(cartes.locator("#modal-content")).to_contain_text("La carte est créée")
        cartes.locator("#modal-btn-action").click()

        tpe = self.page.context.new_page()
        tpe.on("dialog", self.repondre)
        tpe.goto(f"{BASE}/views/client/tpe.php")
        taper = lambda code: [tpe.click(f".keypad button:text-is('{c}')") for c in code] and tpe.click(".btn-valid")
        ecran = tpe.locator("#screen-content")
        tpe.click("text=Activer Recharge CCE")
        expect(ecran).to_contain_text("RECHARGE")
        tpe.click("#btn-scan")
        for titre in ("CRÉER UN CODE", "CONFIRMER"):
            expect(ecran).to_contain_text(titre)
            taper("4821")
        expect(ecran).to_contain_text("RESCANNER")
        tpe.click("#btn-scan")
        expect(ecran).to_contain_text("CODE CCE")
        taper("4821")
        expect(ecran).to_contain_text("SOLDE : 55.00 €")
        if CAPTURES:
            tpe.screenshot(path=CAPTURES / "tpe.png")
        tpe.close()

        caisse.locator("#btn-fuel").click()
        caisse.locator("#fuel-type").select_option(index=1)
        caisse.locator("#fuel-amount").fill("1")
        caisse.locator("text=VALIDER").first.click()
        expect(caisse.locator("#fuel-error-msg")).to_contain_text("Minimum 5 L")
        caisse.locator("#fuel-amount").fill("30")
        caisse.locator("text=VALIDER").first.click()
        self.page.locator(".shelf-item").nth(0).click()
        caisse.locator("#btn-pay-mixte").click()
        caisse.locator("#split-row-cce button").click()
        expect(caisse.locator("#split-cce")).to_have_value("30")
        caisse.locator("button:text('Reste')").nth(2).click()
        self.capturer("mixte")
        caisse.locator("#btn-valider-split").click()
        self.page.click("#btn-hw-cce")
        expect(self.page.locator("#hw-tpe-screen")).to_contain_text("CODE")
        self.taper("4821")
        caisse.locator("#input-montant-donne").fill("50")
        caisse.locator("text=Calculer le Rendu").click()
        caisse.locator("#btn-valider-especes").click()
        caisse.locator("#modal-print button:text('OUI')").click()
        expect(caisse.locator("#r-mode")).to_contain_text("Carte cliente 30.00 € + Espèces")
        expect(self.cadre("transactions").locator(".trans-type").first).to_have_text("MIXTE")

        cartes.locator(".tab-btn").nth(2).click()
        cartes.locator("#cons-id").fill(numero)
        cartes.locator("#form-consultation .btn-valider").click()
        expect(cartes.locator("#cons-solde")).to_have_text("25.00 €")
        self.assertEqual(self.alertes, [])

    # ------------------------------------------------------------------ pompes

    def test_un_plein_se_paie_en_caisse_une_seule_fois(self):
        self.connecter("2", "employe1")
        pompes, caisse = self.cadre("pompes"), self.cadre("scan")
        pompes.locator(".pump-card").nth(2).click()
        pompes.locator("text=Simuler un client").click()
        expect(pompes.locator(".pump-card").nth(2)).to_contain_text("En cours")
        self.capturer("pompes")
        pompes.locator("#btn-envoyer-caisse").click()
        expect(caisse.locator(".product-row")).to_contain_text("Borne 3")

        self.page.reload()  # Le plein et le panier survivent
        expect(pompes.locator(".pump-card").nth(2)).to_contain_text("En caisse")
        caisse.locator(".btn-trash").click()
        caisse.locator("#modal-confirm-del-panier button:text('OUI')").click()
        pompes.locator(".pump-card").nth(2).click()
        pompes.locator("#btn-envoyer-caisse").click()
        expect(caisse.locator(".product-row")).to_have_count(1)
        caisse.locator("#btn-pay-cb").click()
        self.page.click("#btn-hw-cb")
        self.taper("1234")
        self.sans_ticket()
        expect(pompes.locator(".pump-card").nth(2)).to_contain_text("Libre")
        expect(self.cadre("transactions").locator(".trans-time").first).to_contain_text("Caisse n°1 / Borne n°3")
        self.assertEqual(self.alertes, [])

    # ------------------------------------------------------------------ automate

    def payer_a_l_automate(self, code="1234"):
        page = self.page
        page.click("text=(Carte Bancaire)")
        page.click("#btn-insert-card")
        expect(page.locator("#tpe-display")).to_contain_text("CODE :")
        for chiffre in code:
            page.click(f".tpe-keypad button:text-is('{chiffre}')")
        self.capturer("automate-paiement")
        page.click(".k-grn")

    def test_le_plein_a_l_automate(self):
        page = self.page
        page.goto(f"{BASE}/views/client/automate/pompe.php?id=2&paye=true")  # L'ancien passe-droit
        expect(page.locator("#etape-paiement")).to_be_visible()
        expect(page.locator("#etape-pompe")).to_be_hidden()
        page.goto(f"{BASE}/views/client/automate/")
        page.click(".carburant")
        self.capturer("automate-carburants")
        page.click("text=SP98")
        page.click("#btn-simuler-paiement")
        self.payer_a_l_automate("9999")
        expect(page.locator("#tpe-display")).to_have_text("CODE FAUX")
        page.reload()
        self.payer_a_l_automate()
        page.locator("#btn-servir").dispatch_event("pointerdown")
        page.wait_for_function("Number(document.getElementById('display-volume').innerText) > 3")
        page.locator("#btn-servir").dispatch_event("pointerup")
        self.capturer("automate-pompe")
        volume = page.locator("#display-volume").inner_text()
        page.click("#btn-ranger")
        expect(page.locator("#fin-litres")).to_have_text(volume)
        page.click("#btn-ok")
        page.click("text=OUI !")
        page.wait_for_selector("#printable-area, #view-m6-automate:visible")
        page.goto(f"{BASE}/views/client/automate/pompe.php?id=2")
        expect(page.locator("#etape-paiement")).to_be_visible()

    def test_la_charge_electrique(self):
        page = self.page
        page.goto(f"{BASE}/views/client/automate/borne.php")
        page.click("#btn-nouvelle-charge")
        page.click("#btn-rapide")
        page.click("#btn-choix-montant")
        page.fill("#input-montant", "20")
        page.click("#btn-valider-montant")
        self.payer_a_l_automate()
        expect(page.locator("#info-temps")).to_have_text(re.compile(r"[1-9]\d* min"))
        page.wait_for_function("parseFloat(document.getElementById('info-prix').innerText) > 5")
        self.capturer("automate-charge")
        page.click("#btn-arreter-charge")
        expect(page.locator("#ecran-fin")).to_be_visible()
        self.assertGreater(float(page.locator("#fin-prix").inner_text().split()[0]), 5)
        page.click("#btn-payer")
        expect(page.locator("#view-m5-elec")).to_be_visible()

    # ------------------------------------------------------------------ gérance

    def ouvrir_gerance(self, numero):
        self.connecter()
        self.page.click("#btn-view-gerant")
        self.aller_page(numero)

    def aller_page(self, numero):
        self.page.click(f"#btn-page-{numero}")
        self.page.wait_for_function("document.getElementById('gerant-slider').getAnimations().length === 0")

    def test_changer_un_prix_se_voit_en_caisse(self):
        nom = f"<b>Brioche {uuid.uuid4().hex[:6]}</b>"  # Un nom n'est jamais du HTML
        self.ouvrir_gerance(1)
        tarifs = self.cadre("tarifs")
        expect(tarifs.locator(".item-row").first).to_be_visible()
        self.page.wait_for_timeout(700)
        self.capturer("gerant-1")
        tarifs.locator(".btn-add").click()
        tarifs.locator("#add-nom").fill(nom)
        tarifs.locator("#add-prix").fill("2.40")
        tarifs.locator("#modal-add .btn-save").click()
        tarifs.locator("#modal-success .btn-ok-blue").click()
        tarifs.locator("#search-tarif").fill(nom)
        tarifs.locator("#search-tarif").press("End")
        tarifs.locator(".btn-edit").click()
        tarifs.locator("#edit-new-price").fill("2.60")
        tarifs.locator("#modal-edit .btn-save").click()
        tarifs.locator("#modal-confirm-prix button:text('OUI')").click()
        expect(tarifs.locator("#success-msg")).to_have_text("Prix modifié.")
        self.page.click("#btn-view-employe")
        self.page.fill("#hw-search", nom)
        self.page.press("#hw-search", "End")
        self.page.click(".shelf-item")
        expect(self.cadre("scan").locator(".col-name").last).to_have_text(nom)
        expect(self.cadre("scan").locator("#total-display")).to_have_text("2.60 €")

    def test_commander_et_regler_la_fidelite(self):
        self.ouvrir_gerance(1)
        reappro, bonus = self.cadre("reappro"), self.cadre("cce-params")
        reappro.locator(".btn-create").click()
        for i in range(2):
            reappro.locator("#create-all-products input").nth(i).check()
        expect(reappro.locator("#create-selected-products input")).to_have_count(2)
        reappro.locator(".btn-attente").click()
        expect(reappro.locator("#modal-content")).to_contain_text("Commande créée.")
        reappro.locator("#modal-msg .btn-ok-blue").click()
        reappro.locator("#list-tbody tr").first.click()
        expect(reappro.locator(".d-qte")).to_have_count(2)
        reappro.locator("#btn-valider-detail").click()
        expect(reappro.locator("#modal-content")).to_contain_text("Commande modifiée.")

        lignes = bonus.locator(".bonus-row")
        expect(lignes.first).to_be_visible()
        nombre = lignes.count()
        bonus.locator(".btn-del-bonus").first.click()
        bonus.locator("#modal-confirm-tranche button:text('OUI')").click()
        bonus.locator("text=Valider les modifications").click()
        bonus.locator("#modal-success .btn-ok-blue").click()
        expect(lignes).to_have_count(nombre - 1)
        bonus.locator("#btn-recover-bonus").click()
        bonus.locator("#list-deleted-bonus button").first.click()
        bonus.locator("#modal-recover .btn-ok-blue").click() if bonus.locator("#modal-recover").is_visible() else None
        bonus.locator("text=Valider les modifications").click()
        bonus.locator("#modal-success .btn-ok-blue").click()
        expect(lignes).to_have_count(nombre)

    def test_incidents_bilans_courriels_et_releves(self):
        marque = uuid.uuid4().hex[:8]
        self.ouvrir_gerance(2)
        incidents, bilans, releves = self.cadre("incidents"), self.cadre("bilan"), self.cadre("releves")
        incidents.locator("#btn-creer-incident").click()
        incidents.locator("#inc-type").select_option("EQUIPEMENT")
        incidents.locator("#inc-detail").fill(f"Pompe 2 à l'arrêt {marque}")
        incidents.locator("#inc-solution").fill("Filtre changé")
        incidents.locator("text=Enregistrer").click()
        incidents.locator("#incidents-tbody tr", has_text="En attente").first.click()
        expect(incidents.locator("#inc-detail")).to_have_value(f"Pompe 2 à l'arrêt {marque}")
        incidents.locator("#btn-secondaire").click()
        incidents.locator("#btn-confirm-archive").click()
        expect(incidents.locator("#popup-message")).to_have_text("Fiche archivée.")

        bilans.locator("#btn-new").click()
        bilans.locator("#contenu").fill(f"Visite {marque}")
        bilans.locator("#btn-save-draft").click()
        expect(bilans.locator("#form-status-badge")).to_have_text("Brouillon")
        bilans.locator("#nom_dr").fill("Direction")
        bilans.locator("#btn-submit-final").click()
        expect(bilans.locator(".bilan-item").first).to_contain_text("Envoyé")

        self.aller_page(1)
        courriel = self.cadre("envoyer")
        courriel.locator("#file-input").set_input_files({"name": "relevé.txt", "mimeType": "text/plain", "buffer": marque.encode()})
        courriel.locator("#mail-subject").fill(f"Clôture {marque}")
        courriel.locator("#mail-message").fill("Bonjour")
        courriel.locator(".btn-send").first.click()
        expect(courriel.locator("#popup-message")).to_have_text("Message envoyé.")
        self.aller_page(2)
        historique = self.cadre("historique")
        historique.locator("#sent-list .file-item").first.click()
        expect(historique.locator("#read-title")).to_contain_text(marque)
        with self.page.expect_download() as arrivee:
            historique.locator(".attachment-link").click()
        self.assertEqual(Path(arrivee.value.path()).read_text(), marque)
        self.page.wait_for_timeout(700)
        self.capturer("gerant-2")

        self.page.locator(".shelf-item").first.click()
        self.page.click("#btn-view-employe")
        self.cadre("scan").locator("#btn-pay-cash").click()
        self.cadre("scan").locator("#input-montant-donne").fill("200")
        self.cadre("scan").locator("text=Calculer le Rendu").click()
        self.cadre("scan").locator("#btn-valider-especes").click()
        self.sans_ticket()
        self.page.click("#btn-view-gerant")
        releves.locator(".releve-card.pending .btn-valider").first.click()
        releves.locator(".btn-valider-action").first.click()
        expect(releves.locator("#result-title")).to_have_text("Journée validée")
        self.assertEqual(self.alertes, [])


if __name__ == "__main__":
    unittest.main()
