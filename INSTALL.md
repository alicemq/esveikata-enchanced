# Installation Guide

## Quick Start

### 1. Install Tampermonkey

Choose your browser:

#### Chrome / Edge
1. Visit [Tampermonkey on Chrome Web Store](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
2. Click "Add to Chrome" or "Add to Edge"
3. Click "Add extension" when prompted

#### Firefox
1. Visit [Tampermonkey on Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
2. Click "Add to Firefox"
3. Click "Add" when prompted

### 2. Install the Script

#### Option A: Direct Install (Recommended)
1. Open the raw script file: [`ipr-enhancements.user.js`](https://raw.githubusercontent.com/YOUR_USERNAME/ipr/main/ipr-enhancements.user.js)
2. Tampermonkey will automatically detect it and show installation prompt
3. Click "Install"

#### Option B: Manual Install
1. Click the Tampermonkey icon in your browser
2. Click "Create a new script"
3. Delete the default content
4. Copy the entire contents of `ipr-enhancements.user.js`
5. Paste into the editor
6. Press Ctrl+S (Windows) or Cmd+S (Mac) to save
7. Close the editor tab

### 3. Verify Installation

1. Navigate to https://ipr.esveikata.lt/
2. You should see the Tampermonkey icon show "(1)" indicating one script is active
3. Perform a search for appointments
4. You should see:
   - Filter checkboxes in the search form
   - Sort indicators (⇅) on table headers
   - Settings gear next to "Paslauga: Vaikams" (open settings panel)
   - Institution names without trailing "/"

## Updating

### Automatic Updates (if configured)
1. The script checks for updates automatically
2. Update URLs in the script header (update `YOUR_USERNAME` in @updateURL and @downloadURL)

### Manual Update
1. Click Tampermonkey icon → Dashboard
2. Find "IPR esveikata.lt Enhancements"
3. Click the edit icon (pencil)
4. Replace all content with new version
5. Save (Ctrl+S)

## Uninstalling

1. Click Tampermonkey icon → Dashboard
2. Find "IPR esveikata.lt Enhancements"
3. Click the trash icon
4. Confirm deletion

## Troubleshooting

### Script Not Running
1. Check Tampermonkey is enabled (icon not grayed out)
2. Verify script is enabled in dashboard
3. Refresh the page (Ctrl+R)
4. Check browser console (F12) for errors

### Filters Not Appearing
1. Make sure you're on the search page (not just homepage)
2. Perform a search to load the form
3. Check console for "IPR Enhancements: Filters initialized" message
4. Try disabling and re-enabling the script

### Sorting Not Working
1. Perform a search to load results
2. Look for sort indicators (⇅) in table headers
3. Check console for "IPR Enhancements: Table made sortable" message
4. Try refreshing the page

### Filters Resetting
Filter preferences are stored in browser localStorage. If they reset:
1. Check browser isn't in Private/Incognito mode
2. Check localStorage isn't being cleared by browser/extensions
3. Browser console → Application → Local Storage → Check for `ipr_table_filters`

### Performance Issues
If you experience slowdowns:
1. Collapse all expanded rows before sorting
2. Clear browser cache
3. Check no other userscripts are conflicting
4. Report the issue with details (browser, number of results, etc.)

## Configuration

Most settings are in the settings panel (gear icon). Advanced defaults can be modified in the script:

### Filter Defaults
Edit lines 107-117 in `ipr-enhancements.user.js`:
```javascript
let filterState = {
    payment: {
        pacientas: true,      // Change to false to hide by default
        ligoniuKasos: true
    },
    referral: {
        suSiuntimu: true,
        beSiuntimo: true
    },
    vaikams: true            // Change to false to hide children's services by default
};
```

### Color Scheme
Edit lines 49-71 for filter label colors and other styling. Highlight color can be adjusted in the settings panel.

## Privacy

- **No data sent externally**: All processing happens in your browser
- **No tracking**: Script doesn't collect or send any information
- **Local storage only**: Filter preferences stored locally in your browser
- **Open source**: Full code available for review

## Support

- **Issues**: Report on GitHub Issues page
- **Questions**: Check DEVELOPMENT_NOTES.md for technical details
- **Updates**: Watch the repository for new releases

---

*Last updated: October 1, 2025*

