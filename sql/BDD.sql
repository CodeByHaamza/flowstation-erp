-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Hôte : localhost
-- Généré le : mar. 31 mars 2026 à 15:06
-- Version du serveur : 11.8.6-MariaDB-0+deb13u1 from Debian
-- Version de PHP : 8.4.16

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `flowstation`
--

-- --------------------------------------------------------

--
-- Structure de la table `ApportsCredits`
--

CREATE TABLE `ApportsCredits` (
  `cce_id` int(11) NOT NULL,
  `points_ajout` decimal(10,2) NOT NULL,
  `date` date NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `ApportsCredits`
--

INSERT INTO `ApportsCredits` (`cce_id`, `points_ajout`, `date`) VALUES
(1, 591, '2026-03-30'),
(2, 46, '2026-02-18');

-- --------------------------------------------------------

--
-- Structure de la table `Bilan`
--

CREATE TABLE `Bilan` (
  `bil_id` int(11) NOT NULL,
  `date` date NOT NULL,
  `contenu` text NOT NULL,
  `nom_g` text NOT NULL,
  `nom_dr` text NOT NULL,
  `statut` enum('brouillon','envoye') NOT NULL DEFAULT 'brouillon'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `Bilan`
--

INSERT INTO `Bilan` (`bil_id`, `date`, `contenu`, `nom_g`, `nom_dr`) VALUES
(2, '2026-03-31', 'Bilan mensuel : niveau des cuves SP95-E10 et Gazole nominal, deux reapprovisionnements planifies.', 'M. le Gérant', 'Direction Regionale'),
(3, '2026-03-31', 'Controle qualite hebdomadaire : bornes de recharge rapide verifiees et operationnelles.', 'M. le Gérant', 'Direction Regionale');
UPDATE `Bilan` SET `statut` = 'envoye';

-- --------------------------------------------------------

--
-- Structure de la table `BonusCCE`
--

CREATE TABLE `BonusCCE` (
  `tranche` int(11) NOT NULL,
  `bonus` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `BonusCCE`
--

INSERT INTO `BonusCCE` (`tranche`, `bonus`) VALUES
(50, 5),
(100, 15);

--
-- Déclencheurs `BonusCCE`
--
DELIMITER $$
CREATE TRIGGER `after_bonus_cce_delete` AFTER DELETE ON `BonusCCE` FOR EACH ROW BEGIN
    INSERT INTO DeleteBonusCCE (tranche, bonus)
    VALUES (OLD.tranche, OLD.bonus);
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Structure de la table `Carburant`
--

CREATE TABLE `Carburant` (
  `car_id` int(11) NOT NULL,
  `nom` text NOT NULL,
  `prix` decimal(10,2) NOT NULL,
  `min_livrable` decimal(10,2) NOT NULL DEFAULT 5.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `Carburant`
--

INSERT INTO `Carburant` (`car_id`, `nom`, `prix`, `min_livrable`) VALUES
(1, 'SP95-E10', 1.69, 5.00),
(2, 'SP98', 1.82, 5.00),
(3, 'Diesel (Gazole)', 1.70, 5.00),
(4, 'E85 (Bioéthanol)', 0.85, 5.00);

-- --------------------------------------------------------

--
-- Structure de la table `CCE`
--

CREATE TABLE `CCE` (
  `cce_id` int(11) NOT NULL,
  `nom` text NOT NULL,
  `prenom` text NOT NULL,
  `email` varchar(255) NOT NULL,
  `tel` varchar(10) NOT NULL,
  `code` varchar(255) DEFAULT NULL,
  `credit` decimal(10,2) NOT NULL DEFAULT 0.00 CHECK (`credit` >= 0),
  `essais` tinyint(4) NOT NULL DEFAULT 0,
  `bloque_jusqu` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `CCE`
--

INSERT INTO `CCE` (`cce_id`, `nom`, `prenom`, `email`, `tel`, `code`, `credit`) VALUES
(1, 'Test', 'Client', 'client@test.fr', '0600000000', '$2y$10$3.VyqFHzPj0LsM1w6aQ1beDYsAIEjSSJZ0nWNLB73FwhyitZ6EqyG', 440),
(2, 'Test2', 'Client2', 'client2@test.fr', '0600000000', '$2y$10$Y0IbM.aO0Wr8c/5q7aIGXONpQvnlAPnaaUDq0r54Rh2dSYjP0ON2u', 152),
(6, 'Martin', 'Claire', 'claire.martin@flowstation.local', '0600000001', NULL, 25),
(7, 'Bernard', 'Lucas', 'lucas.bernard@flowstation.local', '0600000002', NULL, 80),
(9, 'Dupont', 'Alice', 'alice.dupont@flowstation.local', '0600000003', NULL, 120),
(10, 'Leroy', 'Thomas', 'thomas.leroy@flowstation.local', '0600000004', NULL, 40);

-- --------------------------------------------------------

--
-- Structure de la table `ContenuCarTran`
--

CREATE TABLE `ContenuCarTran` (
  `car_id` int(11) NOT NULL,
  `tran_id` int(11) NOT NULL,
  `qte` decimal(10,2) NOT NULL,
  `montant` decimal(10,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `ContenuCarTran`
--

INSERT INTO `ContenuCarTran` (`car_id`, `tran_id`, `qte`) VALUES
(1, 3, 29.59),
(4, 4, 128.21),
(2, 5, 15.90),
(4, 6, 17.60),
(4, 7, 49.50),
(1, 8, 15.90),
(1, 9, 12.60),
(4, 10, 18.40),
(3, 11, 46.30),
(2, 12, 17.40),
(2, 13, 49.80),
(1, 14, 38.60),
(4, 15, 11.60),
(1, 16, 24.50),
(1, 17, 41.70),
(1, 18, 33.20),
(3, 19, 15.00),
(2, 20, 48.90),
(2, 21, 28.40),
(1, 22, 36.40),
(1, 23, 29.59),
(1, 27, 0.59),
(3, 27, 48.40),
(3, 29, 12.40),
(1, 44, 0.59),
(2, 46, 33.10),
(1, 48, 40.83),
(1, 51, 0.59),
(3, 53, 29.80),
(3, 55, 21.10),
(4, 66, 34.10),
(1, 67, 16.20),
(1, 69, 43.30),
(3, 74, 31.50),
(1, 75, 27.60),
(1, 76, 31.20),
(3, 78, 29.41),
(2, 79, 5.49),
(2, 80, 27.47),
(1, 82, 29.59);

-- --------------------------------------------------------

--
-- Structure de la table `ContenuElecTran`
--

CREATE TABLE `ContenuElecTran` (
  `tran_id` int(11) NOT NULL,
  `elec_id` int(11) NOT NULL,
  `qte` decimal(10,2) NOT NULL,
  `montant` decimal(10,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `ContenuElecTran`
--

INSERT INTO `ContenuElecTran` (`tran_id`, `elec_id`, `qte`) VALUES
(39, 2, 35.40),
(47, 2, 37.70),
(70, 1, 17.90),
(73, 1, 21.70);

-- --------------------------------------------------------

--
-- Structure de la table `ContenuProTran`
--

CREATE TABLE `ContenuProTran` (
  `tran_id` int(11) NOT NULL,
  `pro_id` varchar(6) NOT NULL,
  `qte` decimal(10,2) NOT NULL,
  `montant` decimal(10,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `ContenuProTran`
--

INSERT INTO `ContenuProTran` (`tran_id`, `pro_id`, `qte`) VALUES
(1, 'AD-106', 1.00),
(2, 'AD-106', 1.00),
(2, 'AU-092', 1.00),
(23, 'PA-086', 3.00),
(24, 'PA-118', 1.00),
(24, 'PA-070', 1.00),
(24, 'PE-004', 1.00),
(24, 'PA-093', 1.00),
(24, 'PI-033', 1.00),
(24, 'PR-027', 1.00),
(24, 'PR-028', 1.00),
(24, 'RA-063', 2.00),
(24, 'SU-069', 1.00),
(24, 'SP-007', 1.00),
(24, 'TA-119', 1.00),
(24, 'VI-012', 1.00),
(24, 'TW-038', 1.00),
(24, 'WI-078', 1.00),
(25, 'TO-112', 1.00),
(26, 'TI-046', 100.00),
(28, 'AD-106', 1.00),
(30, 'AD-106', 1.00),
(31, 'AU-092', 2.00),
(32, 'BI-034', 1.00),
(33, 'AU-092', 1.00),
(34, 'AU-092', 1.00),
(35, 'AU-092', 1.00),
(36, 'AU-092', 1.00),
(37, 'BI-034', 1.00),
(37, 'AU-092', 2.00),
(37, 'BA-064', 1.00),
(37, 'BO-104', 1.00),
(38, 'AU-092', 1.00),
(40, 'AS-120', 4.00),
(40, 'BA-064', 10.00),
(40, 'AU-092', 3.00),
(41, 'AU-092', 1.00),
(41, 'AD-106', 1.00),
(41, 'BI-034', 1.00),
(42, 'AS-120', 15.00),
(43, 'AD-106', 1.00),
(45, 'AD-106', 1.00),
(48, 'AD-106', 22.00),
(49, 'AS-120', 1.00),
(50, 'AD-106', 1.00),
(52, 'AD-106', 1.00),
(54, 'AU-092', 1.00),
(58, 'AD-106', 1.00),
(65, 'BI-034', 1.00),
(68, 'AD-106', 1.00),
(71, 'AU-092', 1.00),
(72, 'BI-034', 1.00),
(77, 'AU-092', 1.00),
(77, 'BI-034', 1.00),
(77, 'BO-104', 1.00),
(77, 'BA-064', 1.00),
(81, 'BI-034', 1.00);

-- --------------------------------------------------------

--
-- Structure de la table `ContenuReappro`
--

CREATE TABLE `ContenuReappro` (
  `rea_id` int(11) NOT NULL,
  `pro_id` varchar(6) NOT NULL,
  `qte` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `ContenuReappro`
--

INSERT INTO `ContenuReappro` (`rea_id`, `pro_id`, `qte`) VALUES
(3, 'AD-106', 50),
(4, 'CA-065', 50),
(5, 'AD-106', 10),
(6, 'AD-106', 10),
(7, 'AD-106', 10),
(8, 'AU-092', 5),
(9, 'BR-030', 7),
(10, 'CA-065', 1),
(11, 'CA-019', 1),
(12, 'BO-104', 1),
(13, 'BO-104', 1),
(14, 'BO-104', 1);

-- --------------------------------------------------------

--
-- Structure de la table `ContenuReapproCarbu`
--

CREATE TABLE `ContenuReapproCarbu` (
  `car_id` int(11) NOT NULL,
  `rea_id` int(11) NOT NULL,
  `ltr` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `ContenuReapproCarbu`
--

INSERT INTO `ContenuReapproCarbu` (`car_id`, `rea_id`, `ltr`) VALUES
(3, 1, 6410.66),
(4, 2, 1000.00);

-- --------------------------------------------------------

--
-- Structure de la table `DeleteBonusCCE`
--

CREATE TABLE `DeleteBonusCCE` (
  `tranche` int(11) NOT NULL,
  `bonus` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `DeleteBonusCCE`
--

INSERT INTO `DeleteBonusCCE` (`tranche`, `bonus`) VALUES
(190, 1);

-- --------------------------------------------------------

--
-- Structure de la table `ElectriciteTarif`
--

CREATE TABLE `ElectriciteTarif` (
  `elec_id` int(11) NOT NULL,
  `Type` enum('Rapide','Lente') NOT NULL,
  `prix` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `ElectriciteTarif`
--

INSERT INTO `ElectriciteTarif` (`elec_id`, `Type`, `prix`) VALUES
(1, 'Rapide', 2.00),
(2, 'Lente', 1.00);

-- --------------------------------------------------------

--
-- Structure de la table `FicheIncident`
--

CREATE TABLE `FicheIncident` (
  `fich_id` int(11) NOT NULL,
  `date` date NOT NULL DEFAULT current_timestamp(),
  `heure` time NOT NULL DEFAULT current_timestamp(),
  `type` enum('CLIENT','AUTRE','EQUIPEMENT','STOCK','INFRASTRUCTURE','INFORMATIQUE','SECURITE') NOT NULL DEFAULT 'AUTRE',
  `detail` text NOT NULL,
  `solution` text NOT NULL,
  `statut` enum('attente','archivee') NOT NULL DEFAULT 'attente'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `FicheIncident`
--

INSERT INTO `FicheIncident` (`fich_id`, `date`, `heure`, `type`, `detail`, `solution`) VALUES
(1, '2026-03-18', '17:10:00', 'EQUIPEMENT', 'Lecteur badge CCE borne 2 lent a la lecture.', 'Nettoyage du lecteur et redemarrage de la borne effectues.');
UPDATE `FicheIncident` SET `statut` = 'archivee';

-- --------------------------------------------------------

--
-- Structure de la table `HistoriqueApports`
--

CREATE TABLE `HistoriqueApports` (
  `ha_id` int(11) NOT NULL,
  `cce_id` int(11) NOT NULL,
  `montant` decimal(10,2) NOT NULL,
  `date` date NOT NULL DEFAULT curdate()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `HistoriqueApports`
--

INSERT INTO `HistoriqueApports` (`ha_id`, `cce_id`, `montant`, `date`) VALUES
(1, 1, 50.00, '2026-03-30');

-- --------------------------------------------------------

--
-- Structure de la table `Produit`
--

CREATE TABLE `Produit` (
  `pro_id` varchar(6) NOT NULL,
  `libelle` text NOT NULL,
  `code` text NOT NULL,
  `prix` decimal(10,2) NOT NULL,
  `emoji` varchar(10) DEFAULT NULL,
  `stock` int(11) NOT NULL DEFAULT 50
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `Produit`
--

INSERT INTO `Produit` (`pro_id`, `libelle`, `code`, `prix`, `emoji`, `stock`) VALUES
('093D66', 'Carte lavage', '0122', 4.00, '💳', 50),
('528E4C', 'Charbon de barbecue', '0125', 10.00, '♨️', 50),
('5F3811', 'Bouteilles de gaz', '0124', 40.00, '🔥', 50),
('95A993', 'Sacs de bois de chauffage domestique', '0123', 10.00, '🪵', 50),
('AD-106', 'Additif Diesel Anti-Gel 500ml', '0105', 14.55, '🧪', 157),
('AS-120', 'Aspirateur Voiture 12V Portable', '0119', 34.90, '🌪️', 50),
('AU-092', 'Auto Plus Magazine', '0091', 3.50, '📖', 49),
('BA-064', 'Balai Neige Télescopique', '0063', 18.90, '❄️', 49),
('BI-034', 'Biscuits Apéro TUC 100g', '0033', 2.40, '🍘', 48),
('BO-104', 'Bombe Anti-Crevaison 500ml', '0103', 18.90, '🧯', 51),
('BR-030', 'Brets Sel de Mer 125g', '0029', 2.50, '🥔', 50),
('BR-081', 'Briquet BIC Standard', '0080', 1.80, '🔥', 650),
('BR-082', 'Briquet Clipper', '0081', 2.50, '🔥', 50),
('CA-019', 'Café Expresso', '0018', 1.50, '☕', 51),
('CA-020', 'Café Allongé', '0019', 1.80, '☕', 50),
('CA-021', 'Cappuccino', '0020', 2.50, '☕', 50),
('CA-032', 'Cacahuètes Grillées 100g', '0031', 2.00, '🥜', 50),
('CA-065', 'Câbles Démarrage 3m', '0064', 24.90, '🔌', 50),
('CA-077', 'Camel Blue Paquet', '0076', 12.00, '🚬', 50),
('CA-094', 'Carte Téléphonique 5€', '0093', 5.00, '📞', 50),
('CA-095', 'Carte Téléphonique 10€', '0094', 10.00, '📞', 50),
('CA-100', 'Carnet d\'Entretien Voiture', '0099', 4.50, '📓', 50),
('CA-121', 'Carte Cadeau SocialFlow', '0120', 100.00, '📦', 50),
('CH-022', 'Chocolat Chaud', '0021', 2.30, '🍫', 50),
('CH-061', 'Chiffon Microfibre Auto', '0060', 4.50, '🧽', 50),
('CH-068', 'Chargeur USB Voiture', '0067', 12.90, '🔌', 50),
('CH-117', 'Chargeur Allume-Cigare Double USB', '0116', 100.00, '🔌', 50),
('CL-111', 'Clés Plates Jeu 8-19mm', '0110', 24.90, '🔧', 50),
('CO-001', 'Coca-Cola 33cl', '0000', 2.50, '🥤', 50),
('CO-002', 'Coca-Cola 50cl', '0001', 3.20, '🥤', 50),
('CO-003', 'Coca-Cola Zero 33cl', '0002', 2.50, '🥤', 50),
('CO-013', 'Contrex 1L', '0012', 2.60, '💧', 50),
('CO-102', 'Compresseur Air Portable 12V', '0101', 45.90, '💨', 50),
('CO-116', 'Couverture Survie Aluminium', '0115', 3.90, '🏕️', 50),
('CR-052', 'Croque-Monsieur', '0051', 4.90, '🥪', 50),
('CR-110', 'Cric Hydraulique 2 Tonnes', '0109', 39.90, '🔧', 50),
('CU-031', 'Curly Ketchup 85g', '0030', 2.20, '🥔', 50),
('DB9542', 'Chargeurs universels (Domicile et bornes publiques)', '0126', 80.00, '🔌', 50),
('DE-071', 'Désodorisant Sapin Pin', '0070', 3.50, '🌲', 50),
('DO-029', 'Doritos Nacho 90g', '0028', 2.80, '🌮', 50),
('EA7629', 'Jeton pour aspirateur', '0121', 2.00, '🪙', 50),
('EP-062', 'Éponge Lavage Auto', '0061', 3.20, '🧽', 50),
('ET-115', 'Éthylotest Chimique (Lot de 2)', '0114', 4.50, '🧪', 50),
('EV-011', 'Evian 50cl', '0010', 1.80, '💧', 50),
('FA-006', 'Fanta Orange 33cl', '0005', 2.50, '🍊', 50),
('FE-080', 'Feuilles OCB Slim', '0079', 1.20, '📄', 50),
('GA-114', 'Gants Mécanicien Nitrile (Paire)', '0113', 8.90, '🧤', 50),
('GE-085', 'Gel Hydroalcoolique 100ml', '0084', 4.50, '🧴', 50),
('GI-067', 'Gilet Jaune Sécurité', '0066', 2.90, '🦺', 50),
('HA-043', 'Haribo Dragibus 120g', '0042', 2.50, '🍬', 50),
('HA-044', 'Haribo Fraise Tagada 120g', '0043', 2.50, '🍓', 50),
('HO-051', 'Hot-Dog', '0050', 4.80, '🌭', 50),
('HU-057', 'Huile Moteur 5W30 1L', '0056', 15.90, '🛢️', 2),
('HU-058', 'Huile Moteur 10W40 1L', '0057', 14.50, '🛢️', 14),
('HU-107', 'Huile Moteur 5W40 Synthetic 1L', '0106', 18.90, '🛢️', 50),
('IB-087', 'Ibuprofène 200mg Boîte 20', '0086', 4.50, '💊', 50),
('IC-008', 'Ice Tea Pêche 50cl', '0007', 3.00, '🍑', 50),
('IC-009', 'Ice Tea Citron 50cl', '0008', 3.00, '🍋', 50),
('JE-054', 'Jerrycan Essence 5L', '0053', 12.90, '⛽', 50),
('JE-055', 'Jerrycan Diesel 10L', '0054', 18.50, '⛽', 50),
('JE-056', 'Jerrycan Plastique 20L', '0055', 25.00, '⛽', 50),
('KI-039', 'Kit Kat 41g', '0038', 1.40, '🍫', 50),
('KI-041', 'Kinder Bueno 43g', '0040', 1.60, '🍫', 50),
('KI-073', 'Kit Premiers Secours Auto', '0072', 22.50, '🚑', 50),
('LA-024', 'Lays Classique 45g', '0023', 1.80, '🥔', 50),
('LA-025', 'Lays Barbecue 45g', '0024', 1.80, '🥔', 50),
('LA-026', 'Lays Paprika 45g', '0025', 1.80, '🥔', 50),
('LA-072', 'Lampe LED Rechargeable', '0071', 19.90, '🔦', 50),
('LA-113', 'Lampe Torche LED Puissante', '0112', 22.50, '🔦', 50),
('LE-089', 'Le Figaro du Jour', '0088', 2.80, '📰', 50),
('LE-090', 'Le Monde du Jour', '0089', 3.00, '📰', 50),
('LE-091', 'L\'Équipe du Jour', '0090', 2.00, '📰', 50),
('LI-059', 'Liquide Lave-Glace -5°C 5L', '0058', 8.90, '🧴', 50),
('LI-060', 'Liquide Refroidissement 2L', '0059', 12.50, '🧴', 50),
('LI-084', 'Lingettes Nettoyantes x20', '0083', 3.20, '🧻', 50),
('LI-105', 'Liquide Lave-Glace Hiver -20°C 5L', '0104', 11.90, '❄️', 50),
('LI-108', 'Liquide Frein DOT4 500ml', '0107', 9.90, '🧴', 50),
('LU-076', 'Lucky Strike Red Paquet', '0075', 12.00, '🚬', 50),
('MA-037', 'Mars 51g', '0036', 1.50, '🍫', 50),
('MA-074', 'Marlboro Red Paquet', '0073', 12.50, '🚬', 50),
('MA-075', 'Marlboro Gold Paquet', '0074', 12.50, '🚬', 50),
('MA-103', 'Manomètre Pression Pneus', '0102', 12.50, '🔧', 50),
('ME-045', 'Mentos Menthe 38g', '0044', 1.20, '🍬', 50),
('MI-017', 'Minute Maid Orange 33cl', '0016', 2.90, '🍊', 50),
('MI-035', 'Mini Saucisson Sec 70g', '0034', 3.80, '🥓', 50),
('MM-040', 'M&Ms Cacahuète 45g', '0039', 1.80, '🍬', 50),
('MO-015', 'Monster Energy 50cl', '0014', 3.80, '⚡', 50),
('MO-083', 'Mouchoirs Kleenex Pocket', '0082', 1.50, '🤧', 50),
('NE-109', 'Nettoyant Injecteur Essence 300ml', '0108', 12.90, '🧪', 50),
('NU-042', 'Nutella B-Ready 44g', '0041', 1.70, '🍫', 50),
('OA-016', 'Oasis Tropical 33cl', '0015', 2.70, '🌴', 50),
('OR-005', 'Orangina 33cl', '0004', 2.60, '🍊', 50),
('PA-050', 'Panini 3 Fromages', '0049', 5.80, '🥙', 50),
('PA-070', 'Parfum Voiture Vanille', '0069', 4.90, '🌸', 50),
('PA-086', 'Paracétamol 500mg Boîte 16', '0085', 3.90, '💊', 50),
('PA-088', 'Pansements Assortis x20', '0087', 2.80, '🩹', 50),
('PA-093', 'Paris Match', '0092', 4.20, '📖', 50),
('PA-096', 'Parapluie Pliable', '0095', 8.90, '☂️', 50),
('PA-118', 'Pare-Soleil Avant Aluminium', '0117', 9.90, '☀️', 50),
('PE-004', 'Pepsi 33cl', '0003', 2.40, '🥤', 50),
('PE-010', 'Perrier 33cl', '0009', 2.80, '💧', 50),
('PI-033', 'Pistaches Salées 80g', '0032', 3.20, '🥜', 50),
('PI-097', 'Piles AA (Lot de 4)', '0096', 5.50, '🔋', 50),
('PI-098', 'Piles AAA (Lot de 4)', '0097', 5.50, '🔋', 50),
('PR-027', 'Pringles Original 165g', '0026', 3.50, '🥔', 50),
('PR-028', 'Pringles Paprika 165g', '0027', 3.50, '🥔', 50),
('RA-063', 'Raclette Givre', '0062', 5.90, '🧊', 50),
('RE-014', 'Red Bull 25cl', '0013', 3.50, '⚡', 50),
('RO-101', 'Roue de Secours Galette', '0100', 89.90, '🛞', 50),
('SA-018', 'San Pellegrino 50cl', '0017', 3.20, '💧', 50),
('SA-047', 'Sandwich Jambon Beurre', '0046', 4.50, '🥪', 50),
('SA-048', 'Sandwich Poulet Mayo', '0047', 5.20, '🥪', 50),
('SA-049', 'Sandwich Thon Crudités', '0048', 5.50, '🥪', 50),
('SA-053', 'Salade Caesar', '0052', 6.50, '🥗', 50),
('SA-099', 'Sac Poubelle Voiture x10', '0098', 3.90, '🗑️', 50),
('SN-036', 'Snickers 50g', '0035', 1.50, '🍫', 50),
('SP-007', 'Sprite 33cl', '0006', 2.50, '🥤', 50),
('SU-069', 'Support Téléphone Voiture', '0068', 15.90, '📱', 50),
('TA-079', 'Tabac à Rouler Golden Virginia 30g', '0078', 14.50, '🚬', 50),
('TA-119', 'Tapis Caoutchouc Universel (x4)', '0118', 29.90, '🚗', 50),
('TH-023', 'Thé Nature', '0022', 2.50, '🍵', 50),
('TI-046', 'Tic Tac Menthe 18g', '0045', 1.50, '🍬', 50),
('TO-112', 'Tournevis Multi-Embouts Set', '0111', 15.90, '🔧', 50),
('TR-066', 'Triangle Signalisation', '0065', 8.50, '⚠️', 50),
('TW-038', 'Twix 50g', '0037', 1.50, '🍫', 50),
('VI-012', 'Vittel 1L', '0011', 2.50, '💧', 50),
('WI-078', 'Winston Blue Paquet', '0077', 11.50, '🚬', 50);

-- --------------------------------------------------------

--
-- Structure de la table `Reapprovisionnement`
--

CREATE TABLE `Reapprovisionnement` (
  `rea_id` int(11) NOT NULL,
  `date` date DEFAULT NULL,
  `intervalle_jours` int(11) DEFAULT NULL,
  `etat` enum('actif','inactif','a_venir','termine') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `Reapprovisionnement`
--

INSERT INTO `Reapprovisionnement` (`rea_id`, `date`, `intervalle_jours`, `etat`) VALUES
(1, '2026-04-06', NULL, 'actif'),
(2, '2026-03-30', NULL, 'termine'),
(3, NULL, NULL, 'inactif'),
(4, '2026-04-11', NULL, 'a_venir'),
(5, '2026-03-30', 1, 'termine'),
(6, '2026-03-31', 1, 'termine'),
(7, '2026-03-31', 1, 'termine'),
(8, NULL, NULL, 'inactif'),
(9, '2026-04-02', 7, 'actif'),
(10, '2026-04-16', NULL, 'a_venir'),
(11, '2026-03-30', NULL, 'termine'),
(12, '2026-03-30', 1, 'termine'),
(13, '2026-03-30', 365, 'termine'),
(14, '2027-03-30', 365, 'a_venir');

-- --------------------------------------------------------

--
-- Structure de la table `StockCarburant`
--

CREATE TABLE `StockCarburant` (
  `sto_id` int(11) NOT NULL,
  `car_id` int(11) NOT NULL,
  `stock` decimal(10,2) NOT NULL,
  `stock_max` decimal(10,0) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `StockCarburant`
--

INSERT INTO `StockCarburant` (`sto_id`, `car_id`, `stock`, `stock_max`) VALUES
(1, 1, 3150.90, 5000),
(2, 2, 1954.86, 6000),
(3, 3, 589.34, 7000),
(4, 4, 3500.00, 3500);

-- --------------------------------------------------------

--
-- Structure de la table `TransactionsJours`
--

CREATE TABLE `TransactionsJours` (
  `tran_id` int(11) NOT NULL,
  `date` date NOT NULL DEFAULT current_timestamp(),
  `heure` time NOT NULL DEFAULT current_timestamp(),
  `num_caisse` int(11) DEFAULT NULL,
  `num_pompe` int(11) DEFAULT NULL,
  `type_paiement` enum('CB','ESPECE','CCE','MIXTE') NOT NULL,
  `prix` decimal(10,2) NOT NULL,
  `cce_id` int(11) DEFAULT NULL,
  `detail_paiement` text DEFAULT NULL,
  `note` varchar(120) DEFAULT NULL,
  `statut` enum('attente','validee') NOT NULL DEFAULT 'attente'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `TransactionsJours`
--

INSERT INTO `TransactionsJours` (`tran_id`, `date`, `heure`, `num_caisse`, `num_pompe`, `type_paiement`, `prix`, `cce_id`, `detail_paiement`) VALUES
(1, '2026-03-10', '15:13:04', 1, NULL, 'CB', 14.55, NULL, NULL),
(2, '2026-03-10', '15:13:30', 1, NULL, 'ESPECE', 18.05, NULL, NULL),
(3, '2026-03-10', '15:14:59', 1, NULL, 'CCE', 50.00, NULL, NULL),
(4, '2026-03-10', '15:16:06', 1, NULL, 'CCE', 100.00, NULL, NULL),
(5, '2026-03-10', '15:16:34', 1, NULL, 'CB', 28.94, NULL, NULL),
(6, '2026-03-10', '15:16:56', 2, NULL, 'CB', 13.73, NULL, NULL),
(7, '2026-03-10', '15:17:14', 3, NULL, 'CCE', 38.61, NULL, NULL),
(8, '2026-03-10', '15:17:27', 3, NULL, 'CCE', 26.87, NULL, NULL),
(9, '2026-03-10', '15:54:43', 1, NULL, 'CB', 21.29, NULL, NULL),
(10, '2026-03-10', '16:18:27', 1, NULL, 'CB', 14.35, NULL, NULL),
(11, '2026-03-10', '16:19:06', 1, NULL, 'CCE', 78.71, NULL, NULL),
(12, '2026-03-10', '16:19:38', 1, NULL, 'CB', 31.67, NULL, NULL),
(13, '2026-03-10', '16:19:55', 1, NULL, 'CCE', 90.64, NULL, NULL),
(14, '2026-03-10', '16:20:17', 1, NULL, 'CB', 65.23, NULL, NULL),
(15, '2026-03-10', '16:20:20', 2, NULL, 'CB', 9.05, NULL, NULL),
(16, '2026-03-10', '16:20:42', 1, NULL, 'CCE', 41.41, NULL, NULL),
(17, '2026-03-10', '16:21:13', 1, NULL, 'CCE', 70.47, NULL, NULL),
(18, '2026-03-10', '16:21:14', 2, NULL, 'CB', 56.11, NULL, NULL),
(19, '2026-03-10', '16:21:30', 1, NULL, 'CB', 25.50, NULL, NULL),
(20, '2026-03-10', '16:21:31', 2, NULL, 'CB', 89.00, NULL, NULL),
(21, '2026-03-10', '16:23:07', 1, NULL, 'CB', 51.69, NULL, NULL),
(22, '2026-03-10', '16:24:03', 1, NULL, 'CCE', 61.52, NULL, NULL),
(23, '2026-03-12', '14:55:00', 1, NULL, 'ESPECE', 61.70, NULL, NULL),
(24, '2026-03-12', '14:56:46', 1, NULL, 'ESPECE', 107.20, NULL, NULL),
(25, '2026-03-12', '15:06:51', 1, NULL, 'CB', 15.90, NULL, NULL),
(26, '2026-03-12', '15:07:23', 1, NULL, 'ESPECE', 150.00, NULL, NULL),
(27, '2026-03-12', '15:13:10', 1, NULL, 'CCE', 83.28, NULL, NULL),
(28, '2026-03-12', '15:51:07', 1, NULL, 'CB', 14.55, NULL, NULL),
(29, '2026-03-12', '15:54:15', 1, NULL, 'CCE', 21.08, NULL, NULL),
(30, '2026-03-12', '16:37:27', 1, NULL, 'ESPECE', 14.55, NULL, NULL),
(31, '2026-03-12', '16:44:12', 1, NULL, 'ESPECE', 7.00, NULL, NULL),
(32, '2026-03-12', '16:49:32', 1, NULL, 'ESPECE', 2.40, NULL, NULL),
(33, '2026-03-12', '16:49:47', 1, NULL, 'ESPECE', 3.50, NULL, NULL),
(34, '2026-03-12', '17:10:28', 1, NULL, 'ESPECE', 3.50, NULL, NULL),
(35, '2026-03-12', '17:11:49', 1, NULL, 'ESPECE', 3.50, NULL, NULL),
(36, '2026-03-12', '17:12:08', 1, NULL, 'CB', 3.50, NULL, NULL),
(37, '2026-03-15', '13:23:30', 1, NULL, 'CB', 47.20, NULL, NULL),
(38, '2026-03-15', '13:24:10', 1, NULL, 'ESPECE', 3.50, NULL, NULL),
(39, '2026-03-15', '13:24:49', 5, NULL, 'CB', 10.62, NULL, NULL),
(40, '2026-03-18', '11:08:49', 1, NULL, 'ESPECE', 339.10, NULL, NULL),
(41, '2026-03-18', '14:07:06', 1, NULL, 'CB', 20.45, NULL, NULL),
(42, '2026-03-18', '15:08:04', 1, NULL, 'CB', 523.50, NULL, NULL),
(43, '2026-03-18', '16:21:41', 1, NULL, 'ESPECE', 14.55, NULL, NULL),
(44, '2026-03-18', '16:31:47', 1, NULL, 'CCE', 1.00, NULL, NULL),
(45, '2026-03-19', '15:19:09', 1, NULL, 'CB', 14.55, NULL, NULL),
(46, '2026-03-26', '14:38:35', 1, 4, 'CCE', 60.24, NULL, NULL),
(47, '2026-03-26', '14:39:32', NULL, 14, 'CCE', 11.31, NULL, NULL),
(48, '2026-03-27', '11:17:39', 1, NULL, 'ESPECE', 389.10, NULL, NULL),
(49, '2026-03-27', '11:18:37', 1, NULL, 'CB', 34.90, NULL, NULL),
(50, '2026-03-27', '11:32:16', 1, NULL, 'CB', 14.55, NULL, NULL),
(51, '2026-03-27', '11:34:26', 1, NULL, 'CCE', 1.00, NULL, NULL),
(52, '2026-03-27', '11:41:51', 1, NULL, 'CB', 14.55, NULL, NULL),
(53, '2026-03-26', '09:59:18', 2, NULL, 'CCE', 50.66, NULL, NULL),
(54, '2026-03-26', '10:00:13', 1, NULL, 'CB', 3.50, NULL, NULL),
(55, '2026-03-26', '10:00:37', 1, NULL, 'CCE', 35.87, NULL, NULL),
(56, '2026-03-26', '10:28:57', 1, NULL, 'CB', 0.00, NULL, NULL),
(57, '2026-03-26', '10:29:21', 1, NULL, 'CB', 0.00, NULL, NULL),
(58, '2026-03-26', '10:41:06', 1, NULL, 'CB', 14.55, NULL, NULL),
(59, '2026-03-26', '10:42:20', 1, NULL, 'CB', 10.00, NULL, NULL),
(60, '2026-03-26', '10:44:48', 1, NULL, 'CB', 10.00, NULL, NULL),
(61, '2026-03-26', '10:50:59', 1, NULL, 'CB', 10.00, NULL, NULL),
(62, '2026-03-26', '10:51:26', 1, NULL, 'CB', 10.00, NULL, NULL),
(63, '2026-03-26', '10:51:54', 1, NULL, 'CB', 10.00, NULL, NULL),
(64, '2026-03-26', '10:52:47', 1, NULL, 'CB', 10.00, NULL, NULL),
(65, '2026-03-26', '13:22:12', 1, NULL, 'CB', 2.40, NULL, NULL),
(66, '2026-03-26', '13:22:32', NULL, 1, 'CB', 26.26, NULL, NULL),
(67, '2026-03-26', '13:23:21', 1, NULL, 'CCE', 27.38, NULL, NULL),
(68, '2026-03-26', '14:36:51', 1, NULL, 'CB', 14.55, NULL, NULL),
(69, '2026-03-26', '14:37:59', NULL, 1, 'CB', 73.18, NULL, NULL),
(70, '2026-03-26', '14:39:28', NULL, 12, 'CB', 10.74, NULL, NULL),
(71, '2026-03-18', '16:31:29', 1, NULL, 'CB', 3.50, NULL, NULL),
(72, '2026-03-27', '11:50:54', 1, NULL, 'CB', 2.40, NULL, NULL),
(73, '2026-03-27', '11:56:34', NULL, 12, 'CCE', 13.02, NULL, NULL),
(74, '2026-03-27', '11:57:11', 1, 4, 'ESPECE', 53.55, NULL, NULL),
(75, '2026-03-30', '10:47:49', NULL, 1, 'CB', 46.64, NULL, NULL),
(76, '2026-03-30', '10:49:32', NULL, 1, 'CCE', 52.73, NULL, NULL),
(77, '2026-03-30', '11:33:53', 1, NULL, 'ESPECE', 43.70, NULL, NULL),
(78, '2026-03-30', '11:43:00', 1, NULL, 'CCE', 50.00, 1, NULL),
(79, '2026-03-30', '13:58:40', 1, NULL, 'CCE', 10.00, 1, NULL),
(80, '2026-03-30', '15:16:37', 1, NULL, 'CB', 50.00, 1, NULL),
(81, '2026-03-30', '15:19:20', 1, NULL, 'CB', 2.40, NULL, NULL),
(82, '2026-03-30', '15:26:45', 1, NULL, 'MIXTE', 50.00, 1, 'CCE 40.0% (20.00€) + CB 60.0% (30.00€)');
UPDATE `TransactionsJours` SET `statut` = 'validee';

-- --------------------------------------------------------

--
-- Structure de la table `UserSIG`
--

CREATE TABLE `UserSIG` (
  `user_id` int(11) NOT NULL,
  `nom` varchar(80) NOT NULL,
  `mdp` varchar(255) NOT NULL,
  `is_gerant` tinyint(1) NOT NULL DEFAULT 0,
  `essais` tinyint(4) NOT NULL DEFAULT 0,
  `bloque_jusqu` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `UserSIG`
--

INSERT INTO `UserSIG` (`user_id`, `nom`, `mdp`, `is_gerant`) VALUES
(1, 'M. le Gérant', '$2y$10$Dm6bT2YqLtHmZ9pp/Z2AQ.rkRDKH1/Km2StyJgZlfjxcNFnkUhQGK', 1),
(2, 'Patrick Martin', '$2y$10$gwZ0mIqsSh33A.XS0O4gGOlRovoMV1M8ObDgNBET5SGQSowrbkGUy', 0),
(3, 'Sofia Renard', '$2y$10$qpTgk2faTr9.yrW.z8Dm7.6HlHOSw7gkphK/UaUQ4S4fNd17DEXLS', 0),
(4, 'Jonas Petit', '$2y$10$KvocwcA7Y3cFn34kJkMWPeIzDdw1dRsyTzigOfbljRqZq/9K3p4pC', 0),
(5, 'Camille Durand', '$2y$10$fzjpju8NLIyvFz8ekpiPXeUTrH1MWMlBC.3S02MCd0CX7tzyGQzV6', 0);

--
-- Index pour les tables déchargées
--

--
-- Index pour la table `ApportsCredits`
--
ALTER TABLE `ApportsCredits`
  ADD PRIMARY KEY (`cce_id`);

--
-- Index pour la table `Bilan`
--
ALTER TABLE `Bilan`
  ADD PRIMARY KEY (`bil_id`);

--
-- Index pour la table `BonusCCE`
--
ALTER TABLE `BonusCCE`
  ADD PRIMARY KEY (`tranche`);

--
-- Index pour la table `Carburant`
--
ALTER TABLE `Carburant`
  ADD PRIMARY KEY (`car_id`);

--
-- Index pour la table `CCE`
--
ALTER TABLE `CCE`
  ADD PRIMARY KEY (`cce_id`);

--
-- Index pour la table `ContenuCarTran`
--
ALTER TABLE `ContenuCarTran`
  ADD KEY `Carburant_Transaction` (`car_id`),
  ADD KEY `Transaction_Carbu` (`tran_id`);

--
-- Index pour la table `ContenuElecTran`
--
ALTER TABLE `ContenuElecTran`
  ADD KEY `Electricite_de_la_Transaction` (`elec_id`),
  ADD KEY `Transaction_Elec` (`tran_id`);

--
-- Index pour la table `ContenuProTran`
--
ALTER TABLE `ContenuProTran`
  ADD KEY `Produit_de_la_transaction` (`pro_id`),
  ADD KEY `Transaction_Produit` (`tran_id`);

--
-- Index pour la table `ContenuReappro`
--
ALTER TABLE `ContenuReappro`
  ADD PRIMARY KEY (`rea_id`,`pro_id`),
  ADD KEY `Produit_du_Reapprovisionnement` (`pro_id`);

--
-- Index pour la table `ContenuReapproCarbu`
--
ALTER TABLE `ContenuReapproCarbu`
  ADD KEY `car_id` (`car_id`),
  ADD KEY `rea_id` (`rea_id`);

--
-- Index pour la table `ElectriciteTarif`
--
ALTER TABLE `ElectriciteTarif`
  ADD PRIMARY KEY (`elec_id`);

--
-- Index pour la table `FicheIncident`
--
ALTER TABLE `FicheIncident`
  ADD PRIMARY KEY (`fich_id`);

--
-- Index pour la table `HistoriqueApports`
--
ALTER TABLE `HistoriqueApports`
  ADD PRIMARY KEY (`ha_id`),
  ADD KEY `cce_id` (`cce_id`);

--
-- Index pour la table `Produit`
--
ALTER TABLE `Produit`
  ADD PRIMARY KEY (`pro_id`);

--
-- Index pour la table `Reapprovisionnement`
--
ALTER TABLE `Reapprovisionnement`
  ADD PRIMARY KEY (`rea_id`);

--
-- Index pour la table `StockCarburant`
--
ALTER TABLE `StockCarburant`
  ADD PRIMARY KEY (`sto_id`),
  ADD KEY `Stock_du_carburant` (`car_id`);

--
-- Index pour la table `TransactionsJours`
--
ALTER TABLE `TransactionsJours`
  ADD PRIMARY KEY (`tran_id`),
  ADD KEY `Ventes_du_jour` (`date`, `statut`),
  ADD KEY `Carte_de_la_vente` (`cce_id`);

--
-- Index pour la table `UserSIG`
--
ALTER TABLE `UserSIG`
  ADD PRIMARY KEY (`user_id`);

--
-- AUTO_INCREMENT pour les tables déchargées
--

--
-- AUTO_INCREMENT pour la table `Bilan`
--
ALTER TABLE `TransactionsJours`
  MODIFY `tran_id` int(11) NOT NULL AUTO_INCREMENT;
ALTER TABLE `FicheIncident`
  MODIFY `fich_id` int(11) NOT NULL AUTO_INCREMENT;
ALTER TABLE `Reapprovisionnement`
  MODIFY `rea_id` int(11) NOT NULL AUTO_INCREMENT;
ALTER TABLE `Bilan`
  MODIFY `bil_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT pour la table `HistoriqueApports`
--
ALTER TABLE `HistoriqueApports`
  MODIFY `ha_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Contraintes pour les tables déchargées
--

--
-- Contraintes pour la table `ApportsCredits`
--
ALTER TABLE `ApportsCredits`
  ADD CONSTRAINT `CCE_cible` FOREIGN KEY (`cce_id`) REFERENCES `CCE` (`cce_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `ContenuCarTran`
--
ALTER TABLE `ContenuCarTran`
  ADD CONSTRAINT `Carburant_Transaction` FOREIGN KEY (`car_id`) REFERENCES `Carburant` (`car_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `Transaction_Carbu` FOREIGN KEY (`tran_id`) REFERENCES `TransactionsJours` (`tran_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `ContenuElecTran`
--
ALTER TABLE `ContenuElecTran`
  ADD CONSTRAINT `Electricite_de_la_Transaction` FOREIGN KEY (`elec_id`) REFERENCES `ElectriciteTarif` (`elec_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `Transaction_Elec` FOREIGN KEY (`tran_id`) REFERENCES `TransactionsJours` (`tran_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `ContenuProTran`
--
ALTER TABLE `ContenuProTran`
  ADD CONSTRAINT `Produit_de_la_transaction` FOREIGN KEY (`pro_id`) REFERENCES `Produit` (`pro_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `Transaction_Produit` FOREIGN KEY (`tran_id`) REFERENCES `TransactionsJours` (`tran_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `ContenuReappro`
--
ALTER TABLE `ContenuReappro`
  ADD CONSTRAINT `Produit_du_Reapprovisionnement` FOREIGN KEY (`pro_id`) REFERENCES `Produit` (`pro_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `Reapprovisionnement_prevu` FOREIGN KEY (`rea_id`) REFERENCES `Reapprovisionnement` (`rea_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `ContenuReapproCarbu`
--
ALTER TABLE `ContenuReapproCarbu`
  ADD CONSTRAINT `ContenuReapproCarbu_ibfk_1` FOREIGN KEY (`car_id`) REFERENCES `Carburant` (`car_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `ContenuReapproCarbu_ibfk_2` FOREIGN KEY (`rea_id`) REFERENCES `Reapprovisionnement` (`rea_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `HistoriqueApports`
--
ALTER TABLE `HistoriqueApports`
  ADD CONSTRAINT `HistoriqueApports_ibfk_1` FOREIGN KEY (`cce_id`) REFERENCES `CCE` (`cce_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `StockCarburant`
--
ALTER TABLE `StockCarburant`
  ADD CONSTRAINT `Stock_du_carburant` FOREIGN KEY (`car_id`) REFERENCES `Carburant` (`car_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `TransactionsJours`
--
ALTER TABLE `TransactionsJours`
  ADD CONSTRAINT `Carte_de_la_vente` FOREIGN KEY (`cce_id`) REFERENCES `CCE` (`cce_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- --------------------------------------------------------

--
-- Messagerie simulée avec la direction, et réglages de la station
--
CREATE TABLE `Courriel` (
  `cou_id` int(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `sens` enum('envoye','recu') NOT NULL,
  `destinataire` varchar(120) NOT NULL,
  `sujet` varchar(200) NOT NULL,
  `message` text NOT NULL,
  `date` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `Courriel` (`sens`, `destinataire`, `sujet`, `message`, `date`) VALUES
('recu', 'gerant@station4e.fr', 'Remontée des documents de gestion', 'Bonjour,\n\nMerci de nous transmettre par cet outil vos clôtures, vos bilans et vos rapports d''incidents, avec les fichiers joints.\n\nCordialement,\nLa direction régionale', '2026-03-30 09:00:00');

CREATE TABLE `PieceJointe` (
  `pie_id` int(11) NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `cou_id` int(11) NOT NULL,
  `nom` varchar(120) NOT NULL,
  `fichier` char(32) NOT NULL,
  CONSTRAINT `Piece_du_courriel` FOREIGN KEY (`cou_id`) REFERENCES `Courriel` (`cou_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Parametre` (
  `cle` varchar(40) NOT NULL PRIMARY KEY,
  `valeur` varchar(120) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `Parametre` (`cle`, `valeur`) VALUES
('minimum_recharge', '10');
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
