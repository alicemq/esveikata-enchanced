# AI Developer Handoff Notes

## Quick Context

**Project**: Tampermonkey userscript for https://ipr.esveikata.lt/  
**Purpose**: Add sortable tables, advanced filtering, and UI improvements to Lithuanian healthcare appointment booking system  
**Tech**: Vanilla JavaScript, works with Angular SPA  
**Status**: v1.1 (blocklist + highlight + backup/restore)  

## Critical Knowledge

### 1. Angular Dynamic Content
The site is an Angular app that dynamically adds/removes DOM elements. Never assume elements persist.

### 2. Row Structure
```
<tr id="group0" class="active">     ← Main row (institution)
<tr id="row0">                       ← Detail row (doctor 1)
<tr id="row0">                       ← Detail row (doctor 2)
```
All detail rows for a group share the same `id`. This is NOT a mistake.

### 3. Why Physical DOM Reordering?
We tried CSS `order` property first. It broke Angular's row expansion because Angular uses actual DOM position (.insertBefore) to add detail rows. Solution: physically move rows with .appendChild().

### 4. MutationObserver Pattern
```javascript
// ALWAYS follow this pattern to avoid infinite loops:
1. Check if action needed (avoid unnecessary work)
2. Disconnect observer
3. Do DOM modification
4. Reconnect observer after delay
```

### 5. Filter Persistence Issue
### 6. Settings & State Overview
- Right-side settings panel (no overlay)
- Edit modes (✏️) toggle in-table icons:
  - Block: 🚫 on institution/service cells; visibility toggle controls show/hide
  - Highlight: ⭐ on institution cells; visibility toggle controls styling only
- Backup/Restore/Import/Export for all settings (filters, blocklist, highlight)
- LocalStorage keys:
  - `ipr_table_filters`
  - `ipr_blocklist`
  - `ipr_highlight`
  - `ipr_backup`
On logged-in page, Angular re-renders the search form frequently, removing our injected filters. Solution: Continuous MutationObserver that re-adds them using `data-ipr-filter` marker to detect removal.

## Configuration Arrays (Easy to Extend)

Located at top of code, fully commented:

1. **`CHILDREN_SERVICE_KEYWORDS`** (line ~107)  
   Terms to identify children's services: `['vaikams', 'vaikų', 'kūdikiams']`

2. **`ORGANIZATION_ABBREVIATIONS`** (line ~363)  
   Company abbreviations to ignore in sorting: `['UAB', 'VšĮ', 'AB', 'MB', 'IĮ']`

3. **`ORGANIZATION_PREFIXES`** (line ~377)  
   Descriptive prefixes to remove: `['viešoji įstaiga', 'respublikinė', 'regioninė']`

## Current Observers

1. **Main Observer** - Monitors entire page for search form and results table appearing
2. **Detail Row Observer** - Catches expanded detail rows and repositions them after parent
3. **Pagination Observer** - Detects new rows from infinite scroll and applies filters
4. **Filter Observer** - (Implicit in main) Re-adds filters if Angular removes them

## File Overview

- **`ipr-enhancements.user.js`** - Main script (~1800+ lines, heavily commented)
- **`README.md`** - User-facing documentation
- **`DEVELOPMENT_NOTES.md`** - Deep technical documentation (READ THIS FIRST)
- **`INSTALL.md`** - Installation guide
- **`QUICK_REFERENCE.md`** - User quick reference
- **`AI_HANDOFF.md`** - This file

## Common Requests & How to Implement

### Add New Filter Keyword
1. Add term to `CHILDREN_SERVICE_KEYWORDS` array (line ~107)
2. Done. Logic uses `.some()` to check all terms.

### Add New Company Abbreviation
1. Add to `ORGANIZATION_ABBREVIATIONS` array (line ~363)
2. Logic rebuilds regex automatically from array.

### Add New Filter Group
1. Update `filterState` object
2. Add UI in `createFilterPanel()` function
3. Add validation event handlers
4. Update `shouldRowBeVisible()` logic
5. See DEVELOPMENT_NOTES.md "Adding New Filters" section for details

### Fix Sorting for New Column
1. Add case in `getCellValue()` function
2. Create parser if needed (like `parseDate`, `parseNumber`)
3. Test ascending/descending sort

## Testing Commands

**Load page and check console:**
```javascript
// Should see these messages:
"IPR Enhancements: Filters initialized"
"IPR Enhancements: Table made sortable and filterable"
```

**Check filter state in console:**
```javascript
localStorage.getItem('ipr_table_filters')
```

**Force reapply filters:**
```javascript
// In console after the script loads:
applyFilters()  // Won't work - function is scoped. Need to expose if needed.
```

## Known Edge Cases

1. **Some rows have extra leading spaces**: Handled by .trim()
2. **Some rows have trailing " /"**: Removed by cleanup
3. **Some names have quotes at start**: Removed before sorting
4. **Abbreviations can be at start OR end**: Both patterns handled
5. **Case variations (VšĮ vs VŠĮ)**: Case-insensitive matching

## Performance Notes

- **Sorting**: O(n log n) - acceptable for typical result sets (<200 rows)
- **Filtering**: O(n) - runs on each checkbox change and pagination
- **Observers**: Minimal overhead, disconnect when not needed
- **No memory leaks**: All observers properly disconnected when elements removed

## Next Developer Should Know

1. Read DEVELOPMENT_NOTES.md completely before making changes
2. Test on BOTH logged-out and logged-in pages
3. Test with filters in various states
4. Test pagination (scroll down to trigger infinite scroll)
5. Test row expansion before and after sorting
6. Check browser console for errors
7. Verify no CPU spikes when expanding rows
8. Confirm filter persistence after refresh

## Quick Debug Checklist

Issue → Check:
- Filters disappearing → `data-ipr-filter` attributes exist?
- Wrong sort order → `cleanInstitutionNameForSorting()` output
- Expanded rows wrong place → `moveDetailRowAfterParent()` being called?
- CPU spike → Infinite observer loop? Check disconnect/reconnect
- Pagination issues → `paginationObserver` detecting new rows?
- Filters not applying → `applyFilters()` being called? Check console

## Contact Previous Developer

If you need clarification on design decisions, all critical choices are documented with "WHY" comments in:
- DEVELOPMENT_NOTES.md
- Code comments prefixed with "CRITICAL:" or "NOTE:"

---

**Good luck! The code is well-structured and commented. Start with DEVELOPMENT_NOTES.md for deep dive.**

