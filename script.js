// ===========================
// VARIABEL GLOBAL
// ===========================
let draggedElement = null;
let sourceContainer = null;
let currentTheme = 'default';
let isDarkMode = false;
let customSubjects = [];

// Default settings
let scheduleSettings = {
    startTime: '07:00',
    lessonDuration: 45,
    totalLessons: 10,
    firstBreakAfter: 4,
    firstBreakDuration: 15,
    lunchBreakAfter: 8,
    lunchBreakDuration: 30
};

const days = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
const dayNames = {
    'senin': 'Senin',
    'selasa': 'Selasa',
    'rabu': 'Rabu',
    'kamis': 'Kamis',
    'jumat': 'Jumat',
    'sabtu': 'Sabtu'
};

// ===========================
// FUNGSI WAKTU
// ===========================
function addMinutes(time, minutes) {
    const [hours, mins] = time.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, mins, 0);
    date.setMinutes(date.getMinutes() + minutes);
    
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
}

function formatTimeRange(startTime, duration) {
    const endTime = addMinutes(startTime, duration);
    return `${startTime} - ${endTime}`;
}

// ===========================
// GENERATE TABEL JADWAL
// ===========================
function generateScheduleTable() {
    const tbody = document.getElementById('scheduleBody');
    tbody.innerHTML = '';
    
    let currentTime = scheduleSettings.startTime;
    let lessonCount = 0;
    
    for (let i = 0; i < scheduleSettings.totalLessons; i++) {
        lessonCount++;
        
        // Buat row untuk pelajaran
        const row = document.createElement('tr');
        
        // Kolom waktu
        const timeCell = document.createElement('td');
        timeCell.className = 'time-cell';
        timeCell.textContent = formatTimeRange(currentTime, scheduleSettings.lessonDuration);
        row.appendChild(timeCell);
        
        // Kolom untuk setiap hari (termasuk Sabtu)
        days.forEach(day => {
            const cell = document.createElement('td');
            cell.className = 'drop-zone';
            cell.dataset.day = day;
            cell.dataset.time = currentTime;
            row.appendChild(cell);
        });
        
        tbody.appendChild(row);
        
        // Update waktu untuk pelajaran berikutnya
        currentTime = addMinutes(currentTime, scheduleSettings.lessonDuration);
        
        // Tambahkan istirahat pertama
        if (scheduleSettings.firstBreakAfter > 0 && 
            lessonCount === scheduleSettings.firstBreakAfter && 
            scheduleSettings.firstBreakDuration > 0) {
            const breakRow = document.createElement('tr');
            breakRow.className = 'break-row';
            
            const breakTimeCell = document.createElement('td');
            breakTimeCell.className = 'time-cell';
            breakTimeCell.textContent = formatTimeRange(currentTime, scheduleSettings.firstBreakDuration);
            breakRow.appendChild(breakTimeCell);
            
            const breakCell = document.createElement('td');
            breakCell.className = 'break-cell';
            breakCell.colSpan = 6; // Sekarang 6 hari (termasuk Sabtu)
            breakCell.innerHTML = '☕ ISTIRAHAT';
            breakRow.appendChild(breakCell);
            
            tbody.appendChild(breakRow);
            currentTime = addMinutes(currentTime, scheduleSettings.firstBreakDuration);
        }
        
        // Tambahkan istirahat siang
        if (scheduleSettings.lunchBreakAfter > 0 && 
            lessonCount === scheduleSettings.lunchBreakAfter && 
            scheduleSettings.lunchBreakDuration > 0) {
            const breakRow = document.createElement('tr');
            breakRow.className = 'break-row';
            
            const breakTimeCell = document.createElement('td');
            breakTimeCell.className = 'time-cell';
            breakTimeCell.textContent = formatTimeRange(currentTime, scheduleSettings.lunchBreakDuration);
            breakRow.appendChild(breakTimeCell);
            
            const breakCell = document.createElement('td');
            breakCell.className = 'break-cell';
            breakCell.colSpan = 6;
            breakCell.innerHTML = '🍱 ISTIRAHAT SIANG';
            breakRow.appendChild(breakCell);
            
            tbody.appendChild(breakRow);
            currentTime = addMinutes(currentTime, scheduleSettings.lunchBreakDuration);
        }
    }
    
    // Setup drag events untuk drop zones yang baru dibuat
    setupDropZones();
}

// ===========================
// LOAD PENGATURAN DARI LOCALSTORAGE
// ===========================
function loadSettings() {
    const savedSettings = localStorage.getItem('scheduleSettings');
    if (savedSettings) {
        scheduleSettings = JSON.parse(savedSettings);
    }
    
    // Update input fields
    document.getElementById('startTime').value = scheduleSettings.startTime;
    document.getElementById('lessonDuration').value = scheduleSettings.lessonDuration;
    document.getElementById('totalLessons').value = scheduleSettings.totalLessons;
    document.getElementById('firstBreakAfter').value = scheduleSettings.firstBreakAfter;
    document.getElementById('firstBreakDuration').value = scheduleSettings.firstBreakDuration;
    document.getElementById('lunchBreakAfter').value = scheduleSettings.lunchBreakAfter;
    document.getElementById('lunchBreakDuration').value = scheduleSettings.lunchBreakDuration;
}

// ===========================
// SIMPAN PENGATURAN KE LOCALSTORAGE
// ===========================
function saveSettings() {
    scheduleSettings = {
        startTime: document.getElementById('startTime').value,
        lessonDuration: parseInt(document.getElementById('lessonDuration').value),
        totalLessons: parseInt(document.getElementById('totalLessons').value),
        firstBreakAfter: parseInt(document.getElementById('firstBreakAfter').value),
        firstBreakDuration: parseInt(document.getElementById('firstBreakDuration').value),
        lunchBreakAfter: parseInt(document.getElementById('lunchBreakAfter').value),
        lunchBreakDuration: parseInt(document.getElementById('lunchBreakDuration').value)
    };
    
    localStorage.setItem('scheduleSettings', JSON.stringify(scheduleSettings));
}

// ===========================
// LOAD JADWAL DARI LOCALSTORAGE
// ===========================
function loadSchedule() {
    const savedSchedule = localStorage.getItem('jadwalPelajaran');
    if (savedSchedule) {
        const schedule = JSON.parse(savedSchedule);
        
        // Populate schedule from saved data
        Object.keys(schedule).forEach(key => {
            const [day, time] = key.split('_');
            const cell = document.querySelector(`[data-day="${day}"][data-time="${time}"]`);
            
            if (cell && schedule[key]) {
                createScheduledSubject(cell, schedule[key]);
            }
        });
    }
}

// ===========================
// SIMPAN JADWAL KE LOCALSTORAGE
// ===========================
function saveSchedule() {
    const schedule = {};
    const dropZones = document.querySelectorAll('.drop-zone');
    
    dropZones.forEach(zone => {
        const day = zone.dataset.day;
        const time = zone.dataset.time;
        const scheduledSubject = zone.querySelector('.scheduled-subject');
        
        if (scheduledSubject) {
            const subjectName = scheduledSubject.dataset.subject;
            schedule[`${day}_${time}`] = subjectName;
        }
    });
    
    localStorage.setItem('jadwalPelajaran', JSON.stringify(schedule));
}

// ===========================
// BUAT ELEMEN PELAJARAN TERJADWAL
// ===========================
function createScheduledSubject(cell, subjectName) {
    // Hapus konten lama jika ada
    cell.innerHTML = '';
    
    // Buat elemen baru
    const subjectDiv = document.createElement('div');
    subjectDiv.className = 'scheduled-subject';
    subjectDiv.draggable = true;
    subjectDiv.dataset.subject = subjectName;
    
    // Ambil icon dari daftar mata pelajaran
    const originalSubject = document.querySelector(`.subject-item[data-subject="${subjectName}"]`);
    const icon = originalSubject ? originalSubject.querySelector('.subject-icon').textContent : '📚';
    
    subjectDiv.innerHTML = `
        <span>${icon}</span>
        <span>${subjectName}</span>
        <button class="delete-btn" onclick="deleteSubject(this)">✕</button>
    `;
    
    cell.appendChild(subjectDiv);
    
    // Tambahkan drag event untuk scheduled subject
    setupDragEvents(subjectDiv);
}

// ===========================
// HAPUS PELAJARAN
// ===========================
function deleteSubject(button) {
    const scheduledSubject = button.closest('.scheduled-subject');
    const cell = scheduledSubject.closest('.drop-zone');
    
    // Animasi sebelum hapus
    scheduledSubject.style.transform = 'scale(0)';
    scheduledSubject.style.opacity = '0';
    
    setTimeout(() => {
        cell.innerHTML = '';
        saveSchedule();
    }, 300);
}

// ===========================
// SETUP DRAG EVENTS
// ===========================
function setupDragEvents(element) {
    element.addEventListener('dragstart', handleDragStart);
    element.addEventListener('dragend', handleDragEnd);
}

function setupDropZones() {
    const dropZones = document.querySelectorAll('.drop-zone');
    dropZones.forEach(zone => {
        zone.addEventListener('dragover', handleDragOver);
        zone.addEventListener('dragenter', handleDragEnter);
        zone.addEventListener('dragleave', handleDragLeave);
        zone.addEventListener('drop', handleDrop);
    });
}

// ===========================
// DRAG START
// ===========================
function handleDragStart(e) {
    draggedElement = this;
    sourceContainer = this.parentElement;
    
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
}

// ===========================
// DRAG END
// ===========================
function handleDragEnd(e) {
    this.classList.remove('dragging');
    
    // Hapus highlight dari semua drop zones
    document.querySelectorAll('.drop-zone').forEach(zone => {
        zone.classList.remove('drag-over');
    });
    
    document.querySelector('.trash-area').classList.remove('drag-over');
}

// ===========================
// DRAG OVER
// ===========================
function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    
    e.dataTransfer.dropEffect = 'move';
    return false;
}

// ===========================
// DRAG ENTER
// ===========================
function handleDragEnter(e) {
    this.classList.add('drag-over');
}

// ===========================
// DRAG LEAVE
// ===========================
function handleDragLeave(e) {
    this.classList.remove('drag-over');
}

// ===========================
// DROP
// ===========================
function handleDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }
    
    this.classList.remove('drag-over');
    
    if (draggedElement) {
        // Jika drop dari daftar mata pelajaran
        if (draggedElement.classList.contains('subject-item')) {
            const subjectName = draggedElement.dataset.subject;
            createScheduledSubject(this, subjectName);
        }
        // Jika drop dari jadwal (pindah pelajaran)
        else if (draggedElement.classList.contains('scheduled-subject')) {
            // Hapus dari tempat lama
            if (sourceContainer && sourceContainer.classList.contains('drop-zone')) {
                sourceContainer.innerHTML = '';
            }
            
            // Tambah ke tempat baru
            const subjectName = draggedElement.dataset.subject;
            createScheduledSubject(this, subjectName);
        }
        
        saveSchedule();
        
        // Animasi
        this.classList.add('pulse');
        setTimeout(() => this.classList.remove('pulse'), 500);
    }
    
    return false;
}

// ===========================
// TRASH DROP
// ===========================
function handleTrashDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }
    
    this.classList.remove('drag-over');
    
    if (draggedElement && draggedElement.classList.contains('scheduled-subject')) {
        // Hapus dari jadwal
        if (sourceContainer && sourceContainer.classList.contains('drop-zone')) {
            draggedElement.style.transform = 'scale(0) rotate(360deg)';
            draggedElement.style.opacity = '0';
            
            setTimeout(() => {
                sourceContainer.innerHTML = '';
                saveSchedule();
            }, 300);
        }
    }
    
    return false;
}

// ===========================
// RESET JADWAL
// ===========================
function resetSchedule() {
    if (confirm('Apakah Anda yakin ingin menghapus semua jadwal?')) {
        const dropZones = document.querySelectorAll('.drop-zone');
        
        dropZones.forEach(zone => {
            const scheduledSubject = zone.querySelector('.scheduled-subject');
            if (scheduledSubject) {
                scheduledSubject.style.transform = 'scale(0)';
                scheduledSubject.style.opacity = '0';
            }
        });
        
        setTimeout(() => {
            dropZones.forEach(zone => {
                zone.innerHTML = '';
            });
            
            localStorage.removeItem('jadwalPelajaran');
            alert('Jadwal berhasil direset!');
        }, 300);
    }
}

// ===========================
// MODAL FUNCTIONS
// ===========================
function openModal() {
    const modal = document.getElementById('settingsModal');
    modal.classList.add('show');
}

function closeModal() {
    const modal = document.getElementById('settingsModal');
    modal.classList.remove('show');
}

function applySettings() {
    saveSettings();
    
    // Simpan jadwal lama
    const oldSchedule = localStorage.getItem('jadwalPelajaran');
    
    // Generate tabel baru
    generateScheduleTable();
    
    // Load ulang jadwal (akan otomatis menyesuaikan dengan slot yang tersedia)
    if (oldSchedule) {
        loadSchedule();
    }
    
    closeModal();
    alert('Pengaturan berhasil diterapkan!');
}

// ===========================
// INISIALISASI
// ===========================
function init() {
    // Load theme
    loadTheme();
    
    // Load pengaturan
    loadSettings();
    
    // Generate tabel jadwal
    generateScheduleTable();
    
    // Load jadwal yang tersimpan
    loadSchedule();
    
    // Load custom subjects
    loadCustomSubjects();
    
    // Load notes
    loadNotes();
    
    // Setup drag untuk daftar mata pelajaran
    const subjects = document.querySelectorAll('.subject-item');
    subjects.forEach(subject => {
        setupDragEvents(subject);
    });
    
    // Setup trash area
    const trashArea = document.getElementById('trashArea');
    trashArea.addEventListener('dragover', handleDragOver);
    trashArea.addEventListener('dragenter', handleDragEnter);
    trashArea.addEventListener('dragleave', handleDragLeave);
    trashArea.addEventListener('drop', handleTrashDrop);
    
    // Setup buttons - Header
    document.getElementById('resetBtn')?.addEventListener('click', resetSchedule);
    document.getElementById('settingsBtn')?.addEventListener('click', openModal);
    document.getElementById('exportBtn')?.addEventListener('click', exportSchedule);
    document.getElementById('importBtn')?.addEventListener('click', importSchedule);
    document.getElementById('printBtn')?.addEventListener('click', printSchedule);
    document.getElementById('statsBtn')?.addEventListener('click', showStatistics);
    document.getElementById('themeToggle')?.addEventListener('click', toggleDarkMode);
    
    // Setup buttons - Subject Panel
    document.getElementById('addSubjectBtn')?.addEventListener('click', showAddSubjectModal);
    document.getElementById('colorThemeBtn')?.addEventListener('click', showColorThemeModal);
    document.getElementById('searchSubject')?.addEventListener('input', (e) => searchSubject(e.target.value));
    
    // Setup buttons - Schedule Tools
    document.getElementById('templateBtn')?.addEventListener('click', showTemplateModal);
    document.getElementById('copyDayBtn')?.addEventListener('click', showCopyDayModal);
    document.getElementById('clearDayBtn')?.addEventListener('click', clearDay);
    document.getElementById('autoFillBtn')?.addEventListener('click', autoFillSchedule);
    
    // Setup buttons - Notes
    document.getElementById('toggleNotes')?.addEventListener('click', toggleNotes);
    document.getElementById('notesArea')?.addEventListener('input', () => {
        updateNotesCounter();
        saveNotes();
    });
    document.getElementById('clearNotes')?.addEventListener('click', clearNotes);
    
    // Setup modal closes
    document.querySelector('.close-modal')?.addEventListener('click', closeModal);
    document.getElementById('applySettings')?.addEventListener('click', applySettings);
    
    // Setup import file
    document.getElementById('importFile')?.addEventListener('change', handleImport);
    
    // Setup Add Subject Modal
    document.getElementById('addNewSubject')?.addEventListener('click', addCustomSubject);
    
    // Setup Copy Day Modal
    document.getElementById('executeCopy')?.addEventListener('click', executeCopyDay);
    
    // Close modals when clicking outside
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    });
    
    // Initial counters
    updateSubjectCount();
    updateScheduleCounter();
    updateNotesCounter();
    updateLastModified();
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl+E: Export
        if (e.ctrlKey && e.key === 'e') {
            e.preventDefault();
            exportSchedule();
        }
        // Ctrl+P: Print
        if (e.ctrlKey && e.key === 'p') {
            e.preventDefault();
            printSchedule();
        }
        // Ctrl+S: Save (already auto-saved)
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            showNotification('💾 Jadwal tersimpan otomatis!', 'info');
        }
    });
}

// ===========================
// JALANKAN SAAT DOM LOADED
// ===========================
document.addEventListener('DOMContentLoaded', init);

// ===========================
// EXPORT FUNCTIONS FOR HTML
// ===========================
window.deleteSubject = deleteSubject;
window.deleteCustomSubject = deleteCustomSubject;
window.closeStatsModal = closeStatsModal;
window.closeTemplateModal = closeTemplateModal;
window.closeCopyDayModal = closeCopyDayModal;
window.closeAddSubjectModal = closeAddSubjectModal;
window.closeColorThemeModal = closeColorThemeModal;
window.applyTemplate = applyTemplate;
window.applyColorTheme = applyColorTheme;

// ===========================
// FITUR TAMBAHAN
// ===========================

// Dark Mode Toggle
function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode');
    const icon = document.querySelector('.theme-icon');
    icon.textContent = isDarkMode ? '☀️' : '🌙';
    localStorage.setItem('darkMode', isDarkMode);
    updateLastModified();
}

// Export Jadwal
function exportSchedule() {
    const data = {
        schedule: JSON.parse(localStorage.getItem('jadwalPelajaran') || '{}'),
        settings: scheduleSettings,
        notes: document.getElementById('notesArea')?.value || '',
        customSubjects: customSubjects,
        theme: currentTheme,
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jadwal-pelajaran-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    showNotification('✅ Jadwal berhasil di-export!', 'success');
}

// Import Jadwal
function importSchedule() {
    document.getElementById('importFile').click();
}

function handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            
            // Restore schedule
            if (data.schedule) {
                localStorage.setItem('jadwalPelajaran', JSON.stringify(data.schedule));
            }
            
            // Restore settings
            if (data.settings) {
                scheduleSettings = data.settings;
                localStorage.setItem('scheduleSettings', JSON.stringify(scheduleSettings));
                loadSettings();
            }
            
            // Restore notes
            if (data.notes && document.getElementById('notesArea')) {
                document.getElementById('notesArea').value = data.notes;
                localStorage.setItem('scheduleNotes', data.notes);
            }
            
            // Restore custom subjects
            if (data.customSubjects) {
                customSubjects = data.customSubjects;
                localStorage.setItem('customSubjects', JSON.stringify(customSubjects));
            }
            
            // Restore theme
            if (data.theme) {
                applyColorTheme(data.theme);
            }
            
            // Regenerate table and reload
            generateScheduleTable();
            loadSchedule();
            loadCustomSubjects();
            
            showNotification('✅ Jadwal berhasil di-import!', 'success');
        } catch (error) {
            showNotification('❌ File tidak valid!', 'error');
        }
    };
    reader.readAsText(file);
}

// Print Jadwal
function printSchedule() {
    window.print();
}

// Show Statistics
function showStatistics() {
    const modal = document.getElementById('statsModal');
    if (!modal) return;
    
    const schedule = JSON.parse(localStorage.getItem('jadwalPelajaran') || '{}');
    const totalScheduled = Object.keys(schedule).length;
    const totalSlots = days.length * scheduleSettings.totalLessons;
    const completion = totalSlots > 0 ? Math.round((totalScheduled / totalSlots) * 100) : 0;
    
    // Count per day
    const perDay = {};
    days.forEach(day => perDay[day] = 0);
    
    Object.keys(schedule).forEach(key => {
        const day = key.split('_')[0];
        if (perDay[day] !== undefined) perDay[day]++;
    });
    
    const avgPerDay = totalScheduled > 0 ? (totalScheduled / days.length).toFixed(1) : 0;
    const totalHours = (totalScheduled * scheduleSettings.lessonDuration / 60).toFixed(1);
    
    // Update stats
    document.getElementById('totalScheduled').textContent = totalScheduled;
    document.getElementById('totalHours').textContent = totalHours + ' jam';
    document.getElementById('avgPerDay').textContent = avgPerDay;
    document.getElementById('completion').textContent = completion + '%';
    
    // Generate chart
    let chartHTML = '<div class="day-stats">';
    days.forEach(day => {
        const percentage = scheduleSettings.totalLessons > 0 ? 
            Math.round((perDay[day] / scheduleSettings.totalLessons) * 100) : 0;
        chartHTML += `
            <div class="day-stat">
                <div class="day-label">${dayNames[day]}</div>
                <div class="day-bar-container">
                    <div class="day-bar" style="width: ${percentage}%"></div>
                </div>
                <div class="day-count">${perDay[day]} / ${scheduleSettings.totalLessons}</div>
            </div>
        `;
    });
    chartHTML += '</div>';
    
    document.getElementById('statsChart').innerHTML = chartHTML;
    
    // Subject distribution
    const subjectCount = {};
    Object.values(schedule).forEach(subject => {
        subjectCount[subject] = (subjectCount[subject] || 0) + 1;
    });
    
    let detailsHTML = '<h4>📚 Distribusi Mata Pelajaran</h4>';
    Object.entries(subjectCount)
        .sort((a, b) => b[1] - a[1])
        .forEach(([subject, count]) => {
            detailsHTML += `
                <div class="detail-row">
                    <span>${subject}</span>
                    <strong>${count} jam</strong>
                </div>
            `;
        });
    
    document.getElementById('statsDetails').innerHTML = detailsHTML;
    
    modal.classList.add('show');
}

// Template Functions
function showTemplateModal() {
    const modal = document.getElementById('templateModal');
    if (modal) modal.classList.add('show');
}

function applyTemplate(templateName) {
    const templates = {
        'sma-ipa': {
            senin: ['Matematika', 'Fisika', 'Kimia', 'Biologi', 'Bahasa Indonesia', 'Bahasa Inggris'],
            selasa: ['Matematika', 'Fisika', 'Biologi', 'Kimia', 'Sejarah', 'Olahraga'],
            rabu: ['Matematika', 'Kimia', 'Fisika', 'Biologi', 'Bahasa Inggris', 'Informatika'],
            kamis: ['Matematika', 'Biologi', 'Kimia', 'Fisika', 'Agama', 'Seni Budaya'],
            jumat: ['Matematika', 'Fisika', 'Biologi', 'Bahasa Indonesia', 'Geografi'],
            sabtu: ['Informatika', 'Bahasa Inggris', 'Sejarah', 'Olahraga']
        },
        'sma-ips': {
            senin: ['Matematika', 'Ekonomi', 'Geografi', 'Sosiologi', 'Bahasa Indonesia', 'Bahasa Inggris'],
            selasa: ['Matematika', 'Sejarah', 'Geografi', 'Ekonomi', 'Agama', 'Olahraga'],
            rabu: ['Matematika', 'Ekonomi', 'Sosiologi', 'Sejarah', 'Bahasa Inggris', 'Informatika'],
            kamis: ['Matematika', 'Geografi', 'Ekonomi', 'Sejarah', 'Agama', 'Seni Budaya'],
            jumat: ['Ekonomi', 'Sosiologi', 'Geografi', 'Bahasa Indonesia', 'Sejarah'],
            sabtu: ['Informatika', 'Bahasa Inggris', 'Ekonomi', 'Olahraga']
        },
        'smp': {
            senin: ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'IPA', 'IPS', 'Agama'],
            selasa: ['Matematika', 'IPA', 'Bahasa Indonesia', 'IPS', 'Seni Budaya', 'Olahraga'],
            rabu: ['Matematika', 'Bahasa Inggris', 'IPA', 'IPS', 'Informatika', 'Agama'],
            kamis: ['Matematika', 'Bahasa Indonesia', 'IPA', 'Bahasa Inggris', 'Seni Budaya', 'IPS'],
            jumat: ['Matematika', 'IPA', 'Bahasa Indonesia', 'IPS', 'Bahasa Inggris'],
            sabtu: ['Olahraga', 'Informatika', 'Agama', 'Seni Budaya']
        },
        'kuliah': {
            senin: ['Matematika', 'Fisika', 'Bahasa Inggris'],
            selasa: ['Informatika', 'Matematika'],
            rabu: ['Fisika', 'Bahasa Inggris', 'Informatika'],
            kamis: ['Matematika', 'Informatika'],
            jumat: ['Fisika', 'Bahasa Inggris'],
            sabtu: []
        }
    };
    
    const template = templates[templateName];
    if (!template) return;
    
    if (!confirm('Template akan menimpa jadwal yang ada. Lanjutkan?')) return;
    
    // Clear current schedule
    localStorage.removeItem('jadwalPelajaran');
    
    // Apply template
    const dropZones = document.querySelectorAll('.drop-zone');
    dropZones.forEach(zone => zone.innerHTML = '');
    
    days.forEach(day => {
        const subjects = template[day] || [];
        subjects.forEach((subject, index) => {
            const zones = document.querySelectorAll(`[data-day="${day}"]`);
            if (zones[index]) {
                createScheduledSubject(zones[index], subject);
            }
        });
    });
    
    saveSchedule();
    closeTemplateModal();
    showNotification('✅ Template berhasil diterapkan!', 'success');
}

// Copy Day
function showCopyDayModal() {
    const modal = document.getElementById('copyDayModal');
    if (modal) modal.classList.add('show');
}

function executeCopyDay() {
    const fromDay = document.getElementById('copyFromDay').value;
    const toDay = document.getElementById('copyToDay').value;
    
    if (fromDay === toDay) {
        showNotification('⚠️ Pilih hari yang berbeda!', 'warning');
        return;
    }
    
    const schedule = JSON.parse(localStorage.getItem('jadwalPelajaran') || '{}');
    
    // Clear target day
    Object.keys(schedule).forEach(key => {
        if (key.startsWith(toDay + '_')) {
            delete schedule[key];
        }
    });
    
    // Copy from source
    Object.keys(schedule).forEach(key => {
        if (key.startsWith(fromDay + '_')) {
            const time = key.split('_')[1];
            schedule[`${toDay}_${time}`] = schedule[key];
        }
    });
    
    localStorage.setItem('jadwalPelajaran', JSON.stringify(schedule));
    
    // Reload
    generateScheduleTable();
    loadSchedule();
    
    closeCopyDayModal();
    showNotification(`✅ Jadwal ${dayNames[fromDay]} disalin ke ${dayNames[toDay]}!`, 'success');
}

// Clear Day
function clearDay() {
    const day = prompt('Masukkan nama hari yang ingin dikosongkan (senin/selasa/rabu/kamis/jumat/sabtu):');
    if (!day || !days.includes(day.toLowerCase())) {
        showNotification('⚠️ Nama hari tidak valid!', 'warning');
        return;
    }
    
    if (!confirm(`Yakin ingin mengosongkan jadwal hari ${dayNames[day.toLowerCase()]}?`)) return;
    
    const schedule = JSON.parse(localStorage.getItem('jadwalPelajaran') || '{}');
    const normalizedDay = day.toLowerCase();
    
    Object.keys(schedule).forEach(key => {
        if (key.startsWith(normalizedDay + '_')) {
            delete schedule[key];
        }
    });
    
    localStorage.setItem('jadwalPelajaran', JSON.stringify(schedule));
    
    // Reload
    generateScheduleTable();
    loadSchedule();
    
    showNotification(`✅ Jadwal hari ${dayNames[normalizedDay]} berhasil dikosongkan!`, 'success');
}

// Auto Fill
function autoFillSchedule() {
    if (!confirm('Auto Fill akan mengisi slot kosong secara acak. Lanjutkan?')) return;
    
    const schedule = JSON.parse(localStorage.getItem('jadwalPelajaran') || '{}');
    const allSubjects = Array.from(document.querySelectorAll('.subject-item')).map(s => s.dataset.subject);
    
    const emptyZones = Array.from(document.querySelectorAll('.drop-zone')).filter(zone => {
        const key = `${zone.dataset.day}_${zone.dataset.time}`;
        return !schedule[key];
    });
    
    emptyZones.forEach(zone => {
        const randomSubject = allSubjects[Math.floor(Math.random() * allSubjects.length)];
        createScheduledSubject(zone, randomSubject);
    });
    
    saveSchedule();
    showNotification('✅ Jadwal berhasil diisi otomatis!', 'success');
}

// Add Custom Subject
function showAddSubjectModal() {
    const modal = document.getElementById('addSubjectModal');
    if (modal) modal.classList.add('show');
}

function addCustomSubject() {
    const name = document.getElementById('newSubjectName').value.trim();
    const icon = document.getElementById('newSubjectIcon').value.trim() || '📚';
    
    if (!name) {
        showNotification('⚠️ Nama pelajaran tidak boleh kosong!', 'warning');
        return;
    }
    
    // Check if exists
    const exists = document.querySelector(`[data-subject="${name}"]`);
    if (exists) {
        showNotification('⚠️ Pelajaran sudah ada!', 'warning');
        return;
    }
    
    customSubjects.push({ name, icon });
    localStorage.setItem('customSubjects', JSON.stringify(customSubjects));
    
    // Add to list
    const subjectsList = document.getElementById('subjectsList');
    const subjectItem = document.createElement('div');
    subjectItem.className = 'subject-item';
    subjectItem.draggable = true;
    subjectItem.dataset.subject = name;
    subjectItem.innerHTML = `
        <span class="subject-icon">${icon}</span>
        <span>${name}</span>
        <button class="subject-delete" onclick="deleteCustomSubject('${name}')">✕</button>
    `;
    subjectsList.appendChild(subjectItem);
    setupDragEvents(subjectItem);
    
    updateSubjectCount();
    
    document.getElementById('newSubjectName').value = '';
    document.getElementById('newSubjectIcon').value = '';
    
    closeAddSubjectModal();
    showNotification('✅ Pelajaran berhasil ditambahkan!', 'success');
}

function deleteCustomSubject(name) {
    if (!confirm(`Hapus mata pelajaran "${name}"?`)) return;
    
    customSubjects = customSubjects.filter(s => s.name !== name);
    localStorage.setItem('customSubjects', JSON.stringify(customSubjects));
    
    const element = document.querySelector(`[data-subject="${name}"]`);
    if (element) element.remove();
    
    updateSubjectCount();
    showNotification('✅ Pelajaran berhasil dihapus!', 'success');
}

function loadCustomSubjects() {
    const saved = localStorage.getItem('customSubjects');
    if (saved) {
        customSubjects = JSON.parse(saved);
        const subjectsList = document.getElementById('subjectsList');
        
        customSubjects.forEach(({ name, icon }) => {
            const subjectItem = document.createElement('div');
            subjectItem.className = 'subject-item';
            subjectItem.draggable = true;
            subjectItem.dataset.subject = name;
            subjectItem.innerHTML = `
                <span class="subject-icon">${icon}</span>
                <span>${name}</span>
                <button class="subject-delete" onclick="deleteCustomSubject('${name}')">✕</button>
            `;
            subjectsList.appendChild(subjectItem);
            setupDragEvents(subjectItem);
        });
    }
}

// Color Theme
function showColorThemeModal() {
    const modal = document.getElementById('colorThemeModal');
    if (modal) modal.classList.add('show');
}

function applyColorTheme(theme) {
    currentTheme = theme;
    document.body.className = document.body.className.split(' ').filter(c => !c.startsWith('theme-')).join(' ');
    if (theme !== 'default') {
        document.body.classList.add(`theme-${theme}`);
    }
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
    }
    localStorage.setItem('colorTheme', theme);
    closeColorThemeModal();
    showNotification('✅ Tema warna berhasil diubah!', 'success');
}

// Search Subject
function searchSubject(query) {
    const items = document.querySelectorAll('.subject-item');
    const lowerQuery = query.toLowerCase();
    
    items.forEach(item => {
        const text = item.textContent.toLowerCase();
        if (text.includes(lowerQuery)) {
            item.classList.remove('hidden');
        } else {
            item.classList.add('hidden');
        }
    });
    
    updateSubjectCount();
}

// Update Subject Count
function updateSubjectCount() {
    const visible = document.querySelectorAll('.subject-item:not(.hidden)').length;
    const counter = document.getElementById('subjectCounter');
    if (counter) {
        counter.textContent = `${visible} mata pelajaran`;
    }
}

// Update Schedule Counter
function updateScheduleCounter() {
    const schedule = JSON.parse(localStorage.getItem('jadwalPelajaran') || '{}');
    const count = Object.keys(schedule).length;
    const counter = document.getElementById('scheduleCounter');
    if (counter) {
        counter.textContent = `${count} pelajaran terjadwal`;
    }
}

// Update Last Modified
function updateLastModified() {
    const element = document.getElementById('lastUpdated');
    if (element) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        element.textContent = `Terakhir diubah: ${timeStr}`;
    }
}

// Notes Functions
function toggleNotes() {
    const content = document.getElementById('notesContent');
    const btn = document.getElementById('toggleNotes');
    if (content) {
        content.classList.toggle('expanded');
        btn.textContent = content.classList.contains('expanded') ? '▲' : '▼';
    }
}

function updateNotesCounter() {
    const textarea = document.getElementById('notesArea');
    const counter = document.getElementById('notesCounter');
    if (textarea && counter) {
        counter.textContent = `${textarea.value.length} karakter`;
    }
}

function saveNotes() {
    const textarea = document.getElementById('notesArea');
    if (textarea) {
        localStorage.setItem('scheduleNotes', textarea.value);
        updateLastModified();
    }
}

function loadNotes() {
    const textarea = document.getElementById('notesArea');
    const saved = localStorage.getItem('scheduleNotes');
    if (textarea && saved) {
        textarea.value = saved;
        updateNotesCounter();
    }
}

function clearNotes() {
    if (!confirm('Yakin ingin menghapus semua catatan?')) return;
    
    const textarea = document.getElementById('notesArea');
    if (textarea) {
        textarea.value = '';
        localStorage.removeItem('scheduleNotes');
        updateNotesCounter();
    }
}

// Show Notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#3b82f6'};
        color: white;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 10000;
        animation: slideIn 0.3s ease;
        font-weight: bold;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Modal Close Functions
function closeStatsModal() {
    document.getElementById('statsModal')?.classList.remove('show');
}

function closeTemplateModal() {
    document.getElementById('templateModal')?.classList.remove('show');
}

function closeCopyDayModal() {
    document.getElementById('copyDayModal')?.classList.remove('show');
}

function closeAddSubjectModal() {
    document.getElementById('addSubjectModal')?.classList.remove('show');
}

function closeColorThemeModal() {
    document.getElementById('colorThemeModal')?.classList.remove('show');
}

// Enhanced Save Schedule with counter update
const originalSaveSchedule = saveSchedule;
saveSchedule = function() {
    originalSaveSchedule();
    updateScheduleCounter();
    updateLastModified();
};

// Load Theme
function loadTheme() {
    const savedTheme = localStorage.getItem('colorTheme');
    if (savedTheme) {
        applyColorTheme(savedTheme);
    }
    
    const savedDarkMode = localStorage.getItem('darkMode');
    if (savedDarkMode === 'true') {
        isDarkMode = true;
        document.body.classList.add('dark-mode');
        const icon = document.querySelector('.theme-icon');
        if (icon) icon.textContent = '☀️';
    }
}