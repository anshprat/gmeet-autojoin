# Privacy Policy for Meet Auto-Join

**Last Updated:** November 14, 2025

## Overview

Meet Auto-Join is a Chrome extension that automatically clicks the "Join" button on Google Meet™ pre-join pages. This privacy policy explains our data practices and commitment to user privacy.

**Note:** Google Meet is a trademark of Google LLC. This extension is not affiliated with or endorsed by Google.

## Data Collection and Usage

**We do not collect, store, or transmit any user data to external servers.**

This extension:
- Does NOT collect any personal information
- Does NOT track user behavior or browsing history
- Does NOT transmit any data to external servers
- Does NOT use analytics or telemetry services
- Does NOT communicate with any third-party services
- Does NOT access your microphone, camera, or screen sharing

## Local Data Storage

The extension uses Chrome's built-in sync storage API to store the following data locally on your device:

### Stored Data
1. **Enabled/Disabled State**: A boolean value indicating whether auto-join is enabled or disabled
2. **Meeting ID Whitelist**: An optional list of meeting IDs that you choose to add for selective auto-joining

### Storage Details
- All data is stored locally using Chrome's `chrome.storage.sync` API
- If you have Chrome sync enabled, this data will be synced across your Chrome browsers (this is a Chrome feature, not controlled by this extension)
- You can clear this data at any time by removing the extension or clearing Chrome's extension storage
- No data is transmitted to any external servers or third parties

### Your Control
- You can add or remove meeting IDs at any time through the extension popup
- You can enable or disable the extension at any time
- All data remains under your complete control

## Permissions

The extension requests the following permissions:

### Storage Permission
This permission allows the extension to:
- Save your enabled/disabled preference
- Save your meeting ID whitelist (if configured)
- Sync settings across your Chrome browsers (if Chrome sync is enabled)

### Host Permissions (meet.google.com)
This permission allows the extension to:
- Run a content script on Google Meet pages
- Detect when you're on a pre-join page
- Extract the meeting ID from the URL
- Automatically click the join button when appropriate

The extension only runs on:
- `https://meet.google.com/*`

## What the Extension Does

The extension performs only the following operations:
1. Detects when you're on a Google Meet pre-join page
2. Extracts the meeting ID from the URL
3. Checks if the meeting ID is in your whitelist (if configured)
4. Uses multiple methods to find the join button
5. Automatically clicks the join button when found

All operations occur locally in your browser. No data leaves your device except through Chrome's sync storage (if you have Chrome sync enabled), which is a standard Chrome feature.

## Third-Party Services

This extension does not integrate with, communicate with, or share data with any third-party services. It only interacts with Google Meet pages in your browser.

## Data Security

- All data is stored locally using Chrome's secure storage API
- No data is transmitted to external servers
- The extension does not have access to your Google account credentials
- The extension does not have access to meeting content, audio, or video

## Children's Privacy

This extension does not knowingly collect information from children under 13 years of age. Since no data is transmitted to external servers, children's privacy is fully protected. Any locally stored data (meeting IDs and preferences) remains on the user's device.

## Changes to This Privacy Policy

We may update this privacy policy from time to time. Any changes will be reflected in the "Last Updated" date at the top of this document. Continued use of the extension after such changes constitutes acceptance of the updated privacy policy.

## Contact Information

If you have any questions or concerns about this privacy policy, please open an issue on our GitHub repository:
https://github.com/anshprat/gmeet-autojoin

## Compliance

This extension complies with:
- Chrome Web Store Developer Program Policies
- General Data Protection Regulation (GDPR)
- California Consumer Privacy Act (CCPA)
- Other applicable privacy regulations

## Your Rights

You have the right to:
- Access your stored data (meeting IDs and preferences) through the extension popup
- Modify your stored data at any time
- Delete your stored data by removing meeting IDs or uninstalling the extension
- Control whether the extension is enabled or disabled

Since all data is stored locally and not transmitted to external servers, you have complete control over your data.

## Summary

In simple terms: This extension automatically clicks the join button on Google Meet pre-join pages. It stores your preferences (enabled/disabled state and optional meeting ID whitelist) locally on your device using Chrome's storage API. It does not collect, transmit, or share any information with external servers. Your privacy is completely protected, and you have full control over all stored data.

