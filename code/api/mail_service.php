<?php
// code/api/mail_service.php
header('Content-Type: application/json');
require_once '_auth_guard.php';
require_gerant();

$action = $_GET['action'] ?? $_POST['action'] ?? '';
$emailsFile = '../data/emails_history.json';
$uploadsDir = '../data/uploads/';

// Création des dossiers si inexistants
if (!is_dir('../data')) mkdir('../data', 0777, true);
if (!is_dir($uploadsDir)) mkdir($uploadsDir, 0777, true);

// Initialisation avec un faux mail reçu pour l'exemple s'il n'y a pas d'historique
if (!file_exists($emailsFile)) {
    $initialData = [
        [
            'id' => uniqid('mail_'),
            'type' => 'received',
            'from' => 'direction.regionale@station4e.fr',
            'to' => 'gerant@station4e.fr',
            'subject' => 'PROCÉDURE : Remontée des documents de gestion',
            'message' => "Bonjour,\n\nVeuillez utiliser cet outil sécurisé pour nous remonter tous les documents de gestion (clôtures, bilans, rapports d'incidents).\n\nAssurez-vous de bien joindre les fichiers requis.\n\nCordialement,\nLa Direction Régionale",
            'date' => date('Y-m-d H:i:s', time() - 86400), // Hier
            'attachments' => []
        ]
    ];
    file_put_contents($emailsFile, json_encode($initialData));
}

// ACTION 1 : ENVOYER UN MAIL
if ($action === 'send') {
    $to = $_POST['to'] ?? '';
    $subject = $_POST['subject'] ?? '';
    $message = $_POST['message'] ?? '';

    if (empty($to) || empty($subject) || empty($message)) {
        echo json_encode(['status' => 'error', 'message' => 'Veuillez remplir tous les champs obligatoires.']);
        exit;
    }

    $uploadedFiles = [];
    $allowedExts = ['pdf', 'txt', 'csv', 'png', 'jpg', 'jpeg', 'docx', 'xlsx'];
    $maxSizeBytes = 5 * 1024 * 1024;
    // Gestion des pièces jointes multiples
    if (!empty($_FILES['attachments']['name'][0])) {
        $fileCount = count($_FILES['attachments']['name']);
        for ($i = 0; $i < $fileCount; $i++) {
            if ($_FILES['attachments']['error'][$i] === UPLOAD_ERR_OK && $_FILES['attachments']['size'][$i] <= $maxSizeBytes) {
                $tmpName = $_FILES['attachments']['tmp_name'][$i];
                $origName = basename($_FILES['attachments']['name'][$i]);
                $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
                if (!in_array($ext, $allowedExts, true)) {
                    continue;
                }
                // Sécurisation du nom de fichier
                $safeName = preg_replace("/[^a-zA-Z0-9._-]/", "_", $origName);
                $fileName = time() . '_' . bin2hex(random_bytes(4)) . '_' . $safeName;
                $targetPath = $uploadsDir . $fileName;

                if (move_uploaded_file($tmpName, $targetPath)) {
                    $uploadedFiles[] = [
                        'name' => $origName,
                        'path' => '../../../../data/uploads/' . $fileName
                    ];
                }
            }
        }
    }

    // Création de l'objet Mail
    $newEmail = [
        'id' => uniqid('mail_'),
        'type' => 'sent',
        'from' => 'gerant@station4e.fr',
        'to' => $to,
        'subject' => $subject,
        'message' => $message,
        'date' => date('Y-m-d H:i:s'),
        'attachments' => $uploadedFiles
    ];

    // Sauvegarde dans l'historique
    $emails = json_decode(file_get_contents($emailsFile), true) ?: [];
    array_unshift($emails, $newEmail); // Ajoute au tout début
    file_put_contents($emailsFile, json_encode($emails));

    // Simulation d'une vraie réussite
    echo json_encode(['status' => 'success', 'message' => 'Le courriel sécurisé a été envoyé avec succès à la Direction.']);
    exit;
}

// ACTION 2 : LIRE L'HISTORIQUE
if ($action === 'history') {
    $emails = json_decode(file_get_contents($emailsFile), true) ?: [];
    echo json_encode(['status' => 'success', 'data' => $emails]);
    exit;
}

echo json_encode(['status' => 'error', 'message' => 'Action inconnue.']);
?>