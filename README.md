# Meet Auto-Join Chrome Extension

A Chrome extension that automatically clicks the "Join" button on Google Meet™ pre-join pages. Optionally, you can configure a whitelist of meeting IDs to only auto-join specific meetings.

**Note:** Google Meet is a trademark of Google LLC. This extension is not affiliated with or endorsed by Google.

## Features

- **Automatic Join**: Automatically clicks the join button when you land on a Google Meet pre-join page
- **Enable/Disable Toggle**: Easily turn auto-join on or off via the extension popup
- **Meeting ID Whitelist**: Optionally configure a list of meeting IDs to only auto-join specific meetings
- **Smart Button Detection**: Uses multiple methods to reliably find and click the join button
- **Cross-Device Sync**: Settings are synced across your Chrome browsers

## Installation

### From Source

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in the top right)
4. Click "Load unpacked"
5. Select the extension directory (`gmeet-autojoin`)
6. The extension icon should appear in your Chrome toolbar

## Usage

### Basic Usage

1. Click the extension icon in your Chrome toolbar
2. Toggle "Enable Auto-Join" to turn the feature on/off
3. When enabled, the extension will automatically click the join button on any Google Meet pre-join page

### Using Meeting ID Whitelist

1. Click the extension icon
2. Enter a meeting ID in the input field (e.g., `abc-defg-hij`)
3. Click "Add" to add it to the whitelist
4. When a whitelist is configured, the extension will only auto-join meetings whose IDs are in the list
5. If the whitelist is empty, the extension will auto-join all meetings (when enabled)

### Managing Meeting IDs

- **Add**: Enter a meeting ID and click "Add"
- **Remove**: Click the "Remove" button next to any meeting ID
- **Clear All**: Click "Clear All" to remove all meeting IDs from the whitelist

## How It Works

The extension uses a content script that runs on Google Meet pages. It:

1. Detects when you're on a pre-join page
2. Extracts the meeting ID from the URL
3. Checks if the meeting ID is in your whitelist (if configured)
4. Uses multiple detection methods to find the join button:
   - Aria-label attributes
   - Common CSS selectors
   - Text content matching
   - XPath queries
5. Clicks the button when found
6. Retries if the button isn't immediately available (for dynamic content)

## Packaging

To create a zip file for Chrome Web Store upload, use one of the packaging scripts:

**Using bash script:**
```bash
./package.sh
```

**Using Node.js script:**
```bash
node package.js
```

Both scripts will:
- Extract the version from `manifest.json`
- Create a zip file named `gmeet-autojoin-v{version}.zip`
- Include only the necessary files (excludes development files like README, scripts, etc.)
- Output a ready-to-upload package

## Technical Details

- **Manifest Version**: 3
- **Permissions**: Storage (for settings), Host permissions for meet.google.com
- **Storage**: Uses Chrome sync storage for cross-device settings

## Troubleshooting

- **Extension not working**: Make sure "Enable Auto-Join" is toggled on in the popup
- **Not joining specific meetings**: Check if the meeting ID is in your whitelist (if whitelist is enabled)
- **Button not found**: The extension retries up to 10 times. If it still doesn't work, Google Meet may have changed their UI. Check the browser console for debug messages.

## Privacy

This extension:
- Only runs on Google Meet pages
- Stores settings locally in Chrome sync storage
- Does not collect or transmit any data
- Does not access your microphone, camera, or other permissions

## License

This project is open source and available for personal use.

