# Development Notes for AI Continuation

## Project Overview

This is a Tampermonkey userscript for enhancing the browsing experience on https://ipr.esveikata.lt/, a Lithuanian healthcare appointment booking system. The script adds sortable tables, advanced filtering, and UI improvements.

## Architecture

### Key Components

1. **Sorting System** (`sortTable`, `getCellValue`, `cleanInstitutionNameForSorting`)
   - Physical DOM reordering (not CSS-based) to work with Angular's row expansion
   - Custom comparators for different column types (text, date, number)
   - Special handling for institution names (removes abbreviations for sorting)

2. **Filtering System** (`filterState`, `applyFilters`, `shouldRowBeVisible`)
   - State stored in localStorage (`ipr_table_filters`)
   - Three filter groups: Payment, Referral, Service (Vaikams)
   - At least one option must be selected for Payment and Referral (enforced in event handlers)

3. **Row Expansion Handling** (`observeDetailRows`, `moveDetailRowAfterParent`)
   - Angular inserts detail rows (id="row0") after clicking parent rows (id="group0")
   - MutationObserver catches new detail rows and repositions them after parent
   - Critical: Temporarily disconnects observer during moves to prevent infinite loops

4. **Pagination Support** (`observeTablePagination`)
   - Detects when infinite scroll adds new rows
   - Applies name cleanup and filters to newly loaded content

5. **Filter UI Integration** (`createFilterPanel`)
6. **Settings Panel & State** (`openSettingsModal`, `createSettingsModal`, backup/restore/import/export)
   - Right-side slide-in panel without overlay
   - Sections:
     - Blockavimas: ✏️ toggles for edit mode per column, visibility toggle (show blocked)
     - Išryškinimas: ✏️ toggle for edit mode, visibility toggle (toggle highlight styling), color picker
     - Lists: blocked institutions/services, highlighted institutions with remove buttons
     - Backup: create/restore backup, import/export JSON
   - State keys in localStorage:
     - `ipr_table_filters` (filters)
     - `ipr_blocklist` (blocklist/edit/visibility)
     - `ipr_highlight` (highlight/edit/visibility/color)
     - `ipr_backup` (on-demand backup payload)
   - Filters inserted into existing Angular form structure
   - Split across two form-group rows
   - Horizontal layout with title on left, checkboxes on right

## Critical Implementation Details

### Why Physical DOM Reordering?

Initial approach used CSS `order` property with flexbox, but this broke Angular's row expansion logic. Angular uses `.insertBefore()` or `.appendChild()` which relies on actual DOM position. Solution: physically reorder rows in DOM and move detail rows along with their parents.

### Detail Row Positioning

Angular adds detail rows with pattern:
- Parent: `<tr id="group0" class="active">`
- Details: `<tr id="row0">` (can be multiple)

When sorting:
1. Sort only parent rows (`tr.active`)
2. Move parent + all associated detail rows together
3. MutationObserver watches for new detail rows and repositions them

### CPU Spike Prevention

MutationObserver that repositions detail rows must:
1. Check if row is already in correct position (`isDetailRowInCorrectPosition`)
2. Disconnect before moving
3. Reconnect after 10ms delay
4. This prevents infinite loop: move → trigger observer → move → trigger...

### Filter Persistence on Logged-In Page

Angular re-renders search form frequently when logged in, removing injected filters. Solution:
- MutationObserver continuously monitors
- Checks for existence using `searchForm.querySelector('[data-ipr-filter="true"]')`
- Re-adds filters if they disappear
- Uses attribute marker (`data-ipr-filter`) instead of boolean flag

### Institution Name Sorting

Names like "UAB Diagnostinis centras" and "Diagnostinis centras, UAB" should sort together. Solution:
1. Remove leading prefixes: UAB, VšĮ, AB, MB, IĮ, Viešoji įstaiga, Respublikinė, Regioninė
2. Remove trailing suffixes: ", UAB", ", VšĮ", etc.
3. Remove quotes: "" '' „"
4. Normalize whitespace
5. Convert to lowercase for comparison

Display cleanup removes " /" but keeps abbreviations.

## Data Structure

### Filter State
### Blocklist State
```javascript
{
    editModeEnabled: { institution: false, service: false },
    visibility: { showBlocked: false },
    blockedInstitutions: [],
    blockedServices: []
}
```

### Highlight State
```javascript
{
    editModeEnabled: false,
    visibility: { showHighlighted: true },
    color: '#e6ffed',
    highlightedInstitutions: []
}
```

```javascript
{
    payment: {
        pacientas: true,
        ligoniuKasos: true
    },
    referral: {
        suSiuntimu: true,
        beSiuntimo: true
    },
    vaikams: true
}
```

### Table Structure
```html
<tbody>
  <!-- Main row (always has class="active") -->
  <tr id="group0" class="active">...</tr>
  
  <!-- Detail rows (same id prefix, different suffix) -->
  <tr id="row0">...</tr>  <!-- Doctor 1 -->
  <tr id="row0">...</tr>  <!-- Doctor 2 -->
  
  <!-- Next main row -->
  <tr id="group1" class="active">...</tr>
  <tr id="row1">...</tr>
</tbody>
```

## Known Issues & Workarounds

### Issue: Filters Flash and Disappear
**Cause**: Angular re-renders form  
**Solution**: Continuous MutationObserver with existence check

### Issue: Expanded Rows Appear at Top After Sorting
**Cause**: Angular inserts at beginning of tbody  
**Solution**: MutationObserver repositions detail rows immediately after insertion

### Issue: CPU Spike When Expanding
**Cause**: MutationObserver infinite loop  
**Solution**: Position check + disconnect/reconnect pattern

### Issue: Pagination Breaks Filters
### Issue: Site CSS Overrides Row Colors
**Cause**: Site sets background colors on `td` elements ([styles.css](https://ipr.esveikata.lt/styles.0c6fa0b9fd234a57.css))
**Solution**: When highlighting, set inline `background-color: <color> !important` on both `tr` and all `td` in the row (and detail rows). This guarantees our highlight remains visible.
**Cause**: New rows added without filter application  
**Solution**: Separate pagination MutationObserver

## Selectors Reference

### Search Form (Both Logged In/Out)
- Container: `pat-main-slots-search-form`
- Form groups: `.form-group` (0=municipality/org, 1=profession/practitioner, 2=service/dates, 3=buttons)

### Results Table
- Container: `pat-main-slots-search-results`
- Table: `pat-main-slots-search-results table.table`
- Headers: `thead th`
- Main rows: `tbody tr.active` or `tr[id^="group"]`
- Detail rows: `tr[id^="row"]`
- Tbody: `tbody#scroll[infinite-scroll]`

### Table Columns (0-indexed)
0. Įstaiga / Gydytojas (Institution/Doctor)
1. Paslauga (Service)
2. Apmokėjimas (Payment)
3. Siuntimo poreikis (Referral requirement)
4. Anksčiausias laikas (Earliest time)
5. Laisvi laikai už laikotarpį (Available slots)
6. (Empty action column with chevron)

## Future Enhancement Ideas

### High Priority
- [ ] Modal view for time slot links (`<a id="group1Times0">`) to avoid navigation
- [ ] Export filtered/sorted results to CSV
- [ ] Keyboard navigation (arrow keys to navigate sorted rows)
- [ ] Visual count of visible vs total rows

### Medium Priority
- [ ] Multi-column sorting (Ctrl+Click for secondary sort)
- [ ] Quick filter presets (e.g., "Earliest available", "No referral needed")
- [ ] Highlight rows with appointments today/this week
- [ ] Search/filter within table (text search across all columns)

### Low Priority
- [ ] Row zebra striping that updates after sorting
- [ ] Sticky table header when scrolling
- [ ] Bookmark/favorite specific institutions
- [ ] Dark mode support
- [ ] Configurable date format display

## Testing Checklist

When making changes, test:
- [ ] Sorting each column (ascending/descending)
- [ ] Expanding rows before and after sorting
- [ ] All filter combinations (including edge cases with all unchecked)
- [ ] Pagination loading while filters active
- [ ] Logged-in vs logged-out page layout
- [ ] Filter persistence across page reload
- [ ] Browser console for errors
- [ ] Performance (CPU usage when expanding/sorting/filtering)

## Code Style Guidelines

- Use descriptive function names
- Add comments explaining "why" not "what"
- Keep functions focused (single responsibility)
- Avoid global pollution (wrap in IIFE)
- Use MutationObserver for dynamic content, not polling
- Disconnect observers before removing elements
- Always validate DOM elements exist before accessing properties

## Configurable Arrays

For easier maintenance and extension, key matching criteria are stored in arrays at the top of the code:

### `CHILDREN_SERVICE_KEYWORDS` (lines ~106-114)
Keywords to identify children's services for the "Vaikams" filter.
```javascript
const CHILDREN_SERVICE_KEYWORDS = [
    'vaikams',
    'vaikų',
    'kūdikiams'
];
```
**To add more**: Simply add new terms to the array. All matching is case-insensitive.

### `ORGANIZATION_ABBREVIATIONS` (lines ~362-372)
Company type abbreviations to ignore when sorting institution names.
```javascript
const ORGANIZATION_ABBREVIATIONS = [
    'UAB', 'VšĮ', 'VŠĮ', 'AB', 'MB', 'IĮ'
];
```
**To add more**: Add new abbreviations (e.g., 'TŪB', 'KŪB').

### `ORGANIZATION_PREFIXES` (lines ~376-384)
Full-word organizational descriptors to remove for sorting.
```javascript
const ORGANIZATION_PREFIXES = [
    'uždaroji akcinė bendrovė',
    'viešoji įstaiga',
    'respublikinė',
    'regioninė'
];
```
**To add more**: Add descriptive terms (e.g., 'nacionalinė', 'savivaldybės').

## Common Patterns

### Adding New Filters
1. Update `filterState` object
2. Update `FILTER_STORAGE_KEY` if changing structure
3. Add HTML in `createFilterPanel()`
4. Add event listener with `saveFilterState()` and `applyFilters()`
5. Update `shouldRowBeVisible()` logic
6. Test persistence and validation

### Adding New Column Cleanup
1. Update `getCellValue()` with column index check
2. Add parser function if needed (like `parseDate`, `parseNumber`)
3. Update `cleanupInstitutionNames()` if display cleanup needed
4. Test sorting behavior

### Working with Angular's Dynamic Content
1. Never assume elements exist - always check
2. Use MutationObserver for detection, not setInterval
3. Mark injected elements with data attributes (e.g., `data-ipr-filter`)
4. Expect elements to be removed/re-rendered at any time
5. Make initialization idempotent (safe to call multiple times)

## File Structure

```
ipr/
├── ipr-enhancements.user.js   # Main Tampermonkey script
├── README.md                   # User documentation
└── DEVELOPMENT_NOTES.md        # Technical documentation (this file)
```

## Dependencies

None. Pure vanilla JavaScript.

## Build/Deploy

No build process required. Users install directly from source.

## Version History

- **v1.0**: Initial release
  - Sortable tables
  - Advanced filtering
  - Name cleanup
  - Pagination support
  - Row expansion preservation

## Contact & Support

Report issues or suggest features through GitHub issues.

---

**Note for AI Developers**: This codebase uses MutationObservers extensively. Be very careful with observer lifecycle (disconnect/reconnect) to avoid memory leaks and infinite loops. Always test with Angular's dynamic re-rendering in mind.

