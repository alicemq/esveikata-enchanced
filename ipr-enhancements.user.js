// ==UserScript==
// @name         IPR esveikata.lt Enhancements
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Browsing enhancements for ipr.esveikata.lt - sortable table, advanced filters, name cleanup
// @author       Teletigras
// @match        https://ipr.esveikata.lt/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=esveikata.lt
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @updateURL    https://github.com/alicemq/esveikata-enchanced/raw/refs/heads/main/ipr-enhancements.user.js
// @downloadURL  https://github.com/alicemq/esveikata-enchanced/raw/refs/heads/main/ipr-enhancements.user.js
// ==/UserScript==

/**
 * IPR esveikata.lt Browsing Enhancements
 * 
 * FEATURES:
 * - Sortable search results table (click headers)
 * - Advanced filtering (payment, referral, children's services)
 * - Institution name cleanup (removes trailing "/")
 * - Smart sorting (ignores company abbreviations)
 * - Persistent filter preferences (localStorage)
 * - Pagination support (auto-applies filters to new results)
 * - Preserves row expansion after sorting
 * - Blocklist: hide institutions/services; edit via in-table 🚫 icons when edit is enabled
 * - Highlighting: color-highlight institutions (⭐) with configurable color
 * - Settings panel (right slide-in): edit toggles (✏️), visibility toggles, backup/restore/import/export
 * - Backup/Restore: export/import all settings (filters, blocklist, highlight) as JSON
 * 
 * IMPORTANT NOTES FOR DEVELOPERS:
 * 
 * 1. This script works with Angular dynamic content - elements can be added/removed at any time
 * 2. Physical DOM reordering is used (not CSS order) to preserve Angular's row expansion logic
 * 3. Multiple MutationObservers are used - be careful with disconnect/reconnect to avoid loops
 * 4. Filters are re-added if Angular removes them (common on logged-in page)
 * 5. All initialization functions are idempotent (safe to call multiple times)
 * 6. Configurable arrays at top for easy extension (keywords, abbreviations, prefixes)
 * 7. Uses inline styles with !important on <tr> and <td> for highlight to override site CSS
 * 
 * DOCUMENTATION:
 * - README.md: User guide and feature overview
 * - DEVELOPMENT_NOTES.md: Technical architecture and implementation details
 * - AI_HANDOFF.md: Quick context for AI developers
 * - INSTALL.md: Installation and troubleshooting guide
 * - QUICK_REFERENCE.md: User quick reference
 */

(function() {
    'use strict';

    // Add custom styles for sortable headers
    const style = document.createElement('style');
    style.textContent = `
        .sortable-header {
            cursor: pointer;
            user-select: none;
        }
        .sortable-header:hover {
            background-color: rgba(255, 255, 255, 0.1);
        }
        .sortable-header strong {
            display: inline-flex;
            align-items: center;
            justify-content: space-between;
            width: 100%;
        }
        .sort-indicator {
            margin-left: 8px;
            font-size: 12px;
            opacity: 0.5;
            flex-shrink: 0;
        }
        .sort-indicator.active {
            opacity: 1;
            font-weight: bold;
        }
        /* Filter group styles */
        .ipr-filter-group {
            display: flex;
            flex-direction: row;
            gap: 15px;
            align-items: flex-start;
            flex-wrap: wrap;
        }
        .ipr-filter-group-title {
            font-weight: bold;
            font-size: 13px;
            color:#f9fafb;
            min-width: 90px;
            padding-top: 2px;
        }
        .ipr-filter-option {
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .ipr-filter-option input[type="checkbox"] {
            cursor: pointer;
            width: 16px;
            height: 16px;
        }
        .ipr-filter-option label {
            cursor: pointer;
            margin: 0;
            font-size: 13px;
            user-select: none;
            color: #f9fafb;
        }
        .ipr-hidden-by-filter {
            display: none !important;
        }
        /* Settings icon */
        .ipr-settings-icon {
            cursor: pointer;
            font-size: 18px;
            color: #f9fafb;
            margin-left: 15px;
            opacity: 0.8;
            transition: opacity 0.2s;
            vertical-align: middle;
        }
        .ipr-settings-icon:hover {
            opacity: 1;
            transform: rotate(30deg);
            transition: transform 0.3s, opacity 0.2s;
        }
        /* Settings panel */
        .ipr-modal {
            position: fixed;
            top: 0;
            right: 0;
            width: 400px;
            height: 100vh;
            background: white;
            box-shadow: -4px 0 20px rgba(0, 0, 0, 0.3);
            z-index: 10000;
            display: flex;
            flex-direction: column;
            transform: translateX(0);
            transition: transform 0.3s ease;
        }
        .ipr-modal.closing {
            transform: translateX(100%);
        }
        .ipr-modal-header {
            padding: 20px;
            border-bottom: 1px solid #dee2e6;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .ipr-modal-title {
            font-size: 18px;
            font-weight: bold;
            margin: 0;
            color: #333;
        }
        .ipr-modal-close {
            background: none;
            border: none;
            font-size: 24px;
            cursor: pointer;
            color: #666;
            padding: 0;
            width: 30px;
            height: 30px;
            line-height: 1;
        }
        .ipr-modal-close:hover {
            color: #000;
        }
        .ipr-modal-body {
            padding: 20px;
            overflow-y: auto;
            flex: 1;
        }
        .ipr-modal-section {
            margin-bottom: 25px;
        }
        .ipr-modal-section-title {
            font-size: 15px;
            font-weight: bold;
            margin-bottom: 12px;
            color: #444;
        }
        .ipr-modal-toggle {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-bottom: 10px;
        }
        .ipr-modal-toggle input[type="checkbox"] {
            width: 18px;
            height: 18px;
            cursor: pointer;
        }
        .ipr-modal-toggle label {
            cursor: pointer;
            margin: 0;
            font-size: 14px;
            color: #333;
        }
        .ipr-blocked-list {
            max-height: 200px;
            overflow-y: auto;
            border: 1px solid #dee2e6;
            border-radius: 4px;
            padding: 10px;
            background-color: #f8f9fa;
        }
        .ipr-blocked-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 8px;
            margin-bottom: 5px;
            background: white;
            border-radius: 4px;
            border: 1px solid #e0e0e0;
        }
        .ipr-blocked-item-name {
            flex: 1;
            font-size: 13px;
            color: #333;
        }
        .ipr-unblock-btn {
            background: #dc3545;
            color: white;
            border: none;
            padding: 4px 10px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
        }
        .ipr-unblock-btn:hover {
            background: #c82333;
        }
        .ipr-empty-list {
            text-align: center;
            padding: 20px;
            color: #999;
            font-style: italic;
        }
        .ipr-backup-section {
            border-top: 1px solid #dee2e6;
            padding-top: 20px;
            margin-top: 20px;
        }
        .ipr-backup-buttons {
            display: flex;
            gap: 10px;
            margin-bottom: 15px;
        }
        .ipr-backup-btn {
            background: #007bff;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            flex: 1;
        }
        .ipr-backup-btn:hover {
            background: #0056b3;
        }
        .ipr-restore-btn {
            background: #28a745;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            flex: 1;
        }
        .ipr-restore-btn:hover {
            background: #1e7e34;
        }
        .ipr-import-export {
            display: flex;
            gap: 10px;
        }
        .ipr-import-btn {
            background: #17a2b8;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            flex: 1;
        }
        .ipr-import-btn:hover {
            background: #138496;
        }
        .ipr-export-btn {
            background: #6c757d;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            flex: 1;
        }
        .ipr-export-btn:hover {
            background: #545b62;
        }
        .ipr-file-input {
            display: none;
        }
        /* Block icon in table cells */
        .ipr-block-icon {
            cursor: pointer;
            font-size: 14px;
            margin-right: 8px;
            opacity: 0.6;
            vertical-align: middle;
            transition: opacity 0.2s;
        }
        .ipr-block-icon:hover {
            opacity: 1;
        }
        .ipr-block-icon.blocked {
            opacity: 1;
            color: #dc3545;
        }
        /* Highlighting */
        .ipr-row-highlighted {
            background-color: #e6ffed !important; /* default light green */
        }
        .ipr-highlight-icon {
            cursor: pointer;
            font-size: 14px;
            margin-right: 8px;
            opacity: 0.6;
            vertical-align: middle;
            transition: opacity 0.2s;
            color: #999;
        }
        .ipr-highlight-icon:hover { opacity: 1; }
        .ipr-highlight-icon.active { color: #f0ad4e; opacity: 1; }
        .ipr-edit-icon {
            cursor: pointer;
            font-size: 14px;
            margin-right: 8px;
            opacity: 0.6;
            vertical-align: middle;
            transition: opacity 0.2s;
            color: #888;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 20px;
            height: 20px;
            border-radius: 50%;
        }
        .ipr-edit-icon:hover { opacity: 1; }
        .ipr-edit-icon.active {
            color: #fff;
            opacity: 1;
            background-color: #0d6efd; /* bootstrap primary-like blue */
            box-shadow: 0 0 0 2px rgba(13, 110, 253, 0.15);
        }
    `;
    document.head.appendChild(style);

    // Persistent storage helpers: prefer GM_* (survives site localStorage clears), mirror to localStorage
    function gmAvailable() {
        return typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
    }

    function readPersistent(key) {
        try {
            if (gmAvailable()) {
                const v = GM_getValue(key, null);
                if (typeof v === 'string' && v) return v;
            }
        } catch (_) {}
        try { return localStorage.getItem(key); } catch (_) { return null; }
    }

    function writePersistent(key, value) {
        try { if (gmAvailable()) GM_setValue(key, value); } catch (_) {}
        try { localStorage.setItem(key, value); } catch (_) {}
    }

    function deletePersistent(key) {
        try { if (gmAvailable()) GM_deleteValue(key); } catch (_) {}
        try { localStorage.removeItem(key); } catch (_) {}
    }

    let currentSort = {
        column: -1,
        ascending: true
    };

    // ============================================================
    // FILTER SYSTEM
    // ============================================================
    // Filters are integrated into search form and persist via localStorage
    // At least one option must be selected for Payment and Referral groups
    // Vaikams filter: CHECKED = show all, UNCHECKED = hide children's services
    
    // Keywords to identify children's services (case-insensitive)
    // Add more keywords here if needed to improve detection
    const CHILDREN_SERVICE_KEYWORDS = [
        'vaikams',          // "for children"
        'vaikų',            // "children's" (genitive)
        'kūdikiams'         // "for infants"
        // Add more terms as needed, e.g.:
        // 'paaugliams',    // "for adolescents"
        // 'naujagimiams'   // "for newborns"
    ];
    
    // Filter state
    const FILTER_STORAGE_KEY = 'ipr_table_filters';
    let filterState = {
        payment: {
            pacientas: true,
            ligoniuKasos: true
        },
        referral: {
            suSiuntimu: true,
            beSiuntimo: true
        },
        vaikams: true  // true = show vaikams rows, false = hide vaikams rows
    };

    // Blocklist state
    const BLOCKLIST_STORAGE_KEY = 'ipr_blocklist';
    let blocklistState = {
        editModeEnabled: {
            institution: false,  // Show edit icons for Įstaiga
            service: false       // Show edit icons for Paslauga
        },
        visibility: {
            showBlocked: false   // When true, show blocked items; when false, hide
        },
        blockedInstitutions: [],  // Array of blocked institution names
        blockedServices: []       // Array of blocked service names
    };

    // Highlight state
    const HIGHLIGHT_STORAGE_KEY = 'ipr_highlight';
    let highlightState = {
        editModeEnabled: false, // show edit icons for highlight
        visibility: {
            showHighlighted: true // when true, show highlighted rows; when false, hide highlighted rows
        },
        color: '#e6ffed', // default light green
        highlightedInstitutions: [] // names to highlight
    };

    function loadHighlightState() {
        try {
            const saved = readPersistent(HIGHLIGHT_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                highlightState = { ...highlightState, ...parsed };
            }
        } catch (e) {
            console.error('IPR Enhancements: Failed to load highlight state', e);
        }
    }

    function saveHighlightState() {
        try {
            writePersistent(HIGHLIGHT_STORAGE_KEY, JSON.stringify(highlightState));
        } catch (e) {
            console.error('IPR Enhancements: Failed to save highlight state', e);
        }
    }

    // Load filter state from localStorage
    function loadFilterState() {
        try {
            const saved = readPersistent(FILTER_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                filterState = { ...filterState, ...parsed };
            }
        } catch (e) {
            console.error('IPR Enhancements: Failed to load filter state', e);
        }
    }

    // Save filter state to localStorage
    function saveFilterState() {
        try {
            writePersistent(FILTER_STORAGE_KEY, JSON.stringify(filterState));
        } catch (e) {
            console.error('IPR Enhancements: Failed to save filter state', e);
        }
    }

    // Load blocklist state from localStorage
    function loadBlocklistState() {
        try {
            const saved = readPersistent(BLOCKLIST_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                blocklistState = { ...blocklistState, ...parsed };
            }
        } catch (e) {
            console.error('IPR Enhancements: Failed to load blocklist state', e);
        }
    }

    // Save blocklist state to localStorage
    function saveBlocklistState() {
        try {
            writePersistent(BLOCKLIST_STORAGE_KEY, JSON.stringify(blocklistState));
        } catch (e) {
            console.error('IPR Enhancements: Failed to save blocklist state', e);
        }
    }

    // Helper function to get clean cell text (excluding icons)
    function getCleanCellText(cell) {
        return Array.from(cell.childNodes)
            .filter(node => {
                if (!node.classList) return true;
                return !(
                    node.classList.contains('ipr-block-icon') ||
                    node.classList.contains('ipr-highlight-icon') ||
                    node.classList.contains('ipr-edit-icon')
                );
            })
            .map(node => node.textContent)
            .join('')
            .trim();
    }

    // Check if a row should be visible based on filters
    function shouldRowBeVisible(row) {
        if (!row.classList.contains('active')) return true; // Detail rows follow parent visibility
        
        const cells = row.cells;
        if (!cells || cells.length < 6) return true;

        // Check blocklist first (column 0: Įstaiga, column 1: Paslauga)
        const institutionText = getCleanCellText(cells[0]);
        const serviceText = getCleanCellText(cells[1]);
        
        // Check if institution or service is in blocklist
        if (blocklistState.blockedInstitutions.includes(institutionText)) {
            // If user chose to show blocked items, keep visible; else hide
            return !!blocklistState.visibility.showBlocked;
        }
        
        if (blocklistState.blockedServices.includes(serviceText)) {
            return !!blocklistState.visibility.showBlocked;
        }

        // Check payment filter (column 2: Apmokėjimas)
        const paymentText = cells[2].textContent.trim().toLowerCase();
        const isPacientas = paymentText.includes('pacientas');
        const isLigoniuKasos = paymentText.includes('ligonių kasos');
        
        if (isPacientas && !filterState.payment.pacientas) return false;
        if (isLigoniuKasos && !filterState.payment.ligoniuKasos) return false;

        // Check referral filter (column 3: Siuntimo poreikis)
        const referralText = cells[3].textContent.trim().toLowerCase();
        const isSuSiuntimu = referralText.includes('su siuntimu');
        const isBeSiuntimo = referralText.includes('be siuntimo');
        
        if (isSuSiuntimu && !filterState.referral.suSiuntimu) return false;
        if (isBeSiuntimo && !filterState.referral.beSiuntimo) return false;

        // Check Vaikams filter (column 1: Paslauga)
        // When CHECKED (true): show all rows including children's services
        // When UNCHECKED (false): hide rows with children's service keywords
        const serviceTextLower = serviceText.toLowerCase();
        const isVaikams = CHILDREN_SERVICE_KEYWORDS.some(keyword => 
            serviceTextLower.includes(keyword.toLowerCase())
        );
        
        if (isVaikams && !filterState.vaikams) {
            return false; // Row is for children but filter is unchecked
        }

        return true;
    }

    // Apply filters to table
    function applyFilters(table) {
        if (!table) {
            table = currentTable;
        }
        if (!table) return;
        
        const tbody = table.querySelector('tbody');
        if (!tbody) return;

        const rows = tbody.querySelectorAll('tr.active');
        rows.forEach(row => {
            const shouldShow = shouldRowBeVisible(row);
            if (shouldShow) {
                row.classList.remove('ipr-hidden-by-filter');
                // Also show detail rows
                const detailRows = getDetailRows(tbody, row.id);
                detailRows.forEach(dr => dr.classList.remove('ipr-hidden-by-filter'));
            } else {
                row.classList.add('ipr-hidden-by-filter');
                // Also hide detail rows
                const detailRows = getDetailRows(tbody, row.id);
                detailRows.forEach(dr => dr.classList.add('ipr-hidden-by-filter'));
            }
        });
    }

    // Create filter panel UI integrated into search form
    function createFilterPanel(searchForm) {
        // Check if filters already exist
        if (searchForm.querySelector('#filter-pacientas')) {
            return; // Filters already added, don't duplicate
        }
        
        const formGroups = searchForm.querySelectorAll('.form-group');
        const secondFormGroup = formGroups[1]; // Profession and practitioner row
        const thirdFormGroup = formGroups[2];  // Service and date row
        
        if (!secondFormGroup || !thirdFormGroup) return;
        
        const secondRow = secondFormGroup.querySelector('.row');
        const thirdRow = thirdFormGroup.querySelector('.row');
        
        if (!secondRow || !thirdRow) return;

        // Payment filter group (in second row)
        const paymentCol = document.createElement('div');
        paymentCol.className = 'col-xs-12 col-sm-6 col-lg-3';
        paymentCol.innerHTML = `
            <div class="ipr-filter-group">
                <div class="ipr-filter-group-title">Apmokėjimas:</div>
                <div class="ipr-filter-option">
                    <input type="checkbox" id="filter-pacientas" ${filterState.payment.pacientas ? 'checked' : ''}>
                    <label for="filter-pacientas">Pacientas</label>
                </div>
                <div class="ipr-filter-option">
                    <input type="checkbox" id="filter-ligoniukasos" ${filterState.payment.ligoniuKasos ? 'checked' : ''}>
                    <label for="filter-ligoniukasos">Ligonių kasos</label>
                </div>
            </div>
        `;

        // Referral filter group (in second row)
        const referralCol = document.createElement('div');
        referralCol.className = 'col-xs-12 col-sm-6 col-lg-3';
        referralCol.innerHTML = `
            <div class="ipr-filter-group">
                <div class="ipr-filter-group-title">Siuntimas:</div>
                <div class="ipr-filter-option">
                    <input type="checkbox" id="filter-susiuntimu" ${filterState.referral.suSiuntimu ? 'checked' : ''}>
                    <label for="filter-susiuntimu">Su siuntimu</label>
                </div>
                <div class="ipr-filter-option">
                    <input type="checkbox" id="filter-besiuntimo" ${filterState.referral.beSiuntimo ? 'checked' : ''}>
                    <label for="filter-besiuntimo">Be siuntimo</label>
                </div>
            </div>
        `;

        // Vaikams filter group (in third row)
        const vaikamsCol = document.createElement('div');
        vaikamsCol.className = 'col-xs-12 col-sm-6 col-lg-3';
        vaikamsCol.innerHTML = `
            <div class="ipr-filter-group">
                <div class="ipr-filter-group-title">Paslauga:</div>
                <div class="ipr-filter-option">
                    <input type="checkbox" id="filter-vaikams" ${filterState.vaikams ? 'checked' : ''}>
                    <label for="filter-vaikams">Vaikams</label>
                </div>
                <span class="ipr-settings-icon" id="ipr-settings-btn" title="Blokavimo nustatymai">⚙️</span>
            </div>
        `;

        // Mark columns as filter columns
        paymentCol.setAttribute('data-ipr-filter', 'true');
        referralCol.setAttribute('data-ipr-filter', 'true');
        vaikamsCol.setAttribute('data-ipr-filter', 'true');
        
        // Add payment and referral filters to second row
        secondRow.appendChild(paymentCol);
        secondRow.appendChild(referralCol);
        
        // Add vaikams filter to third row
        thirdRow.appendChild(vaikamsCol);

        // Add event listeners with validation
        const pacientasCheckbox = paymentCol.querySelector('#filter-pacientas');
        const ligoniukasosCheckbox = paymentCol.querySelector('#filter-ligoniukasos');
        const suSiuntimuCheckbox = referralCol.querySelector('#filter-susiuntimu');
        const beSiuntimoCheckbox = referralCol.querySelector('#filter-besiuntimo');
        const vaikamsCheckbox = vaikamsCol.querySelector('#filter-vaikams');

        // Payment filters - at least one must be checked
        pacientasCheckbox.addEventListener('change', (e) => {
            if (!e.target.checked && !ligoniukasosCheckbox.checked) {
                e.target.checked = true;
                return;
            }
            filterState.payment.pacientas = e.target.checked;
            saveFilterState();
            applyFilters();
        });
        
        ligoniukasosCheckbox.addEventListener('change', (e) => {
            if (!e.target.checked && !pacientasCheckbox.checked) {
                e.target.checked = true;
                return;
            }
            filterState.payment.ligoniuKasos = e.target.checked;
            saveFilterState();
            applyFilters();
        });

        // Referral filters - at least one must be checked
        suSiuntimuCheckbox.addEventListener('change', (e) => {
            if (!e.target.checked && !beSiuntimoCheckbox.checked) {
                e.target.checked = true;
                return;
            }
            filterState.referral.suSiuntimu = e.target.checked;
            saveFilterState();
            applyFilters();
        });
        
        beSiuntimoCheckbox.addEventListener('change', (e) => {
            if (!e.target.checked && !suSiuntimuCheckbox.checked) {
                e.target.checked = true;
                return;
            }
            filterState.referral.beSiuntimo = e.target.checked;
            saveFilterState();
            applyFilters();
        });

        // Vaikams filter - can be unchecked
        vaikamsCheckbox.addEventListener('change', (e) => {
            filterState.vaikams = e.target.checked;
            saveFilterState();
            applyFilters();
        });

        // Add click handler for settings icon
        const settingsBtn = vaikamsCol.querySelector('#ipr-settings-btn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                openSettingsModal();
            });
        }

        return { secondFormGroup, thirdFormGroup };
    }

    // Function to create settings modal
    function createSettingsModal() {
        const panel = document.createElement('div');
        panel.className = 'ipr-modal';
        panel.id = 'ipr-settings-modal';
        
        panel.innerHTML = `
            <div class="ipr-modal-header">
                <h3 class="ipr-modal-title">Nustatymai</h3>
                <button class="ipr-modal-close" id="ipr-modal-close-btn">×</button>
            </div>
            <div class="ipr-modal-body">
                <div class="ipr-modal-section">
                    <div class="ipr-modal-section-title">Blokavimas</div>
                    <div class="ipr-modal-toggle">
                        <input type="checkbox" id="block-visibility-toggle" ${blocklistState.visibility.showBlocked ? 'checked' : ''}>
                        <label for="block-visibility-toggle">Rodyti užblokuotus</label>
                    </div>
                </div>
                
                <div class="ipr-modal-section">
                    <div class="ipr-modal-section-title">Išryškinimas</div>
                    <div class="ipr-modal-toggle">
                        <input type="checkbox" id="highlight-visibility-toggle" ${highlightState.visibility.showHighlighted ? 'checked' : ''}>
                        <label for="highlight-visibility-toggle">Rodyti išryškintas</label>
                    </div>
                    <div class="ipr-modal-toggle">
                        <label for="highlight-color">Spalva:</label>
                        <input type="color" id="highlight-color" value="${highlightState.color}">
                    </div>
                    <div class="ipr-modal-section">
                        <div class="ipr-modal-section-title">Išryškintos įstaigos (${highlightState.highlightedInstitutions.length}) <span class="ipr-edit-icon ${highlightState.editModeEnabled ? 'active' : ''}" id="highlight-edit-btn" title="Perjungti redagavimą">✏️</span></div>
                        <div class="ipr-blocked-list" id="highlighted-institutions-list"></div>
                    </div>
                </div>

                <div class="ipr-modal-section">
                    <div class="ipr-modal-section-title">Užblokuotos įstaigos (${blocklistState.blockedInstitutions.length}) <span class="ipr-edit-icon ${blocklistState.editModeEnabled.institution ? 'active' : ''}" id="block-edit-institution-btn" title="Perjungti redagavimą">✏️</span></div>
                    <div class="ipr-blocked-list" id="blocked-institutions-list"></div>
                </div>
                
                <div class="ipr-modal-section">
                    <div class="ipr-modal-section-title">Užblokuotos paslaugos (${blocklistState.blockedServices.length}) <span class="ipr-edit-icon ${blocklistState.editModeEnabled.service ? 'active' : ''}" id="block-edit-service-btn" title="Perjungti redagavimą">✏️</span></div>
                    <div class="ipr-blocked-list" id="blocked-services-list"></div>
                </div>
                
                <div class="ipr-backup-section">
                    <div class="ipr-modal-section-title">Atsarginė kopija ir atkūrimas</div>
                    <div class="ipr-backup-buttons">
                        <button class="ipr-backup-btn" id="backup-settings-btn">Sukurti atsarginę kopiją</button>
                        <button class="ipr-restore-btn" id="restore-settings-btn">Atkurti nustatymus</button>
                    </div>
                    <div class="ipr-import-export">
                        <button class="ipr-export-btn" id="export-settings-btn">Eksportuoti</button>
                        <button class="ipr-import-btn" id="import-settings-btn">Importuoti</button>
                        <input type="file" class="ipr-file-input" id="import-file-input" accept=".json" />
                    </div>
                </div>
            </div>
        `;
        
        // Close button handler
        const closeBtn = panel.querySelector('#ipr-modal-close-btn');
        closeBtn.addEventListener('click', () => closeSettingsModal());
        
        return panel;
    }

    // Function to update blocked lists in modal
    function updateBlockedLists() {
        const institutionsList = document.getElementById('blocked-institutions-list');
        const servicesList = document.getElementById('blocked-services-list');
        const highlightedList = document.getElementById('highlighted-institutions-list');
        
        if (!institutionsList || !servicesList) return;
        
        // Update institutions list
        if (blocklistState.blockedInstitutions.length === 0) {
            institutionsList.innerHTML = '<div class="ipr-empty-list">Nėra užblokuotų įstaigų</div>';
        } else {
            institutionsList.innerHTML = blocklistState.blockedInstitutions.map(name => `
                <div class="ipr-blocked-item">
                    <span class="ipr-blocked-item-name">${name}</span>
                    <button class="ipr-unblock-btn" data-type="institution" data-name="${name}">Atblokuoti</button>
                </div>
            `).join('');
        }
        
        // Update services list
        if (blocklistState.blockedServices.length === 0) {
            servicesList.innerHTML = '<div class="ipr-empty-list">Nėra užblokuotų paslaugų</div>';
        } else {
            servicesList.innerHTML = blocklistState.blockedServices.map(name => `
                <div class="ipr-blocked-item">
                    <span class="ipr-blocked-item-name">${name}</span>
                    <button class="ipr-unblock-btn" data-type="service" data-name="${name}">Atblokuoti</button>
                </div>
            `).join('');
        }
        
        // Update highlighted institutions list
        if (highlightedList) {
            if (highlightState.highlightedInstitutions.length === 0) {
                highlightedList.innerHTML = '<div class="ipr-empty-list">Nėra išryškintų įstaigų</div>';
            } else {
                highlightedList.innerHTML = highlightState.highlightedInstitutions.map(name => `
                    <div class="ipr-blocked-item">
                        <span class="ipr-blocked-item-name">${name}</span>
                        <button class="ipr-unblock-btn" data-type="highlight" data-name="${name}">Pašalinti</button>
                    </div>
                `).join('');
            }
        }

        // Add unblock button handlers
        document.querySelectorAll('.ipr-unblock-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = e.target.dataset.type;
                const name = e.target.dataset.name;
                if (type === 'highlight') {
                    removeHighlight(name);
                } else {
                    unblockItem(type, name);
                }
            });
        });
    }

    // Function to open settings modal
    function openSettingsModal() {
        // Close existing modal if any
        const existing = document.getElementById('ipr-settings-modal');
        if (existing) return; // Already open
        
        const modal = createSettingsModal();
        document.body.appendChild(modal);
        
        // Update blocked lists
        updateBlockedLists();
        
        // Add event listeners for toggles
        const blockEditInstitutionBtn = document.getElementById('block-edit-institution-btn');
        const blockEditServiceBtn = document.getElementById('block-edit-service-btn');
        const blockVisibilityToggle = document.getElementById('block-visibility-toggle');
        const highlightEditBtn = document.getElementById('highlight-edit-btn');
        const highlightVisibilityToggle = document.getElementById('highlight-visibility-toggle');
        const highlightColorInput = document.getElementById('highlight-color');
        
        blockEditInstitutionBtn.addEventListener('click', () => {
            blocklistState.editModeEnabled.institution = !blocklistState.editModeEnabled.institution;
            saveBlocklistState();
            updateBlockIcons();
            blockEditInstitutionBtn.classList.toggle('active', blocklistState.editModeEnabled.institution);
        });
        
        blockEditServiceBtn.addEventListener('click', () => {
            blocklistState.editModeEnabled.service = !blocklistState.editModeEnabled.service;
            saveBlocklistState();
            updateBlockIcons();
            blockEditServiceBtn.classList.toggle('active', blocklistState.editModeEnabled.service);
        });
        
        blockVisibilityToggle.addEventListener('change', (e) => {
            blocklistState.visibility.showBlocked = e.target.checked;
            saveBlocklistState();
            applyFilters();
        });
        
        // Highlight toggle
        if (highlightEditBtn) {
            highlightEditBtn.addEventListener('click', () => {
                highlightState.editModeEnabled = !highlightState.editModeEnabled;
                saveHighlightState();
                updateHighlightIcons();
                highlightEditBtn.classList.toggle('active', highlightState.editModeEnabled);
            });
        }

        if (highlightVisibilityToggle) {
            highlightVisibilityToggle.addEventListener('change', (e) => {
                highlightState.visibility.showHighlighted = e.target.checked;
                saveHighlightState();
                applyHighlighting();
            });
        }

        // Highlight color change
        if (highlightColorInput) {
            highlightColorInput.addEventListener('input', (e) => {
                highlightState.color = e.target.value;
                saveHighlightState();
                applyHighlighting();
            });
        }

        // Add backup/restore functionality
        addBackupRestoreHandlers();
    }

    // Function to close settings modal
    function closeSettingsModal() {
        const existing = document.getElementById('ipr-settings-modal');
        if (existing) {
            // Add closing animation
            existing.classList.add('closing');
            
            // Disable edit modes
            blocklistState.editModeEnabled.institution = false;
            blocklistState.editModeEnabled.service = false;
            saveBlocklistState();
            
            // Remove block icons from table
            updateBlockIcons();
            
            // Reapply filters to show previously hidden blocked items
            applyFilters();

            // Disable highlight edit mode but keep existing highlights
            highlightState.editModeEnabled = false;
            saveHighlightState();
            updateHighlightIcons();
            
            // Remove panel after animation
            setTimeout(() => {
                existing.remove();
            }, 300);
        }
    }

    // Function to unblock an item
    function unblockItem(type, name) {
        if (type === 'institution') {
            blocklistState.blockedInstitutions = blocklistState.blockedInstitutions.filter(item => item !== name);
        } else if (type === 'service') {
            blocklistState.blockedServices = blocklistState.blockedServices.filter(item => item !== name);
        }
        
        saveBlocklistState();
        updateBlockedLists();
        updateBlockIcons(); // Update icons to show unblocked state
        applyFilters(); // Show unblocked rows
    }

    // Function to add/remove block icons from table
    function updateBlockIcons() {
        const table = currentTable;
        if (!table) return;
        
        const tbody = table.querySelector('tbody');
        if (!tbody) return;
        
        const rows = tbody.querySelectorAll('tr.active');
        rows.forEach(row => {
            const cells = row.cells;
            if (!cells || cells.length < 2) return;
            
            // Handle institution column (column 0)
            updateCellBlockIcon(cells[0], 'institution');
            
            // Handle service column (column 1)
            updateCellBlockIcon(cells[1], 'service');

            // Also update highlight icon on institution column
            updateCellHighlightIcon(row, cells[0]);
        });
    }

    // Function to update block icon for a single cell
    function updateCellBlockIcon(cell, type) {
        let existingIcon = cell.querySelector('.ipr-block-icon');
        const isInstitution = (type === 'institution');
        const modeEnabled = isInstitution ? blocklistState.editModeEnabled.institution : blocklistState.editModeEnabled.service;
        
        if (modeEnabled) {
            // Get the text content for blocking (use helper function for consistency)
            const textContent = getCleanCellText(cell);
            
            const blockedList = isInstitution ? blocklistState.blockedInstitutions : blocklistState.blockedServices;
            const isBlocked = blockedList.includes(textContent);
            
            if (!existingIcon) {
                // Add block icon
                const icon = document.createElement('span');
                icon.className = 'ipr-block-icon';
                icon.textContent = '🚫';
                icon.dataset.type = type;
                icon.dataset.name = textContent;
                
                if (isBlocked) {
                    icon.classList.add('blocked');
                    icon.title = 'Atblokuoti';
                } else {
                    icon.title = 'Pridėti į blokuotus';
                }
                
                // Add click handler
                icon.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const currentText = getCleanCellText(cell);
                    toggleBlock(type, currentText, icon);
                });
                
                // Insert at beginning of cell
                cell.insertBefore(icon, cell.firstChild);
            } else {
                // Update existing icon state
                existingIcon.dataset.name = textContent;
                if (isBlocked) {
                    existingIcon.classList.add('blocked');
                    existingIcon.title = 'Atblokuoti';
                } else {
                    existingIcon.classList.remove('blocked');
                    existingIcon.title = 'Blokuoti';
                }
            }
        } else {
            // Remove icon if mode disabled
            if (existingIcon) {
                existingIcon.remove();
            }
        }
    }

    // Highlighting
    function updateCellHighlightIcon(row, instCell) {
        // Only when highlight edit mode is enabled show icon
        const existing = instCell.querySelector('.ipr-highlight-icon');
        if (!highlightState.editModeEnabled) {
            if (existing) existing.remove();
            return;
        }

        const name = getCleanCellText(instCell);
        const isHighlighted = highlightState.highlightedInstitutions.includes(name);

        let icon = existing;
        if (!icon) {
            icon = document.createElement('span');
            icon.className = 'ipr-highlight-icon';
            icon.textContent = '⭐';
            instCell.insertBefore(icon, instCell.firstChild);

            icon.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleHighlight(name);
            });
        }

        if (isHighlighted) icon.classList.add('active'); else icon.classList.remove('active');
    }

    function toggleHighlight(name) {
        const idx = highlightState.highlightedInstitutions.indexOf(name);
        if (idx >= 0) {
            highlightState.highlightedInstitutions.splice(idx, 1);
        } else {
            highlightState.highlightedInstitutions.push(name);
        }
        saveHighlightState();
        updateBlockedLists();
        applyHighlighting();
        updateHighlightIcons();
    }

    function removeHighlight(name) {
        highlightState.highlightedInstitutions = highlightState.highlightedInstitutions.filter(n => n !== name);
        saveHighlightState();
        updateBlockedLists();
        applyHighlighting();
        updateHighlightIcons();
    }

    function applyHighlighting() {
        const table = currentTable;
        if (!table) return;
        const tbody = table.querySelector('tbody');
        if (!tbody) return;

        const rows = tbody.querySelectorAll('tr.active');
        rows.forEach(row => {
            const instCell = row.cells && row.cells[0];
            if (!instCell) return;
            const name = getCleanCellText(instCell);
            const shouldHighlight = highlightState.highlightedInstitutions.includes(name);

            if (shouldHighlight) {
                // Toggle visuals only; never change visibility
                if (highlightState.visibility.showHighlighted) {
                    row.classList.add('ipr-row-highlighted');
                    row.style.setProperty('background-color', highlightState.color, 'important');
                    // Apply to all cells to override td backgrounds
                    row.querySelectorAll('td').forEach(td => {
                        td.style.setProperty('background-color', highlightState.color, 'important');
                    });
                } else {
                    row.classList.remove('ipr-row-highlighted');
                    row.style.removeProperty('background-color');
                    row.querySelectorAll('td').forEach(td => {
                        td.style.removeProperty('background-color');
                    });
                }
                // Also apply to its detail rows
                const detailRows = getDetailRows(tbody, row.id);
                detailRows.forEach(dr => {
                    if (highlightState.visibility.showHighlighted) {
                        dr.classList.add('ipr-row-highlighted');
                        dr.style.setProperty('background-color', highlightState.color, 'important');
                        dr.querySelectorAll('td').forEach(td => {
                            td.style.setProperty('background-color', highlightState.color, 'important');
                        });
                    } else {
                        dr.classList.remove('ipr-row-highlighted');
                        dr.style.removeProperty('background-color');
                        dr.querySelectorAll('td').forEach(td => {
                            td.style.removeProperty('background-color');
                        });
                    }
                });
            } else {
                // Remove highlight visuals only
                row.classList.remove('ipr-row-highlighted');
                row.style.removeProperty('background-color');
                row.querySelectorAll('td').forEach(td => {
                    td.style.removeProperty('background-color');
                });
                const detailRows = getDetailRows(tbody, row.id);
                detailRows.forEach(dr => {
                    dr.classList.remove('ipr-row-highlighted');
                    dr.style.removeProperty('background-color');
                    dr.querySelectorAll('td').forEach(td => {
                        td.style.removeProperty('background-color');
                    });
                });
            }
        });
    }

    function updateHighlightIcons() {
        const table = currentTable;
        if (!table) return;
        const tbody = table.querySelector('tbody');
        if (!tbody) return;
        const rows = tbody.querySelectorAll('tr.active');
        rows.forEach(row => {
            const instCell = row.cells && row.cells[0];
            if (!instCell) return;
            updateCellHighlightIcon(row, instCell);
        });
    }

    // Function to toggle block/unblock
    function toggleBlock(type, name, iconElement) {
        const isInstitution = (type === 'institution');
        const blockedList = isInstitution ? blocklistState.blockedInstitutions : blocklistState.blockedServices;
        
        if (blockedList.includes(name)) {
            // Unblock
            unblockItem(type, name);
            iconElement.classList.remove('blocked');
            iconElement.title = 'Pridėti į blokuotus';
        } else {
            // Block
            if (isInstitution) {
                blocklistState.blockedInstitutions.push(name);
            } else {
                blocklistState.blockedServices.push(name);
            }
            saveBlocklistState();
            iconElement.classList.add('blocked');
            iconElement.title = 'Atblokuoti';
            applyFilters();
            
            // Update modal if open
            const modal = document.getElementById('ipr-settings-modal');
            if (modal) {
                updateBlockedLists();
            }
        }
    }

    // Function to add backup/restore handlers
    function addBackupRestoreHandlers() {
        // Backup settings
        const backupBtn = document.getElementById('backup-settings-btn');
        backupBtn.addEventListener('click', () => {
            const allSettings = {
                filterState: filterState,
                blocklistState: blocklistState,
                highlightState: highlightState,
                timestamp: new Date().toISOString(),
                version: '1.1'
            };
            
            writePersistent('ipr_backup', JSON.stringify(allSettings));
            alert('Atsarginė kopija sukurta sėkmingai!');
        });
        
        // Restore settings
        const restoreBtn = document.getElementById('restore-settings-btn');
        restoreBtn.addEventListener('click', () => {
            const backup = readPersistent('ipr_backup');
            if (!backup) {
                alert('Atsarginė kopija nerasta!');
                return;
            }
            
            if (confirm('Ar tikrai norite atkurti nustatymus? Tai perrašys dabartinius nustatymus.')) {
                try {
                    const allSettings = JSON.parse(backup);
                    
                    // Restore filter state
                    if (allSettings.filterState) {
                        filterState = allSettings.filterState;
                        saveFilterState();
                    }
                    
                    // Restore blocklist state
                    if (allSettings.blocklistState) {
                        blocklistState = allSettings.blocklistState;
                        saveBlocklistState();
                    }
                    // Restore highlight state
                    if (allSettings.highlightState) {
                        highlightState = allSettings.highlightState;
                        saveHighlightState();
                    }
                    
                    // Update UI
                    updateBlockedLists();
                    updateBlockIcons();
                    updateHighlightIcons();
                    applyFilters();
                    applyHighlighting();
                    
                    // Update filter checkboxes
                    updateFilterCheckboxes();
                    
                    alert('Nustatymai atkurti sėkmingai!');
                } catch (e) {
                    alert('Klaida atkuriant nustatymus: ' + e.message);
                }
            }
        });
        
        // Export settings
        const exportBtn = document.getElementById('export-settings-btn');
        exportBtn.addEventListener('click', () => {
            const allSettings = {
                filterState: filterState,
                blocklistState: blocklistState,
                highlightState: highlightState,
                timestamp: new Date().toISOString(),
                version: '1.1'
            };
            
            const dataStr = JSON.stringify(allSettings, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            const url = URL.createObjectURL(dataBlob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `ipr-settings-${new Date().toISOString().split('T')[0]}.json`;
            link.click();
            
            URL.revokeObjectURL(url);
        });
        
        // Import settings
        const importBtn = document.getElementById('import-settings-btn');
        const fileInput = document.getElementById('import-file-input');
        
        importBtn.addEventListener('click', () => {
            fileInput.click();
        });
        
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const allSettings = JSON.parse(event.target.result);
                    
                    if (confirm('Ar tikrai norite importuoti nustatymus? Tai perrašys dabartinius nustatymus.')) {
                        // Restore filter state
                        if (allSettings.filterState) {
                            filterState = allSettings.filterState;
                            saveFilterState();
                        }
                        
                        // Restore blocklist state
                        if (allSettings.blocklistState) {
                            blocklistState = allSettings.blocklistState;
                            saveBlocklistState();
                        }
                        // Restore highlight state
                        if (allSettings.highlightState) {
                            highlightState = allSettings.highlightState;
                            saveHighlightState();
                        }
                        
                        // Update UI
                        updateBlockedLists();
                        updateBlockIcons();
                        updateHighlightIcons();
                        applyFilters();
                        applyHighlighting();
                        
                        // Update filter checkboxes
                        updateFilterCheckboxes();
                        
                        alert('Nustatymai importuoti sėkmingai!');
                    }
                } catch (e) {
                    alert('Klaida importuojant failą: ' + e.message);
                }
            };
            reader.readAsText(file);
        });
    }

    // Function to update filter checkboxes after restore/import
    function updateFilterCheckboxes() {
        // Update payment checkboxes
        const pacientasCheckbox = document.getElementById('filter-pacientas');
        const ligoniuKasosCheckbox = document.getElementById('filter-ligoniu-kasos');
        
        if (pacientasCheckbox) pacientasCheckbox.checked = filterState.pacientas;
        if (ligoniuKasosCheckbox) ligoniuKasosCheckbox.checked = filterState.ligoniuKasos;
        
        // Update referral checkboxes
        const suSiuntimuCheckbox = document.getElementById('filter-su-siuntimu');
        const beSiuntimoCheckbox = document.getElementById('filter-be-siuntimo');
        
        if (suSiuntimuCheckbox) suSiuntimuCheckbox.checked = filterState.suSiuntimu;
        if (beSiuntimoCheckbox) beSiuntimoCheckbox.checked = filterState.beSiuntimo;
        
        // Update vaikams checkbox
        const vaikamsCheckbox = document.getElementById('filter-vaikams');
        if (vaikamsCheckbox) vaikamsCheckbox.checked = filterState.vaikams;
    }

    // ============================================================
    // SORTING SYSTEM
    // ============================================================
    // Uses physical DOM reordering (appendChild) not CSS order
    // Detail rows must be moved along with their parents
    // Institution names cleaned (remove abbreviations) for better alphabetical grouping
    
    // Company/organization abbreviations to ignore when sorting (case-insensitive)
    // Add new Lithuanian company types here as needed
    const ORGANIZATION_ABBREVIATIONS = [
        'UAB',              // Uždaroji akcinė bendrovė (Private limited company)
        'VšĮ',              // Viešoji įstaiga (Public institution)
        'VŠĮ',              // Uppercase variant
        'AB',               // Akcinė bendrovė (Public limited company)
        'MB',               // Mažoji bendrija (Small partnership)
        'IĮ'                // Individuali įmonė (Sole proprietorship)
        // Add more as needed, e.g.:
        // 'TŪB',           // Tikroji ūkinė bendrija
        // 'KŪB'            // Komanditinė ūkinė bendrija
    ];
    
    // Organizational descriptors to remove (case-insensitive)
    // Add descriptive words that should be ignored in sorting
    const ORGANIZATION_PREFIXES = [
        'uždaroji akcinė bendrovė',     // Full form of UAB
        'viešoji įstaiga',               // Full form of VšĮ
        'respublikinė',                  // Republican/state-level
        'regioninė'                      // Regional
        // Add more as needed, e.g.:
        // 'nacionalinė',                // National
        // 'savivaldybės'                // Municipal
    ];
    
    // Function to parse date strings like "2025-10-02 08:40 Kt."
    function parseDate(dateStr) {
        if (!dateStr || !dateStr.trim()) return new Date(0);
        const parts = dateStr.trim().split(' ');
        if (parts.length >= 2) {
            const datePart = parts[0];
            const timePart = parts[1];
            return new Date(datePart + 'T' + timePart);
        }
        return new Date(0);
    }

    // Function to extract numeric value from strings like "254 – įstaigoje."
    function parseNumber(str) {
        if (!str || !str.trim()) return 0;
        const match = str.trim().match(/^(\d+)/);
        return match ? parseInt(match[1], 10) : 0;
    }

    // Function to clean institution name for sorting
    function cleanInstitutionNameForSorting(text) {
        // Trim and remove trailing " /" or just "/"
        let cleaned = text.trim().replace(/\s*\/\s*$/, '').trim();
        
        // Remove quotes (both regular and Lithuanian)
        cleaned = cleaned.replace(/["""''„"]/g, '');
        
        // Build regex patterns from arrays
        const abbrevPattern = ORGANIZATION_ABBREVIATIONS.join('|');
        const prefixPattern = ORGANIZATION_PREFIXES.join('|');
        
        // Remove organizational prefixes at the start
        const startRegex = new RegExp(`^(${abbrevPattern}|${prefixPattern})\\s+`, 'i');
        cleaned = cleaned.replace(startRegex, '');
        
        // Remove abbreviations at the end (with optional comma)
        const endRegex = new RegExp(`[,\\s]+(${abbrevPattern})$`, 'i');
        cleaned = cleaned.replace(endRegex, '');
        
        // Remove organizational prefixes that might appear mid-text after removal
        const midRegex = new RegExp(`^(${prefixPattern})\\s+`, 'i');
        cleaned = cleaned.replace(midRegex, '');
        
        // Clean up extra whitespace and commas
        cleaned = cleaned.replace(/\s*,\s*/g, ' ').trim();
        cleaned = cleaned.replace(/\s+/g, ' ');
        
        return cleaned.toLowerCase();
    }

    // Function to get cell value based on column type
    function getCellValue(cell, columnIndex) {
        const text = cell.textContent.trim();
        
        // Column 0: Institution (Įstaiga / Gydytojas) - special sorting
        if (columnIndex === 0) {
            return cleanInstitutionNameForSorting(text);
        }
        // Column 4: Date/Time (Anksčiausias laikas)
        else if (columnIndex === 4) {
            return parseDate(text);
        }
        // Column 5: Number (Laisvi laikai už laikotarpį)
        else if (columnIndex === 5) {
            return parseNumber(text);
        }
        // Default: text comparison
        else {
            return text.toLowerCase();
        }
    }

    // Function to clean institution name display
    function cleanInstitutionNameDisplay(cell) {
        const text = cell.textContent.trim();
        const cleaned = text.replace(/\s*\/\s*$/, '').trim();
        if (text !== cleaned) {
            cell.textContent = ' ' + cleaned + ' ';
        }
    }

    // ============================================================
    // ROW EXPANSION SYSTEM
    // ============================================================
    // Angular expands rows by inserting detail rows (id="row0") after clicking parent (id="group0")
    // After sorting, detail rows may appear at wrong position
    // This observer catches new detail rows and repositions them after their parent
    // CRITICAL: Must disconnect during move to prevent infinite loop
    
    // Store MutationObserver for detail rows
    let detailRowObserver = null;

    // Function to get all detail rows for a main row
    function getDetailRows(tbody, mainRowId) {
        const detailRowId = mainRowId.replace('group', 'row');
        return Array.from(tbody.querySelectorAll(`tr[id="${detailRowId}"]`));
    }

    // Function to check if detail row is in correct position
    function isDetailRowInCorrectPosition(tbody, detailRow) {
        const detailRowId = detailRow.id; // e.g., "row3"
        const groupId = detailRowId.replace('row', 'group'); // e.g., "group3"
        const parentRow = tbody.querySelector(`tr[id="${groupId}"]`);
        
        if (!parentRow) return true; // Parent not found, don't move
        
        // Check if detail row comes right after parent or after other detail rows for same group
        let currentRow = parentRow.nextSibling;
        while (currentRow) {
            if (currentRow === detailRow) {
                return true; // Found in correct position
            }
            if (currentRow.id !== detailRowId) {
                break; // Different row type, detail row is not in sequence
            }
            currentRow = currentRow.nextSibling;
        }
        
        return false;
    }

    // Function to move a detail row after its parent
    function moveDetailRowAfterParent(tbody, detailRow) {
        // Check if already in correct position to avoid unnecessary moves
        if (isDetailRowInCorrectPosition(tbody, detailRow)) {
            return;
        }
        
        const detailRowId = detailRow.id; // e.g., "row3"
        const groupId = detailRowId.replace('row', 'group'); // e.g., "group3"
        const parentRow = tbody.querySelector(`tr[id="${groupId}"]`);
        
        if (!parentRow) return;
        
        // Temporarily disconnect observer to prevent infinite loop
        if (detailRowObserver) {
            detailRowObserver.disconnect();
        }
        
        // Find the last detail row for this group that's already placed
        let insertAfter = parentRow;
        let nextSibling = parentRow.nextSibling;
        while (nextSibling && nextSibling.id === detailRowId) {
            insertAfter = nextSibling;
            nextSibling = nextSibling.nextSibling;
        }
        
        // Insert this detail row after the last one found (or after parent if none)
        if (insertAfter.nextSibling) {
            tbody.insertBefore(detailRow, insertAfter.nextSibling);
        } else {
            tbody.appendChild(detailRow);
        }
        
        // Reconnect observer after a short delay
        setTimeout(() => {
            if (detailRowObserver) {
                detailRowObserver.observe(tbody, {
                    childList: true,
                    subtree: false
                });
            }
        }, 10);
    }

    // Function to observe and fix detail row positions
    function observeDetailRows(tbody) {
        // Disconnect existing observer
        if (detailRowObserver) {
            detailRowObserver.disconnect();
        }

        // Create new observer
        detailRowObserver = new MutationObserver((mutations) => {
            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    // Check if added node is a detail row (tr with id starting with "row")
                    if (node.nodeType === 1 && node.tagName === 'TR' && node.id && node.id.startsWith('row')) {
                        // Move it to correct position
                        moveDetailRowAfterParent(tbody, node);
                    }
                });
            });
        });

        // Start observing
        detailRowObserver.observe(tbody, {
            childList: true,
            subtree: false
        });
    }

    // Function to sort table
    function sortTable(table, columnIndex) {
        const tbody = table.querySelector('tbody');
        if (!tbody) return;

        // Only get main rows (with class "active" or id starting with "group")
        // This excludes the expanded detail rows (with id like "row8")
        const rows = Array.from(tbody.querySelectorAll('tr')).filter(row => {
            return row.classList.contains('active') || (row.id && row.id.startsWith('group'));
        });
        
        // Toggle sort direction if clicking same column
        if (currentSort.column === columnIndex) {
            currentSort.ascending = !currentSort.ascending;
        } else {
            currentSort.column = columnIndex;
            currentSort.ascending = true;
        }

        // Sort rows
        rows.sort((rowA, rowB) => {
            const cellA = rowA.cells[columnIndex];
            const cellB = rowB.cells[columnIndex];
            
            if (!cellA || !cellB) return 0;

            const valueA = getCellValue(cellA, columnIndex);
            const valueB = getCellValue(cellB, columnIndex);

            let comparison = 0;
            if (valueA > valueB) {
                comparison = 1;
            } else if (valueA < valueB) {
                comparison = -1;
            }

            return currentSort.ascending ? comparison : -comparison;
        });

        // Reattach rows in sorted order along with their detail rows
        rows.forEach(row => {
            // First append the main row
            tbody.appendChild(row);
            
            // Then append any associated detail rows immediately after
            const detailRows = getDetailRows(tbody, row.id);
            detailRows.forEach(detailRow => {
                tbody.appendChild(detailRow);
            });
        });

        // Update sort indicators
        updateSortIndicators(table, columnIndex);

        // Clean up institution names after sorting
        cleanupInstitutionNames(table);

        // Update block icons after sorting
        updateBlockIcons();

        // Re-apply highlighting
        applyHighlighting();

        // Start observing for new detail rows
        observeDetailRows(tbody);
    }

    // Function to update sort indicators in headers
    function updateSortIndicators(table, activeColumn) {
        const headers = table.querySelectorAll('thead th');
        headers.forEach((header, index) => {
            const strong = header.querySelector('strong');
            if (!strong) return;
            
            let indicator = strong.querySelector('.sort-indicator');
            if (!indicator) {
                indicator = document.createElement('span');
                indicator.className = 'sort-indicator';
                strong.appendChild(indicator);
            }
            
            if (index === activeColumn) {
                indicator.textContent = currentSort.ascending ? '▲' : '▼';
                indicator.classList.add('active');
            } else {
                indicator.textContent = '⇅';
                indicator.classList.remove('active');
            }
        });
    }

    // Function to clean up institution names in table
    function cleanupInstitutionNames(table) {
        const tbody = table.querySelector('tbody');
        if (!tbody) return;

        const rows = tbody.querySelectorAll('tr.active');
        rows.forEach(row => {
            const cells = row.cells;
            if (cells && cells.length > 0) {
                // Clean first column (Institution name)
                cleanInstitutionNameDisplay(cells[0]);
            }
        });
    }

    // Function to make table sortable
    function makeSortable(table) {
        const thead = table.querySelector('thead');
        if (!thead) return;

        const headers = thead.querySelectorAll('th');
        headers.forEach((header, index) => {
            // Skip the last column (empty action column)
            if (index < headers.length - 1) {
                const strong = header.querySelector('strong');
                if (!strong) return;
                
                header.classList.add('sortable-header');
                
                // Add sort indicator inside the strong element
                const indicator = document.createElement('span');
                indicator.className = 'sort-indicator';
                indicator.textContent = '⇅';
                strong.appendChild(indicator);

                // Add click handler
                header.addEventListener('click', () => {
                    sortTable(table, index);
                });
            }
        });

        // Clean up institution names on initial load
        cleanupInstitutionNames(table);
    }

    // ============================================================
    // INITIALIZATION & MAIN LOOP
    // ============================================================
    // MutationObserver continuously monitors for Angular's dynamic content
    // Filters can be re-added if Angular removes them (especially on logged-in page)
    // Table features added once per table instance
    
    // Store reference to table for filter updates
    let currentTable = null;

    // Function to initialize filters in search form
    function initializeFilters() {
        const searchForm = document.querySelector('pat-main-slots-search-form');
        if (!searchForm) return;
        
        // Check if filters already exist in the DOM
        const existingFilter = searchForm.querySelector('[data-ipr-filter="true"]');
        if (existingFilter) return;
        
        // Load filter state and blocklist/highlight state
        loadFilterState();
        loadBlocklistState();
        loadHighlightState();
        
        // Create filter panel in search form
        createFilterPanel(searchForm);
        
        console.log('IPR Enhancements: Filters initialized');
    }

    // Store pagination observer
    let paginationObserver = null;

    // Function to observe table for new rows (pagination)
    function observeTablePagination(table) {
        const tbody = table.querySelector('tbody');
        if (!tbody) return;

        // Disconnect existing observer
        if (paginationObserver) {
            paginationObserver.disconnect();
        }

        // Create observer for new rows
        paginationObserver = new MutationObserver((mutations) => {
            let newRowsAdded = false;
            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1 && node.tagName === 'TR' && node.classList.contains('active')) {
                        newRowsAdded = true;
                    }
                });
            });

            if (newRowsAdded) {
                // Clean up institution names in new rows
                cleanupInstitutionNames(table);
                // Reapply filters to new rows
                applyFilters(table);
                // Update block icons for new rows
                updateBlockIcons();
            // Re-apply highlighting on new rows
            applyHighlighting();
            }
        });

        paginationObserver.observe(tbody, {
            childList: true,
            subtree: false
        });
    }

    // Function to initialize table features
    function initializeTable() {
        const table = document.querySelector('pat-main-slots-search-results table.table');
        
        if (table && !table.classList.contains('sortable-initialized')) {
            table.classList.add('sortable-initialized');
            currentTable = table;
            
            // Make table sortable
            makeSortable(table);
            
            // Apply initial filters
            applyFilters(table);
            
            // Add block icons if block mode is enabled
            updateBlockIcons();
            // Add highlight icons if mode is enabled and apply highlights
            updateHighlightIcons();
            applyHighlighting();
            
            // Watch for pagination adding new rows
            observeTablePagination(table);
            
            console.log('IPR Enhancements: Table made sortable and filterable');
        }
    }

    // Function to initialize the script
    function initialize() {
        initializeFilters();
        initializeTable();
    }

    // Wait for elements to load (Angular app)
    const observer = new MutationObserver((mutations) => {
        initializeFilters();
        initializeTable();
    });

    // Start observing
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // Also try immediate initialization
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        // Try after a short delay to let Angular render
        setTimeout(initialize, 1000);
        setTimeout(initialize, 2000);
        setTimeout(initialize, 3000);
    }

})();

