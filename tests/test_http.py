#!/usr/bin/env python3
"""Joue la station par HTTP, contre une vraie base. Usage : test_http.py http://localhost:8081"""

import http.cookiejar
import json
import random
import sys
import unittest
import urllib.error
import urllib.parse
import urllib.request
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta

BASE = sys.argv.pop(1).rstrip("/") if len(sys.argv) > 1 else "http://localhost:8081"
SP98, E85 = 2, 4
ADDITIF = "0105"  # 14,55 €


class Navigateur:
    def __init__(self):
        self.cookies = http.cookiejar.CookieJar()
        self.http = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))

    def ouvrir(self, chemin, corps=None, entetes=None):
        requete = urllib.request.Request(f"{BASE}/{chemin}", corps, entetes or {})
        try:
            with self.http.open(requete, timeout=15) as reponse:
                return reponse.status, reponse.read(), reponse
        except urllib.error.HTTPError as erreur:
            with erreur:
                return erreur.code, erreur.read(), erreur

    def lire(self, fichier, action, **valeurs):
        statut, corps, _ = self.ouvrir(f"api/{fichier}.php?" + urllib.parse.urlencode({"action": action, **valeurs}))
        return statut, json.loads(corps)

    def faire(self, fichier, action, entetes=None, **valeurs):
        corps = json.dumps({"action": action, **valeurs}).encode()
        statut, corps, _ = self.ouvrir(f"api/{fichier}.php", corps, {"Content-Type": "application/json", **(entetes or {})})
        return statut, json.loads(corps)


def connecte(identifiant, mot_de_passe):
    navigateur = Navigateur()
    statut, reponse = navigateur.faire("connexion", "ouvrir", identifiant=identifiant, mot_de_passe=mot_de_passe)
    assert statut == 200, reponse
    return navigateur


def produit(code=ADDITIF, quantite=1):
    return {"type": "produit", "code": code, "quantite": quantite}


def carburant(litres, id=SP98, **autres):
    return {"type": "carburant", "id": id, "quantite": litres, **autres}


class Station(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.gerant = connecte(1, "admin")
        cls.employe = connecte(2, "employe1")

    def ok(self, resultat):
        statut, reponse = resultat
        self.assertEqual(statut, 200, reponse)
        return reponse

    def refus(self, statut, resultat):
        self.assertEqual(resultat[0], statut, resultat[1])
        self.assertTrue(resultat[1]["message"])
        self.assertNotIn("SQL", resultat[1]["message"])

    def cuve(self, nom="SP98"):
        return next(float(c["stock"]) for c in self.ok(self.employe.lire("catalogue", "cuves"))["cuves"] if c["nom"] == nom)

    def nouvelle_carte(self, credit=0, code="4821"):
        carte = random.randint(10_000, 1_999_999_999)
        nom = uuid.uuid4().hex[:10]
        client = {"nom": nom, "prenom": "Test", "email": f"{nom}@example.org", "tel": "0600000000"}
        self.ok(self.employe.faire("cartes", "creer", carte=carte, **client))
        self.ok(self.employe.faire("cartes", "definir_code", carte=carte, code=code))
        if credit:
            self.ok(self.employe.faire("cartes", "crediter", carte=carte, code=code, montant=credit))
        return carte, client

    def solde(self, carte):
        return self.ok(self.employe.lire("cartes", "consulter", carte=carte))["solde"]

    def vendre(self, panier, statut=200, navigateur=None, **paiements):
        resultat = (navigateur or self.employe).faire("ventes", "encaisser", panier=panier, paiements=paiements)
        self.assertEqual(resultat[0], statut, resultat[1])
        return resultat[1]


class Acces(Station):
    def test_toute_action_sensible_demande_une_connexion(self):
        visiteur = Navigateur()
        for fichier, action in [("ventes", "encaisser"), ("ventes", "tirer"), ("ventes", "borne"), ("ventes", "valider"), ("cartes", "creer"),
                                ("cartes", "crediter"), ("cartes", "debiter"), ("cartes", "definir_code"), ("cartes", "remplacer"),
                                ("livraisons", "avancer"), ("tarifs", "prix"), ("incidents", "creer"), ("courriels", "envoyer")]:
            with self.subTest(f"{fichier}/{action}"):
                self.refus(401, visiteur.faire(fichier, action))
        for fichier, action in [("ventes", "jour"), ("cartes", "consulter"), ("catalogue", "produits"), ("tarifs", "fidelite")]:
            with self.subTest(f"{fichier}/{action}"):
                self.refus(401, visiteur.lire(fichier, action, carte=1))

    def test_un_employe_n_est_pas_gerant(self):
        for fichier, action in [("ventes", "valider"), ("tarifs", "prix"), ("tarifs", "paliers"), ("livraisons", "creer"), ("bilans", "envoyer")]:
            self.refus(403, self.employe.faire(fichier, action))
        self.refus(403, self.employe.lire("ventes", "releves"))

    def test_les_pages_internes_renvoient_a_la_connexion(self):
        pages = ["dashboard/dashboard", "employe/scan/scan", "employe/pompes/pompes", "employe/gestion_cce/gestion_cce", "employe/transactions/transactions"]
        pages_gerant = ["bilan_qualite/bilan_qualite", "cce_parametres/cce_parametres", "documents/envoyer", "documents/historique", "incidents/incidents",
                        "reappro/reappro", "tarifs/tarifs", "transactions/transactions"]
        for page in [f"views/interne/{p}.php" for p in pages] + [f"views/interne/gerant/{p}.php" for p in pages_gerant] + ["views/client/tpe.php"]:
            with self.subTest(page):
                self.assertTrue(Navigateur().ouvrir(page)[2].geturl().endswith("/login.php"))
                self.assertEqual(self.gerant.ouvrir(page)[0], 200)
                self.assertEqual(self.employe.ouvrir(page)[0], 403 if "/gerant/" in page else 200)

    def test_un_autre_site_ne_peut_rien_modifier(self):
        self.refus(403, self.gerant.faire("ventes", "valider", {"Origin": "https://ailleurs.example"}, date="2026-01-01"))
        self.assertIn("SameSite=Strict", Navigateur().ouvrir("api/automate.php?action=plein")[2].headers["Set-Cookie"])

    def test_une_modification_ne_passe_pas_par_un_lien(self):
        self.refus(404, self.gerant.lire("ventes", "valider", date="2026-01-01"))

    def test_les_mots_de_passe_faux_finissent_par_bloquer(self):
        visiteur = Navigateur()
        statuts = [visiteur.faire("connexion", "ouvrir", identifiant=5, mot_de_passe="faux")[0] for _ in range(6)]
        self.assertIn(429, statuts)
        self.refus(429, visiteur.faire("connexion", "ouvrir", identifiant=5, mot_de_passe="employe4"))

    def test_le_code_du_serveur_n_est_pas_servi(self):
        for chemin in ("src/base.php", "../src/base.php", "data/", "api/", "js/"):
            self.assertIn(Navigateur().ouvrir(chemin)[0], (400, 403, 404), chemin)


class Ventes(Station):
    def test_le_prix_vient_de_la_base(self):
        self.vendre([produit()], 409, especes=0.01)
        self.vendre([carburant(10, montant=1)], 409, especes=1)
        self.vendre([produit()], especes=14.55)

    def test_un_montant_rond_reste_rond(self):
        prix = next(e["prix"] for e in self.ok(self.employe.lire("catalogue", "energies"))["energies"] if e["nom"] == "SP98")
        for montant in (20, 30, 33.33, 50):
            self.vendre([carburant(round(montant / prix, 2), montant=montant)], especes=montant)

    def test_un_paiement_par_carte_passe_par_le_terminal(self):
        self.vendre([produit()], 402, cb=14.55)
        self.refus(403, self.employe.faire("banque", "payer", code="0000", montant=14.55))
        self.ok(self.employe.faire("banque", "payer", code="1234", montant=14.55))
        self.vendre([produit(quantite=2)], 402, cb=29.10)
        self.vendre([produit()], cb=14.55)
        self.vendre([produit()], 402, cb=14.55)  # Un paiement ne sert qu'une fois

    def test_la_carte_cliente_est_debitee_avec_la_vente(self):
        carte, _ = self.nouvelle_carte(40)
        self.ok(self.employe.faire("cartes", "autoriser", carte=carte, code="4821", montant=18.20))
        self.assertEqual(self.solde(carte), 40)
        self.vendre([carburant(10)], cce=18.20)
        self.assertEqual(self.solde(carte), 21.80)

    def test_la_carte_cliente_ne_paie_que_l_energie(self):
        carte, _ = self.nouvelle_carte(40)
        self.ok(self.employe.faire("cartes", "autoriser", carte=carte, code="4821", montant=14.55))
        self.vendre([produit()], 422, cce=14.55)
        self.assertEqual(self.solde(carte), 40)

    def test_un_paiement_mixte(self):
        carte, _ = self.nouvelle_carte(10)
        self.ok(self.employe.faire("cartes", "autoriser", carte=carte, code="4821", montant=10))
        self.ok(self.employe.faire("banque", "payer", code="1234", montant=12.75))
        vente = self.vendre([carburant(10), produit()], cce=10, cb=12.75, especes=10)["vente"]
        ligne = next(v for v in self.ok(self.employe.lire("ventes", "jour"))["ventes"] if int(v["tran_id"]) == vente)
        self.assertEqual((ligne["type_paiement"], ligne["prix"]), ("MIXTE", "32.75"))
        self.assertIn("CCE 10.00 €", ligne["detail_paiement"])
        self.assertEqual(self.solde(carte), 0)

    def test_la_cuve_baisse_une_seule_fois(self):
        avant = self.cuve()
        self.vendre([carburant(5)], especes=9.10)
        self.assertAlmostEqual(self.cuve(), avant - 5, 2)
        self.ok(self.employe.faire("ventes", "tirer", id=SP98, quantite=5))
        self.vendre([carburant(5, pompe=3)], especes=9.10)  # Déjà sorti de la cuve à la pompe 3
        self.assertAlmostEqual(self.cuve(), avant - 10, 2)
        self.refus(422, self.employe.faire("ventes", "tirer", id=SP98, quantite=0))

    def test_une_charge_electrique_apparait_dans_la_vente(self):
        self.vendre([{"type": "electricite", "id": 1, "quantite": 12.5}], especes=25)
        self.assertIn("12.5 kWh Charge rapide", self.ok(self.employe.lire("ventes", "jour"))["ventes"][0]["details"])

    def test_dix_caisses_en_meme_temps_ne_perdent_aucune_vente(self):
        nombre = lambda: len(self.ok(self.employe.lire("ventes", "jour"))["ventes"])
        avant = nombre()
        caisses = [connecte(3, "employe2") for _ in range(10)]
        with ThreadPoolExecutor(10) as pool:
            list(pool.map(lambda caisse: self.vendre([produit()], navigateur=caisse, especes=14.55), caisses))
        self.assertEqual(nombre(), avant + 10)

    def test_valider_la_journee(self):
        self.vendre([carburant(5), produit()], especes=23.65)
        attente = next(r for r in self.ok(self.gerant.lire("ventes", "releves"))["releves"] if r["statut"] == "attente")
        self.assertAlmostEqual(attente["total"], sum(float(v["prix"]) for v in attente["ventes"]), 2)
        self.assertGreaterEqual(next(e["montant"] for e in attente["energies"] if e["nom"] == "SP98"), 9.10)
        self.ok(self.gerant.faire("ventes", "valider", date=attente["date"]))
        self.refus(404, self.gerant.faire("ventes", "valider", date=attente["date"]))

    def test_les_saisies_folles(self):
        for panier in ([], [produit(quantite=0)], [produit(quantite=-3)], [produit("absent")], [carburant(-5)], [carburant("NaN")], [carburant(1, id=99)],
                       ["texte"], [{"type": "service", "montant": -10}], "panier", [{"type": ["x"]}]):
            with self.subTest(panier=panier):
                statut, reponse = self.employe.faire("ventes", "encaisser", panier=panier, paiements={"especes": 1})
                self.assertIn(statut, (404, 422), reponse)


class Cartes(Station):
    def test_le_code_ne_se_change_pas_et_ne_se_devine_pas(self):
        carte, _ = self.nouvelle_carte(20)
        self.refus(409, self.employe.faire("cartes", "definir_code", carte=carte, code="0000"))
        statuts = [self.employe.faire("cartes", "verifier", carte=carte, code=f"{i:04}")[0] for i in range(5)]
        self.assertEqual(statuts[-1], 429)
        self.refus(429, self.employe.faire("cartes", "verifier", carte=carte, code="4821"))

    def test_pas_de_montant_negatif(self):
        carte, _ = self.nouvelle_carte(20)
        for action in ("debiter", "crediter", "autoriser"):
            self.refus(422, self.employe.faire("cartes", action, carte=carte, code="4821", montant=-50))
        self.assertEqual(self.solde(carte), 20)

    def test_des_debits_simultanes_ne_depassent_pas_le_solde(self):
        carte, _ = self.nouvelle_carte(30)
        caisses = [connecte(3, "employe2") for _ in range(8)]
        with ThreadPoolExecutor(8) as pool:
            statuts = list(pool.map(lambda c: c.faire("cartes", "debiter", carte=carte, code="4821", montant=10)[0], caisses))
        self.assertEqual((statuts.count(200), self.solde(carte)), (3, 0))

    def test_le_bonus_et_le_minimum(self):
        carte, _ = self.nouvelle_carte()
        self.refus(422, self.employe.faire("cartes", "crediter", carte=carte, code="4821", montant=5))
        self.assertEqual(self.ok(self.employe.faire("cartes", "crediter", carte=carte, code="4821", montant=60.50)), {"solde": 65.5, "bonus": 5})

    def test_remplacer_une_carte_se_paie_et_garde_tout(self):
        ancienne, client = self.nouvelle_carte(60)
        self.assertEqual(self.ok(self.employe.faire("cartes", "chercher", **client))["carte"], ancienne)
        nouvelle = random.randint(10_000, 1_999_999_999)
        self.refus(402, self.employe.faire("cartes", "remplacer", ancienne=ancienne, nouvelle=nouvelle))
        self.ok(self.employe.faire("banque", "payer", code="1234", montant=10))
        self.ok(self.employe.faire("cartes", "remplacer", ancienne=ancienne, nouvelle=nouvelle))
        self.refus(404, self.employe.lire("cartes", "consulter", carte=ancienne))
        fiche = self.ok(self.employe.lire("cartes", "consulter", carte=nouvelle))
        self.assertEqual((fiche["solde"], float(fiche["dernier_apport"]["montant"])), (65, 60))
        self.assertIn("Réédition de carte", [v["details"] for v in self.ok(self.employe.lire("ventes", "jour"))["ventes"]])


class Automate(Station):
    def test_payer_avant_de_se_servir(self):
        client = Navigateur()
        self.refus(402, client.faire("automate", "terminer", quantite=10))
        self.refus(403, client.faire("automate", "payer", type="carburant", id=SP98, moyen="cb", code="9999"))
        self.assertIsNone(self.ok(client.lire("automate", "plein"))["plein"])

    def test_un_plein_est_enregistre_et_plafonne(self):
        client, avant = Navigateur(), self.cuve()
        self.ok(client.faire("automate", "payer", type="carburant", id=SP98, moyen="cb", code="1234"))
        maximum = self.ok(client.lire("automate", "plein"))["plein"]["maximum"]
        ticket = self.ok(client.faire("automate", "terminer", quantite=500))
        self.assertEqual(ticket["quantite"], maximum)
        self.assertLessEqual(ticket["montant"], 100)
        self.assertAlmostEqual(self.cuve(), avant - maximum, 2)
        self.refus(402, client.faire("automate", "terminer", quantite=1))
        vente = self.ok(self.employe.lire("ventes", "jour", num_pompe=1))["ventes"][0]
        self.assertEqual((float(vente["prix"]), vente["type_paiement"]), (ticket["montant"], "CB"))

    def test_une_charge_payee_par_carte_cliente(self):
        carte, _ = self.nouvelle_carte(30)
        client = Navigateur()
        self.ok(client.faire("automate", "payer", type="electricite", id=2, moyen="cce", carte=carte, code="4821"))
        self.assertEqual(self.ok(client.faire("automate", "terminer", quantite=7.5))["montant"], 7.5)
        self.assertEqual(self.solde(carte), 22.5)

    def test_une_cuve_presque_vide_ne_sert_pas(self):
        cuve = next(c for c in self.ok(self.employe.lire("catalogue", "cuves"))["cuves"] if c["nom"].startswith("E85"))
        a_vider = float(cuve["stock"]) - float(cuve["stock_max"]) * 0.09
        while a_vider > 0:
            self.ok(self.employe.faire("ventes", "tirer", id=E85, quantite=round(min(a_vider, 1000), 2) or 0.01))
            a_vider -= 1000
        self.refus(422, Navigateur().faire("automate", "payer", type="carburant", id=E85, moyen="cb", code="1234"))
        self.assertFalse(next(e for e in self.ok(Navigateur().lire("catalogue", "energies"))["energies"] if e["id"] == E85)["disponible"])


class Gerance(Station):
    def test_un_incident_s_archive(self):
        detail = uuid.uuid4().hex
        fiche = {"date": "2026-03-01", "heure": "08:30", "type": "EQUIPEMENT", "detail": detail, "solution": "Réparé"}
        self.refus(422, self.gerant.faire("incidents", "creer", **{**fiche, "type": "AUTRE CHOSE"}))
        self.ok(self.gerant.faire("incidents", "creer", **fiche))
        lire = lambda: next(i for i in self.ok(self.gerant.lire("incidents", "liste"))["incidents"] if i["detail"] == detail)
        self.assertEqual(lire()["statut"], "attente")
        self.ok(self.gerant.faire("incidents", "archiver", id=lire()["fich_id"]))
        self.assertEqual(lire()["statut"], "archivee")
        self.refus(409, self.gerant.faire("incidents", "modifier", id=lire()["fich_id"], **fiche))

    def test_un_brouillon_de_bilan_devient_un_bilan(self):
        id = self.ok(self.gerant.faire("bilans", "brouillon", contenu="Début"))["id"]
        self.refus(422, self.gerant.faire("bilans", "envoyer", id=id, contenu="Fin"))
        complet = {"id": id, "date": "2026-03-01", "nom_g": "G", "nom_dr": "D", "contenu": "Fin"}
        self.assertEqual(self.ok(self.gerant.faire("bilans", "envoyer", **complet))["id"], id)
        self.refus(409, self.gerant.faire("bilans", "brouillon", **complet))

    def test_les_tarifs(self):
        self.ok(self.gerant.faire("tarifs", "prix", type="carburant", id=E85, prix=0.89, minimum=4))
        self.assertEqual(next(e for e in self.ok(self.employe.lire("catalogue", "energies"))["energies"] if e["id"] == E85)["prix"], 0.89)
        self.ok(self.gerant.faire("tarifs", "prix", type="carburant", id=E85, prix=0.85, minimum=5))
        for prix in (0, -1, "gratuit"):
            self.refus(422, self.gerant.faire("tarifs", "prix", type="produit", id="AD-106", prix=prix))
        nom = "Test " + uuid.uuid4().hex[:8]
        self.ok(self.gerant.faire("tarifs", "produit", nom=nom, prix=3.5))
        code = next(p["code"] for p in self.ok(self.employe.lire("catalogue", "produits"))["produits"] if p["libelle"] == nom)
        self.refus(422, self.gerant.faire("tarifs", "produit", nom=nom, prix=3.5, code=code))
        self.vendre([produit(code)], especes=3.5)

    def test_un_palier_retire_se_recupere(self):
        lire = lambda: self.ok(self.gerant.lire("tarifs", "fidelite"))
        depart = [{"tranche": p["tranche"], "bonus": p["bonus"]} for p in lire()["paliers"]]
        self.ok(self.gerant.faire("tarifs", "paliers", paliers=depart[1:]))
        self.assertIn(depart[0]["tranche"], [p["tranche"] for p in lire()["supprimes"]])
        self.refus(422, self.gerant.faire("tarifs", "paliers", paliers=[{"tranche": "x", "bonus": 1}]))
        self.assertEqual(len(lire()["paliers"]), len(depart) - 1)
        self.ok(self.gerant.faire("tarifs", "paliers", paliers=depart))
        self.assertNotIn(depart[0]["tranche"], [p["tranche"] for p in lire()["supprimes"]])

    def test_une_piece_jointe_se_retrouve(self):
        def envoyer(nom, contenu, type="text/plain"):
            champs = {"action": "envoyer", "destinataire": "direction.regionale@station4e.fr", "sujet": "Clôture", "message": "Bonjour"}
            corps = b"".join(f'--LIMITE\r\nContent-Disposition: form-data; name="{n}"\r\n\r\n{v}\r\n'.encode() for n, v in champs.items())
            corps += f'--LIMITE\r\nContent-Disposition: form-data; name="pieces[]"; filename="{nom}"\r\nContent-Type: {type}\r\n\r\n'.encode() + contenu + b"\r\n--LIMITE--\r\n"
            statut, reponse, _ = self.gerant.ouvrir("api/courriels.php", corps, {"Content-Type": "multipart/form-data; boundary=LIMITE"})
            return statut, json.loads(reponse)

        self.refus(422, envoyer("page.php", b"<?php phpinfo();"))
        self.refus(422, envoyer("faux.png", b"<?php phpinfo();", "image/png"))
        self.ok(envoyer("clôture.txt", "Total : 12 €".encode()))
        piece = self.ok(self.gerant.lire("courriels", "liste"))["courriels"][0]["pieces"][0]
        self.assertEqual(piece["nom"], "clôture.txt")
        statut, contenu, reponse = self.gerant.ouvrir(f"api/courriels.php?action=piece&id={piece['pie_id']}")
        self.assertEqual((statut, contenu.decode()), (200, "Total : 12 €"))
        self.assertIn("attachment", reponse.headers["Content-Disposition"])
        self.refus(403, self.employe.lire("courriels", "piece", id=piece["pie_id"]))

    def test_une_livraison_arrive_une_seule_fois(self):
        nom = "Livré " + uuid.uuid4().hex[:8]
        self.ok(self.gerant.faire("tarifs", "produit", nom=nom, prix=1))
        lire = lambda: next(p for p in self.ok(self.employe.lire("catalogue", "produits"))["produits"] if p["libelle"] == nom)
        article = {"type": "produit", "id": lire()["pro_id"], "quantite": 7}
        self.vendre([produit()], especes=14.55)
        jour = date.fromisoformat(self.ok(self.employe.lire("ventes", "jour"))["ventes"][0]["date"])  # Celui de la station, pas de cette machine
        hier, demain, semaine = (str(jour + timedelta(days=d)) for d in (-1, 1, 7))
        self.refus(422, self.gerant.faire("livraisons", "creer", date=hier, articles=[article]))
        self.refus(422, self.gerant.faire("livraisons", "creer", date=demain, articles=[article, article]))
        self.ok(self.gerant.faire("livraisons", "creer", date=str(jour), intervalle=7, articles=[article]))
        depart = lire()["stock"]
        with ThreadPoolExecutor(6) as pool:
            list(pool.map(lambda n: n.faire("livraisons", "avancer"), [connecte(3, "employe2") for _ in range(6)]))
        mienne = [l for l in self.ok(self.gerant.lire("livraisons", "liste"))["livraisons"] if l["contenu"] == nom]
        if mienne[-1]["etat"] == "termine":  # Avant 6 h, la livraison du jour n'est pas encore arrivée
            self.assertEqual(lire()["stock"], depart + 7)
            self.assertEqual([l["date"] for l in mienne], [semaine, str(jour)])
            self.refus(409, self.gerant.faire("livraisons", "annuler", id=mienne[-1]["rea_id"]))
        self.ok(self.gerant.faire("livraisons", "annuler", id=mienne[0]["rea_id"]))

    def test_une_cuve_basse_commande_une_seule_fois(self):
        Automate.test_une_cuve_presque_vide_ne_sert_pas(self)
        for _ in range(3):
            self.ok(self.employe.faire("livraisons", "avancer"))
        en_route = [l for l in self.ok(self.gerant.lire("livraisons", "liste"))["livraisons"] if "E85" in (l["contenu"] or "") and l["etat"] in ("a_venir", "actif")]
        self.assertEqual(len(en_route), 1)


if __name__ == "__main__":
    unittest.main()
