document.addEventListener('DOMContentLoaded', () => {
    loadMails();
});

window.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'RELOAD_MAILS') {
        loadMails();
    }
});

let allMails = [];

function loadMails() {
    fetch('../../../../api/mail_service.php?action=history')
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                allMails = data.data;
                renderLists();
            }
        });
}

function renderLists() {
    const sentList = document.getElementById('sent-list');
    const receivedList = document.getElementById('received-list');
    
    sentList.innerHTML = '';
    receivedList.innerHTML = '';

    const sentMails = allMails.filter(m => m.type === 'sent');
    const receivedMails = allMails.filter(m => m.type === 'received');

    // Remplissage Envoyés
    if (sentMails.length === 0) sentList.innerHTML = `<div style="padding:10px; color:#aaa; font-size:13px;">Aucun document envoyé.</div>`;
    sentMails.forEach((mail, index) => {
        sentList.appendChild(createMailItem(mail, index + 1, 'Envoyé'));
    });

    // Remplissage Reçus
    if (receivedMails.length === 0) receivedList.innerHTML = `<div style="padding:10px; color:#aaa; font-size:13px;">Aucun document reçu.</div>`;
    receivedMails.forEach((mail, index) => {
        receivedList.appendChild(createMailItem(mail, index + 1, 'Reçu'));
    });
}

function createMailItem(mail, number, typeLabel) {
    const div = document.createElement('div');
    div.className = 'file-item';
    div.onclick = () => openMail(mail.id);
    
    const dateStr = mail.date.split(' ')[0]; 
    const formattedDate = dateStr.split('-').reverse().join('/');

    const labelSpan = document.createElement('span');
    // On affiche le sujet en raccourci dans la liste de gauche
    labelSpan.textContent = mail.subject.length > 20 ? mail.subject.substring(0, 20) + '...' : mail.subject;
    
    const dateSpan = document.createElement('span');
    dateSpan.textContent = `${formattedDate}`;
    dateSpan.style.color = '#555';

    div.appendChild(labelSpan);
    div.appendChild(dateSpan);
    return div;
}

function openMail(id) {
    const mail = allMails.find(m => m.id === id);
    if (!mail) return;

    document.getElementById('empty-pane').style.display = 'none';
    const readPane = document.getElementById('read-pane');
    readPane.style.display = 'flex';

    const formattedDate = mail.date.split(' ')[0].split('-').reverse().join('/');

    // ---- NOUVEAU : Détection de l'interlocuteur et affichage du sujet ----
    let contactInfo = "";
    if (mail.type === 'received') {
        contactInfo = "De : Direction Régionale";
    } else {
        if (mail.to.includes('assistant')) {
            contactInfo = "À : Assistant DR";
        } else {
            contactInfo = "À : Direction Régionale";
        }
    }

    document.getElementById('read-title').innerHTML = `
        <div style="font-size:15px; color:#2980b9;">${contactInfo}</div>
        <div style="font-size:13px; color:#555; font-weight:normal; margin-top:5px;"><strong>Sujet :</strong> ${mail.subject}</div>
    `;
    // ----------------------------------------------------------------------

    document.getElementById('read-date').textContent = `Date : ${formattedDate}`;
    document.getElementById('read-message').textContent = mail.message;

    const attZone = document.getElementById('read-attachments-zone');
    const attContainer = document.getElementById('read-attachments');
    
    if (mail.attachments && mail.attachments.length > 0) {
        attZone.style.display = 'block';
        attContainer.innerHTML = '';
        mail.attachments.forEach(file => {
            attContainer.innerHTML += `<a href="${file.path}" target="_blank" class="attachment-link"><i class="fas fa-file-download"></i> ${file.name}</a>`;
        });
    } else {
        attZone.style.display = 'none';
    }
}