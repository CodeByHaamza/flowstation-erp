let uploadedFiles = [];

document.addEventListener('DOMContentLoaded', () => {
    const btnImport = document.getElementById('btn-import');
    const fileInput = document.getElementById('file-input');

    // Déclenche l'input file caché
    btnImport.addEventListener('click', () => {
        fileInput.click();
    });

    // Ajoute les nouveaux fichiers à notre liste en mémoire
    fileInput.addEventListener('change', (e) => {
        for (let i = 0; i < e.target.files.length; i++) {
            uploadedFiles.push({
                file: e.target.files[i],
                selected: true // Coché par défaut selon la maquette
            });
        }
        renderFileList();
        fileInput.value = ""; // Reset pour permettre de re-sélectionner le même fichier
    });
});

function renderFileList() {
    const container = document.getElementById('file-list-container');
    if (uploadedFiles.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:20px; color:#7f8c8d;">Aucun document importé.</div>`;
        return;
    }

    container.innerHTML = '';
    uploadedFiles.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'file-item';
        
        const label = document.createElement('span');
        label.textContent = item.file.name;
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = item.selected;
        checkbox.onchange = (e) => {
            uploadedFiles[index].selected = e.target.checked;
        };

        div.appendChild(label);
        div.appendChild(checkbox);
        container.appendChild(div);
    });
}

window.sendMail = function(targetEmail) {
    const subject = document.getElementById('mail-subject').value.trim();
    const message = document.getElementById('mail-message').value.trim();

    if (!subject || !message) {
        showPopup("Veuillez remplir le sujet et le message.", false);
        return;
    }

    const formData = new FormData();
    formData.append('action', 'send');
    formData.append('to', targetEmail);
    formData.append('subject', subject);
    formData.append('message', message);

    // On n'ajoute que les fichiers cochés
    uploadedFiles.forEach(item => {
        if (item.selected) {
            formData.append('attachments[]', item.file);
        }
    });

    // Indication visuelle de chargement
    showPopup("Envoi en cours...", true);

    fetch('../../../../api/mail_service.php', {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            showPopup(data.message, true);
            // On vide tout après envoi réussi
            document.getElementById('mail-subject').value = '';
            document.getElementById('mail-message').value = '';
            uploadedFiles = [];
            renderFileList();
            
            if (window.parent) {
                window.parent.postMessage({action: 'RELOAD_MAILS'}, '*');
            }
        } else {
            showPopup(data.message, false);
        }
    })
    .catch(err => {
        showPopup("Erreur du service de messagerie.", false);
    });
}

function showPopup(message, isSuccess) {
    const popupFeedback = document.getElementById('popup-feedback');
    const popupMessage = document.getElementById('popup-message');
    
    popupMessage.textContent = message;
    popupFeedback.className = `popup ${isSuccess ? 'success' : 'error'}`;
    popupFeedback.classList.remove('hidden');
    setTimeout(() => popupFeedback.classList.add('hidden'), 4000);
}