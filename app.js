document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const sheetUrlInput = document.getElementById('sheet-url');
    const btnRefresh = document.getElementById('btn-refresh');
    const templateInput = document.getElementById('message-template');
    const previewContent = document.getElementById('message-preview');
    const previewEmployeeSelect = document.getElementById('preview-employee-select');
    const searchInput = document.getElementById('search-input');
    const filterTabs = document.querySelectorAll('.filter-tab');
    const contactsBody = document.getElementById('contacts-body');
    const toastContainer = document.getElementById('toast-container');
    
    // Modal Elements
    const instructionModal = document.getElementById('instruction-modal');
    const modalClose = document.getElementById('modal-close');
    const modalEmployeeName = document.getElementById('modal-employee-name');
    const modalTextPreview = document.getElementById('modal-text-preview');
    const modalBtnCopy = document.getElementById('modal-btn-copy');
    const modalBtnOpen = document.getElementById('modal-btn-open');
    
    // Stats Elements
    const statTotal = document.getElementById('stat-total');
    const statSent = document.getElementById('stat-sent');
    const statPending = document.getElementById('stat-pending');
    const statPercent = document.getElementById('stat-percent');
    const progressBarFill = document.getElementById('progress-bar-fill');

    // --- State ---
    let contacts = [];
    let activeFilter = 'all';
    let searchQuery = '';

    // --- LocalStorage Keys ---
    const STORAGE_KEY_STATUS = 'tg_blaster_status_v1';
    const STORAGE_KEY_TEMPLATE = 'tg_blaster_template_v1';
    const STORAGE_KEY_SHEET_URL = 'tg_blaster_sheet_url_v1';

    // --- Load Saved Settings ---
    if (localStorage.getItem(STORAGE_KEY_TEMPLATE)) {
        templateInput.value = localStorage.getItem(STORAGE_KEY_TEMPLATE);
    }
    if (localStorage.getItem(STORAGE_KEY_SHEET_URL)) {
        sheetUrlInput.value = localStorage.getItem(STORAGE_KEY_SHEET_URL);
    }

    // --- Toast Notification Helper ---
    function showToast(title, message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type === 'success' ? 'toast-success' : type === 'warning' ? 'toast-warning' : ''}`;
        
        let iconHtml = '<i class="fa-solid fa-circle-info text-primary toast-icon"></i>';
        if (type === 'success') {
            iconHtml = '<i class="fa-solid fa-circle-check text-success toast-icon"></i>';
        } else if (type === 'warning') {
            iconHtml = '<i class="fa-solid fa-circle-exclamation text-warning toast-icon"></i>';
        }

        toast.innerHTML = `
            ${iconHtml}
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-msg">${message}</div>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        // Remove toast after 4 seconds
        setTimeout(() => {
            toast.style.animation = 'toast-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards';
            setTimeout(() => {
                toast.remove();
            }, 400);
        }, 4000);
    }

    // --- CSV Parser Helper ---
    function parseCSV(text) {
        const lines = [];
        let row = [""];
        let insideQuote = false;
        
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const nextChar = text[i+1];
            
            if (char === '"') {
                if (insideQuote && nextChar === '"') {
                    row[row.length - 1] += '"';
                    i++; // Skip next quote
                } else {
                    insideQuote = !insideQuote;
                }
            } else if (char === ',' && !insideQuote) {
                row.push("");
            } else if ((char === '\r' || char === '\n') && !insideQuote) {
                if (char === '\r' && nextChar === '\n') {
                    i++;
                }
                lines.push(row);
                row = [""];
            } else {
                row[row.length - 1] += char;
            }
        }
        
        if (row.length > 1 || row[0] !== "") {
            lines.push(row);
        }
        
        return lines;
    }

    // --- Compile Template Helper ---
    function compileTemplate(template, employee) {
        if (!employee) return '';
        return template
            .replace(/{Nama}/g, employee.nama || '')
            .replace(/{Division}/g, employee.division || '')
            .replace(/{Role}/g, employee.role || '')
            .replace(/{PIN}/g, employee.pin || '')
            .replace(/{Pronoun}/g, employee.pronoun || '')
            .replace(/{Sapaan}/g, employee.sapaan || '');
    }

    // --- Live Preview Handler ---
    function updatePreview() {
        if (contacts.length > 0) {
            const selectedIdx = previewEmployeeSelect ? parseInt(previewEmployeeSelect.value) || 0 : 0;
            const employee = contacts[selectedIdx] || contacts[0];
            previewContent.textContent = compileTemplate(templateInput.value, employee);
        } else {
            previewContent.textContent = 'Belum ada data karyawan untuk di-preview.';
        }
    }

    templateInput.addEventListener('input', () => {
        updatePreview();
        localStorage.setItem(STORAGE_KEY_TEMPLATE, templateInput.value);
    });

    if (previewEmployeeSelect) {
        previewEmployeeSelect.addEventListener('change', updatePreview);
    }

    // Variable badges click to insert
    document.querySelectorAll('.var-badge').forEach(badge => {
        badge.addEventListener('click', () => {
            const varTag = badge.getAttribute('data-var');
            const start = templateInput.selectionStart;
            const end = templateInput.selectionEnd;
            const text = templateInput.value;
            templateInput.value = text.substring(0, start) + varTag + text.substring(end);
            templateInput.focus();
            templateInput.selectionStart = templateInput.selectionEnd = start + varTag.length;
            updatePreview();
            localStorage.setItem(STORAGE_KEY_TEMPLATE, templateInput.value);
        });
    });

    // --- Retrieve Local Storage Statuses ---
    function getSavedStatuses() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY_STATUS)) || {};
        } catch (e) {
            return {};
        }
    }

    function saveStatus(id, status) {
        const statuses = getSavedStatuses();
        statuses[id] = status;
        localStorage.setItem(STORAGE_KEY_STATUS, JSON.stringify(statuses));
        updateStats();
    }

    // --- Statistics Manager ---
    function updateStats() {
        const total = contacts.length;
        const savedStatuses = getSavedStatuses();
        
        let sent = 0;
        contacts.forEach(c => {
            const currentStatus = savedStatuses[c.id] || c.originalStatus;
            if (currentStatus === 'Terkirim') {
                sent++;
            }
        });
        
        const pending = total - sent;
        const percent = total > 0 ? Math.round((sent / total) * 100) : 0;
        
        statTotal.textContent = total;
        statSent.textContent = sent;
        statPending.textContent = pending;
        statPercent.textContent = `${percent}%`;
        progressBarFill.style.width = `${percent}%`;
    }

    // --- Fetch Data ---
    async function fetchSheetData() {
        const url = sheetUrlInput.value.trim();
        if (!url) {
            showToast('Error', 'URL Google Sheet tidak boleh kosong!', 'warning');
            return;
        }

        // Cache the URL
        localStorage.setItem(STORAGE_KEY_SHEET_URL, url);

        contactsBody.innerHTML = `
            <tr>
                <td colspan="6" class="table-loading">
                    <div class="spinner"></div>
                    <span>Mengambil data terbaru dari Google Sheet...</span>
                </td>
            </tr>
        `;

        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const csvText = await response.text();
            const rawRows = parseCSV(csvText);
            
            if (rawRows.length < 2) {
                throw new Error('Data sheet kosong atau format tidak sesuai.');
            }

            // Detect headers and map indices
            const headers = rawRows[0].map(h => h.trim().toLowerCase());
            const indexNama = headers.findIndex(h => h.includes('nama'));
            const indexProfile = headers.findIndex(h => h.includes('profile'));
            const indexPhone = headers.findIndex(h => h.includes('phone') || h.includes('nomor') || h.includes('telp'));
            const indexDivision = headers.findIndex(h => h.includes('division') || h.includes('divisi'));
            const indexPin = headers.findIndex(h => h.includes('pin'));
            const indexRole = headers.findIndex(h => h.includes('role') || h.includes('jabatan'));
            const indexStatus = headers.findIndex(h => h.includes('status'));
            const indexGender = headers.findIndex(h => h.includes('jenis kelamin') || h.includes('gender') || h.includes('kelamin') || h.includes('sex') || h.includes('jk'));

            contacts = [];
            const savedStatuses = getSavedStatuses();

            for (let i = 1; i < rawRows.length; i++) {
                const row = rawRows[i];
                // Skip empty rows
                if (row.length === 0 || !row[indexNama] || row[indexNama].trim() === '') continue;

                const nama = row[indexNama]?.trim() || '';
                const profileUrl = row[indexProfile]?.trim() || '';
                const phoneNumber = row[indexPhone]?.trim() || '';
                const division = row[indexDivision]?.trim() || '';
                const pin = row[indexPin]?.trim() || '';
                const role = row[indexRole]?.trim() || '';
                const genderCol = indexGender !== -1 ? row[indexGender]?.trim().toUpperCase() : '';
                
                // Set clean status
                const originalStatus = row[indexStatus]?.trim() || '-';
                
                // Create unique ID based on Name + PIN + Division
                const id = `${nama}_${pin}_${division}`.replace(/\s+/g, '_');

                // Determine sapaan and pronoun: "Bapak"/"Ibu" for President, Chief, Associate Chief; empty sapaan and "Kamu" pronoun for others
                const roleLower = role.toLowerCase().trim();
                const isHighPimpinan = roleLower === 'president' || roleLower === 'chief' || roleLower === 'associate chief';
                
                let sapaan = '';
                let pronoun = 'Kamu';
                
                if (isHighPimpinan) {
                    if (genderCol === 'L' || genderCol === 'M' || genderCol === 'MALE') {
                        sapaan = 'Bapak ';
                        pronoun = 'Bapak';
                    } else if (genderCol === 'P' || genderCol === 'F' || genderCol === 'FEMALE') {
                        sapaan = 'Ibu ';
                        pronoun = 'Ibu';
                    } else {
                        sapaan = 'Bapak/Ibu ';
                        pronoun = 'Anda';
                    }
                }

                contacts.push({
                    id,
                    nama,
                    profileUrl,
                    phoneNumber,
                    division,
                    pin,
                    role,
                    sapaan,
                    pronoun,
                    originalStatus: originalStatus === '-' || originalStatus === '' ? 'Pending' : originalStatus
                });
            }

            showToast('Berhasil', `Berhasil memuat ${contacts.length} data karyawan.`, 'success');
            
            // Populate preview selector
            if (previewEmployeeSelect) {
                previewEmployeeSelect.innerHTML = contacts.map((c, idx) => {
                    return `<option value="${idx}">${c.nama} (${c.role || 'No Role'})</option>`;
                }).join('');
            }

            renderTable();
            updateStats();
            updatePreview();

        } catch (error) {
            console.error('Fetch error:', error);
            showToast('Gagal Memuat Data', `Error: ${error.message}. Pastikan spreadsheet di-share ke public.`, 'warning');
            contactsBody.innerHTML = `
                <tr>
                    <td colspan="6" class="table-loading" style="color: var(--danger);">
                        <i class="fa-solid fa-circle-exclamation" style="font-size: 2rem; margin-bottom: 1rem; display: block;"></i>
                        <span>Gagal memuat data. Periksa konsol browser atau URL spreadsheet Anda.</span>
                    </td>
                </tr>
            `;
        }
    }

    // --- Phone Number Helper Modal Logic ---
    function showPhoneModal(contact, messageText, tgUrl, webUrl) {
        modalEmployeeName.textContent = contact.nama;
        modalTextPreview.textContent = messageText;
        instructionModal.style.display = 'flex';
        
        // Define action for Open button
        modalBtnOpen.onclick = () => {
            // Try opening tg:// protocol first via temporary iframe
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.src = tgUrl;
            document.body.appendChild(iframe);
            
            setTimeout(() => {
                document.body.removeChild(iframe);
            }, 1000);
            
            // Also open web url in a new tab
            setTimeout(() => {
                window.open(webUrl, '_blank');
            }, 100);
            
            instructionModal.style.display = 'none';
        };
        
        // Define action for Copy button
        modalBtnCopy.onclick = () => {
            navigator.clipboard.writeText(messageText).then(() => {
                showToast('Disalin', 'Pesan disalin ke clipboard!', 'success');
            }).catch(err => {
                showToast('Gagal', 'Gagal menyalin pesan.', 'warning');
            });
        };
    }

    // Modal Close Listeners
    modalClose.addEventListener('click', () => {
        instructionModal.style.display = 'none';
    });

    instructionModal.addEventListener('click', (e) => {
        if (e.target === instructionModal) {
            instructionModal.style.display = 'none';
        }
    });

    // --- Open Telegram & Copy Message ---
    window.sendTelegramMessage = function(contactId) {
        const contact = contacts.find(c => c.id === contactId);
        if (!contact) return;

        const messageText = compileTemplate(templateInput.value, contact);
        const hasProfileUrl = contact.profileUrl && contact.profileUrl !== '-';

        if (hasProfileUrl) {
            // Clean up profile url to extract username
            let username = contact.profileUrl.trim();
            if (username.startsWith('@')) {
                username = username.substring(1);
            } else if (username.includes('t.me/')) {
                const parts = username.split('t.me/');
                username = parts[parts.length - 1].split('?')[0].split('/')[0];
            }
            
            // For username, we can put message directly in the URL
            const encodedText = encodeURIComponent(messageText);
            const tgUrl = `https://t.me/${username}?text=${encodedText}`;
            
            // Copy message first just in case
            navigator.clipboard.writeText(messageText).then(() => {
                showToast('Pesan Disalin & Membuka Telegram', `Mengirim PIN untuk ${contact.nama} via Username @${username}`, 'success');
                saveStatus(contact.id, 'Terkirim');
                renderTable();
                
                // Open link
                window.open(tgUrl, '_blank');
            }).catch(err => {
                console.error('Failed to copy text: ', err);
                window.open(tgUrl, '_blank');
            });
        } else if (contact.phoneNumber && contact.phoneNumber !== '-') {
            // Clean up phone number: keep only numbers and plus sign
            let phone = contact.phoneNumber.replace(/[^\d+]/g, '');
            if (phone.startsWith('0')) {
                phone = '+62' + phone.substring(1);
            } else if (phone.startsWith('62') && !phone.startsWith('+')) {
                phone = '+' + phone;
            }

            const cleanPhone = phone.replace('+', '');
            const tgUrl = `tg://resolve?phone=${cleanPhone}`;
            const webUrl = `https://t.me/+${cleanPhone}`;

            navigator.clipboard.writeText(messageText).then(() => {
                showToast('Pesan Disalin!', `PIN ${contact.nama} disalin ke clipboard.`, 'success');
                saveStatus(contact.id, 'Terkirim');
                renderTable();
                
                // Show instruction modal
                showPhoneModal(contact, messageText, tgUrl, webUrl);
            }).catch(err => {
                console.error('Failed to copy text: ', err);
                showToast('Menyalin Manual', 'Gagal menyalin otomatis, menampilkan menu copy-paste...', 'warning');
                showPhoneModal(contact, messageText, tgUrl, webUrl);
            });
        } else {
            showToast('Gagal', 'Karyawan ini tidak memiliki Profile URL maupun Phone Number!', 'warning');
        }
    };

    // --- Toggle Status Manually ---
    window.toggleStatus = function(contactId) {
        const contact = contacts.find(c => c.id === contactId);
        if (!contact) return;

        const savedStatuses = getSavedStatuses();
        const currentStatus = savedStatuses[contact.id] || contact.originalStatus;
        const newStatus = currentStatus === 'Terkirim' ? 'Pending' : 'Terkirim';

        saveStatus(contact.id, newStatus);
        renderTable();
        showToast('Status Diperbarui', `Status ${contact.nama} diubah menjadi ${newStatus}`, 'info');
    };

    // --- Render Table ---
    function renderTable() {
        const savedStatuses = getSavedStatuses();
        
        // Filter & Search
        const filteredContacts = contacts.filter(c => {
            const currentStatus = savedStatuses[c.id] || c.originalStatus;
            
            // Filter by Status Tab
            if (activeFilter === 'pending' && currentStatus !== 'Pending') return false;
            if (activeFilter === 'sent' && currentStatus !== 'Terkirim') return false;
            
            // Search query filter
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                const matchName = c.nama.toLowerCase().includes(q);
                const matchDiv = c.division.toLowerCase().includes(q);
                const matchRole = c.role.toLowerCase().includes(q);
                return matchName || matchDiv || matchRole;
            }
            
            return true;
        });

        if (filteredContacts.length === 0) {
            contactsBody.innerHTML = `
                <tr>
                    <td colspan="6" class="table-loading">
                        <i class="fa-solid fa-folder-open" style="font-size: 2rem; margin-bottom: 1rem; display: block; color: var(--text-muted);"></i>
                        <span>Tidak ada data karyawan yang cocok dengan filter.</span>
                    </td>
                </tr>
            `;
            return;
        }

        contactsBody.innerHTML = filteredContacts.map(c => {
            const currentStatus = savedStatuses[c.id] || c.originalStatus;
            const hasProfileUrl = c.profileUrl && c.profileUrl !== '-';
            const hasPhone = c.phoneNumber && c.phoneNumber !== '-';
            
            let methodHtml = '';
            if (hasProfileUrl) {
                methodHtml = `<span class="badge-delivery tg-username"><i class="fa-brands fa-telegram"></i> ${c.profileUrl}</span>`;
            } else if (hasPhone) {
                methodHtml = `<span class="badge-delivery tg-phone"><i class="fa-solid fa-phone"></i> ${c.phoneNumber}</span>`;
            } else {
                methodHtml = `<span class="badge-delivery" style="background: var(--danger-light); color: var(--danger); border: 1px solid rgba(239, 68, 68, 0.2);"><i class="fa-solid fa-circle-xmark"></i> Tidak Ada Kontak</span>`;
            }

            const statusClass = currentStatus === 'Terkirim' ? 'status-sent' : 'status-pending';
            const statusIcon = currentStatus === 'Terkirim' ? '<i class="fa-solid fa-circle-check"></i>' : '<i class="fa-solid fa-clock"></i>';

            const actionBtn = (hasProfileUrl || hasPhone) 
                ? `<button onclick="sendTelegramMessage('${c.id}')" class="btn btn-primary btn-sm">
                      <i class="fa-solid fa-paper-plane"></i> Kirim
                   </button>`
                : `<button class="btn btn-secondary btn-sm" disabled style="opacity: 0.5; cursor: not-allowed;">
                      <i class="fa-solid fa-ban"></i> N/A
                   </button>`;

            return `
                <tr>
                    <td>
                        <div class="cell-name-container">
                            <span class="cell-name">${c.nama}</span>
                            <span class="cell-subtext">ID: ${c.id}</span>
                        </div>
                    </td>
                    <td>
                        <div class="cell-name-container">
                            <span class="cell-name" style="font-size: 0.85rem; font-weight: 500;">${c.division}</span>
                            <span class="cell-subtext">${c.role}</span>
                        </div>
                    </td>
                    <td>${methodHtml}</td>
                    <td><span class="cell-pin">${c.pin}</span></td>
                    <td>
                        <span onclick="toggleStatus('${c.id}')" class="status-pill ${statusClass}">
                            ${statusIcon} ${currentStatus}
                        </span>
                    </td>
                    <td>${actionBtn}</td>
                </tr>
            `;
        }).join('');
    }

    // --- Search & Filter Listeners ---
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderTable();
    });

    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeFilter = tab.getAttribute('data-filter');
            renderTable();
        });
    });

    btnRefresh.addEventListener('click', fetchSheetData);

    // --- Initialize ---
    fetchSheetData();
});
