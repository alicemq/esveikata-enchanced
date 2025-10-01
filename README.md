# IPR esveikata.lt Browsing Enhancements

A Tampermonkey userscript that adds powerful browsing enhancements to the Lithuanian healthcare appointment booking system at https://ipr.esveikata.lt/.

## Features

### 🔄 Sortable Search Results Table
- **Click any column header** to sort the results
- **Smart sorting** by column type:
  - Institution names: Alphabetical (ignoring company abbreviations and quotes)
  - Services: Alphabetical
  - Payment type: Alphabetical
  - Referral requirement: Alphabetical
  - Earliest time: Chronological date/time parsing
  - Available slots: Numeric
- **Visual indicators**: Shows sort direction (▲/▼) on active column
- **Preserves expansion**: Row details stay with their parent when sorting

### 🎯 Advanced Filtering
- **Apmokėjimas (Payment)**: Filter by Pacientas or Ligonių kasos
- **Siuntimas (Referral)**: Filter by Su siuntimu or Be siuntimo
- **Paslauga (Service)**: Toggle visibility of children's services (Vaikams)
- **Persistent state**: Filter preferences saved to browser localStorage
- **Validation**: At least one option must remain selected for payment and referral filters
- **Integrated UI**: Filters appear directly in the search form

### 🚫 Block & ⭐ Highlight
- **Blocklist (Institutions/Services)**:
  - Toggle visibility of blocked items (Rodyti užblokuotus)
  - Enable edit mode via ✏️ in settings to show 🚫 icons in table
  - Click 🚫 next to an institution/service to add/remove from blocklist
- **Highlight (Institutions)**:
  - Enable edit mode via ✏️ in settings to show ⭐ icons in table
  - Click ⭐ next to an institution to add/remove from highlight list
  - Change highlight color via color picker
  - “Rodyti išryškintas” toggles highlight styling on/off (does not hide rows)

### 💾 Settings Backup/Restore
- Create a browser-stored backup
- Restore from backup
- Export settings to JSON
- Import settings from JSON

### 🧹 Name Cleanup
- **Display**: Removes trailing " /" from institution names
- **Sorting**: Ignores quotes, abbreviations (UAB, VšĮ, AB, MB, IĮ), and organizational prefixes (Respublikinė, Regioninė, Viešoji įstaiga)

### 🔄 Pagination Support
- Automatically applies filters to newly loaded results
- Cleans up institution names in paginated content

## Installation

1. **Install Tampermonkey**
   - [Chrome Web Store](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
   - [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
   - [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd)

2. **Install the script**
   - Open Tampermonkey dashboard
   - Click "Create a new script"
   - Copy the contents of `ipr-enhancements.user.js`
   - Paste into the editor
   - Save (Ctrl+S or File → Save)

3. **Visit the site**
   - Navigate to https://ipr.esveikata.lt/
   - Perform a search for appointments
   - The enhancements will activate automatically

## Usage

### Sorting
1. Perform a search for available appointments
2. Click any column header to sort by that column
3. Click the same header again to reverse the sort direction
4. Sort indicators (⇅ ▲ ▼) show the current sort state

### Filtering
1. Use the filter checkboxes in the search form:
   - **Apmokėjimas**: Show/hide patient-paid or insurance-covered appointments
   - **Siuntimas**: Show/hide appointments requiring referrals
   - **Paslauga → Vaikams**: Uncheck to hide children's services
2. Filter settings are automatically saved
3. Filters persist across page reloads

### Row Expansion
- Click on any row or the available slots number to expand
- Detail rows appear directly below the parent row (even after sorting)
- Click again or the chevron to collapse

## Compatibility

- ✅ Works on both logged-out and logged-in pages
- ✅ Compatible with Angular dynamic content
- ✅ Handles infinite scroll pagination
- ✅ Preserves all native site functionality

## Browser Support

Tested and working on:
- Google Chrome
- Microsoft Edge
- Mozilla Firefox

## Configuration

The script includes configurable arrays for easy customization (edit the script):

**Children's service keywords** (line ~107):
```javascript
const CHILDREN_SERVICE_KEYWORDS = ['vaikams', 'vaikų', 'kūdikiams'];
```
Add more terms to improve "Vaikams" filter detection.

**Organization abbreviations** (line ~363):
```javascript
const ORGANIZATION_ABBREVIATIONS = ['UAB', 'VšĮ', 'AB', 'MB', 'IĮ'];
```
Add more company types to improve sorting.

**Organization prefixes** (line ~377):
```javascript
const ORGANIZATION_PREFIXES = ['viešoji įstaiga', 'respublikinė', 'regioninė'];
```
Add more descriptive terms to ignore when sorting.

## Technical Details

- **No external dependencies**: Pure JavaScript
- **Non-invasive**: Does not modify Angular application code
- **Performance optimized**: Uses MutationObserver for efficient DOM monitoring
- **Safe**: Only adds CSS and event listeners, doesn't break existing functionality
- **Configurable**: Key matching criteria stored in arrays for easy extension

## Storage

Filter preferences are stored in browser's localStorage:
- Key: `ipr_table_filters`
- Can be cleared from browser's developer tools (F12 → Application → Local Storage)

## Troubleshooting

**Filters disappearing on logged-in page?**
- The script continuously monitors and re-adds filters if Angular removes them

**Expanded rows appearing in wrong position?**
- MutationObserver automatically repositions detail rows after their parent

**CPU spike when expanding rows?**
- Fixed with position verification to prevent observer loops

**Filters not applying to new pagination results?**
- Pagination observer automatically applies filters to newly loaded rows

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

MIT License - feel free to use and modify as needed.

## Author

Created for improving the user experience of the Lithuanian e-health appointment booking system.

