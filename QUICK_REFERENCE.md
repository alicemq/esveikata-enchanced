# Quick Reference Guide

## Features at a Glance

### 📊 Table Sorting
**Click column headers to sort**
- Click once: Sort ascending ▲
- Click twice: Sort descending ▼
- Click third time: Return to original order

**Sortable columns:**
- Įstaiga / Gydytojas (Institution/Doctor)
- Paslauga (Service)
- Apmokėjimas (Payment)
- Siuntimo poreikis (Referral)
- Anksčiausias laikas (Earliest time)
- Laisvi laikai už laikotarpį (Available slots)

### 🎯 Filters

**Location**: Search form (always visible)

**Apmokėjimas (Payment):**
- ☑ Pacientas - Show patient-paid appointments
- ☑ Ligonių kasos - Show insurance-covered appointments
- *At least one must be checked*

**Siuntimas (Referral):**
- ☑ Su siuntimu - Show appointments requiring referral
- ☑ Be siuntimo - Show appointments without referral requirement
- *At least one must be checked*

**Paslauga (Service):**
- ☑ Vaikams - When checked: show all services (including children's)
- ☐ Vaikams - When unchecked: hide services for children

### 🚫 Block & ⭐ Highlight
- Open the settings panel (gear next to "Paslauga: Vaikams")
- Block (Institutions/Services):
  - Toggle “Rodyti užblokuotus” to show/hide blocked rows
  - Click ✏️ next to list titles to enable edit mode, then use 🚫 in table
- Highlight (Institutions):
  - Click ✏️ next to list title to enable edit mode, then use ⭐ in table
  - “Rodyti išryškintas” toggles highlight styling (does not hide rows)
  - Pick a color to change highlight appearance

### 💾 Settings Persistence

Your filter preferences are automatically saved and will be restored:
- When you refresh the page
- When you close and reopen your browser
- On both logged-in and logged-out pages

## Tips & Tricks

### Finding Earliest Appointments
1. Click "Anksčiausias laikas" (Earliest time) header
2. Results sorted by date/time
3. Earliest appointments appear at top

### Finding Most Available Slots
1. Click "Laisvi laikai už laikotarpį" (Available slots) header twice
2. Results sorted by number descending
3. Institutions with most availability at top

### Filtering to Specific Needs
**Example: Insurance-covered, no referral needed**
1. Check only "Ligonių kasos" under Apmokėjimas
2. Check only "Be siuntimo" under Siuntimas
3. Results instantly filtered

**Example: Hide children's services**
1. Uncheck "Vaikams" under Paslauga
2. All "Vaikams" and "Vaikų" services hidden

### Organizing by Institution
1. Click "Įstaiga / Gydytojas" header
2. Results grouped alphabetically by institution name
3. Company abbreviations (UAB, VšĮ, etc.) ignored for better grouping

## Keyboard Shortcuts

*Currently none - feature suggestion for future release*

## Visual Indicators

| Symbol | Meaning |
|--------|---------|
| ⇅ | Column is sortable (click to sort) |
| ▲ | Sorted ascending (A→Z, 0→9, oldest→newest) |
| ▼ | Sorted descending (Z→A, 9→0, newest→oldest) |
| 🚫 | Block/Unblock institution/service (when edit mode enabled) |
| ⭐ | Highlight/Unhighlight institution (when edit mode enabled) |
| ✏️ | Toggle edit mode for block/highlight lists (in settings) |
| ☑ | Filter active (showing matching results) |
| ☐ | Filter inactive (hiding matching results) |

## Common Workflows

### Workflow 1: Find Soonest Available Appointment
```
1. Set your search criteria (location, specialty, etc.)
2. Click "Ieškoti" (Search)
3. Click "Anksčiausias laikas" column header
4. First result is soonest available
```

### Workflow 2: Find Appointment Without Referral
```
1. Uncheck "Su siuntimu" filter
2. Keep only "Be siuntimo" checked
3. Click "Ieškoti" (Search)
4. All results require no referral
```

### Workflow 3: Compare Institutions
```
1. Click "Įstaiga / Gydytojas" to sort alphabetically
2. Institutions grouped together
3. Click chevron to expand and see doctors
4. Compare available times and slots
```

### Workflow 4: Adult Services Only
```
1. Uncheck "Vaikams" filter
2. All children's services hidden
3. Cleaner results for adult appointments
```

## Data Interpretation

**Available Slots Display:**
- "254 – įstaigoje" = 254 slots available at institution
- "20 – pas gydytoją" = 20 slots available with specific doctor

**Date Format:**
- "2025-10-02 08:40 Kt." = October 2, 2025 at 8:40 AM, Wednesday (Ketvirtadienis)

**Day Abbreviations:**
- Pr. = Pirmadienis (Monday)
- An. = Antradienis (Tuesday)
- Tr. = Trečiadienis (Wednesday)
- Kt. = Ketvirtadienis (Thursday)
- Pn. = Penktadienis (Friday)

## Limitations

- Cannot sort while rows are expanded (collapse first)
- Pagination loads new results gradually (filters apply automatically)
- Cannot multi-column sort (yet)
- Cannot export filtered results (yet)

## Reset to Defaults

**Clear all filters:**
1. Check all filter checkboxes
2. Filters return to default state (all enabled)

**Clear saved preferences:**
1. Press F12 (Developer Tools)
2. Go to Application → Local Storage
3. Find and delete `ipr_table_filters` key
4. Refresh page

---

*For detailed installation instructions, see INSTALL.md*  
*For technical documentation, see DEVELOPMENT_NOTES.md*

