// Google Meet Auto-Join Content Script

let joinAttempted = false;
let retryCount = 0;
let countdownOverlay = null;
let countdownInterval = null;
let countdownCancelled = false;
const MAX_RETRIES = 10;
const RETRY_DELAY = 1000; // 1 second

// Extract meeting ID from URL
function extractMeetingId() {
  const url = window.location.href;
  const match = url.match(/meet\.google\.com\/([a-z]+-[a-z]+-[a-z]+)/i);
  if (match) {
    return match[1].toLowerCase();
  }
  return null;
}

// Check if meeting ID is in whitelist
async function isMeetingIdWhitelisted(meetingId) {
  const result = await chrome.storage.sync.get(['meetingIds', 'enabled']);
  
  // If disabled, don't auto-join
  if (result.enabled === false) {
    return false;
  }
  
  // If no whitelist exists or empty, allow all meetings
  if (!result.meetingIds || result.meetingIds.length === 0) {
    return true;
  }
  
  // Check if meeting ID is in whitelist
  return result.meetingIds.includes(meetingId.toLowerCase());
}

// Check if aria-label matches join button patterns
function isJoinButtonAriaLabel(ariaLabel) {
  if (!ariaLabel) return false;
  
  const label = ariaLabel.toLowerCase();
  
  // Match specific join button patterns
  // "Join now", "Join meeting", "Join" (standalone or at start), etc.
  // But NOT "joined" (past tense) or "People - 1 joined" type patterns
  const joinPatterns = [
    /^join\s+now/i,
    /^join\s+meeting/i,
    /^join$/i,
    /^join\s/i,  // "Join " at the start
    /\bjoin\s+now\b/i,
    /\bjoin\s+meeting\b/i
  ];
  
  // Exclude patterns that are NOT join buttons
  const excludePatterns = [
    /\bjoined\b/i,  // Past tense - not a join button
    /people.*joined/i,  // "People - 1 joined" type patterns
    /.*\d+\s+joined/i  // Any number followed by "joined"
  ];
  
  // First check exclusions
  for (const pattern of excludePatterns) {
    if (pattern.test(label)) {
      return false;
    }
  }
  
  // Then check if it matches join patterns
  for (const pattern of joinPatterns) {
    if (pattern.test(label)) {
      return true;
    }
  }
  
  return false;
}

// Multiple methods to find join button
function findJoinButton() {
  // Method 1: Aria-label based with specific patterns
  const allButtons = document.querySelectorAll('button, *[role="button"]');
  for (const button of allButtons) {
    if (button.offsetParent === null || button.disabled) continue;
    
    const ariaLabel = button.getAttribute('aria-label') || '';
    if (isJoinButtonAriaLabel(ariaLabel)) {
      return button;
    }
  }
  
  // Method 2: Common class/ID patterns (Google Meet specific)
  const selectorPatterns = [
    'button[data-is-muted="false"]',
    'button[jsname="Qx7uuf"]',
    'button[jsname="Qx7uuf"]:not([disabled])',
    'div[role="button"][data-is-muted="false"]',
    'button.VfPpkd-LgbsSe',
    'button[data-promo-animation-type]',
    'div[data-promo-animation-type] button'
  ];
  
  // Try common selector patterns
  for (const selector of selectorPatterns) {
    const button = document.querySelector(selector);
    if (button && button.offsetParent !== null && !button.disabled) {
      // Verify it's likely a join button by checking text content and aria-label
      const text = (button.textContent || button.innerText || '').toLowerCase();
      const ariaLabel = button.getAttribute('aria-label') || '';
      
      // Check if it's a join button (not "joined" or other false positives)
      if (isJoinButtonAriaLabel(ariaLabel)) {
        return button;
      }
      
      // Also check text content for join patterns
      if (text.match(/^join\s+now|^join\s+meeting|^join$/i) && 
          !text.includes('joined') && 
          !text.includes('leave')) {
        return button;
      }
    }
  }
  
  // Method 3: XPath for text content (fallback)
  const xpathSelectors = [
    "//button[contains(translate(text(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'join now')]",
    "//button[contains(translate(text(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'join meeting')]",
    "//div[@role='button' and contains(translate(text(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'join now')]",
    "//div[@role='button' and contains(translate(text(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'join meeting')]"
  ];
  
  // Try XPath selectors
  for (const xpath of xpathSelectors) {
    const result = document.evaluate(
      xpath,
      document,
      null,
      XPathResult.FIRST_ORDERED_NODE_TYPE,
      null
    );
    const button = result.singleNodeValue;
    if (button && button.offsetParent !== null && !button.disabled) {
      return button;
    }
  }
  
  // Method 4: Search all buttons for join text (more specific)
  for (const button of allButtons) {
    if (button.offsetParent === null || button.disabled) continue;
    
    const text = (button.textContent || button.innerText || '').toLowerCase().trim();
    const ariaLabel = button.getAttribute('aria-label') || '';
    
    // Check for specific join patterns in text
    if (text.match(/^join\s+now|^join\s+meeting|^join$/i) && 
        !text.includes('joined') && 
        !text.includes('leave')) {
      return button;
    }
    
    // Check aria-label with our specific function
    if (isJoinButtonAriaLabel(ariaLabel)) {
      return button;
    }
  }
  
  return null;
}

// Create countdown overlay
function createCountdownOverlay(seconds) {
  // Remove existing overlay if any
  if (countdownOverlay) {
    countdownOverlay.remove();
  }
  
  // Create overlay container
  const overlay = document.createElement('div');
  overlay.id = 'gmeet-autojoin-countdown';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.7);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 999999;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  `;
  
  // Create countdown circle container
  const circleContainer = document.createElement('div');
  circleContainer.style.cssText = `
    position: relative;
    width: 200px;
    min-height: 280px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  `;
  
  // Create SVG for the ring
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '200');
  svg.setAttribute('height', '200');
  svg.style.cssText = 'position: absolute; transform: rotate(-90deg);';
  
  // Background circle (gray)
  const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  bgCircle.setAttribute('cx', '100');
  bgCircle.setAttribute('cy', '100');
  bgCircle.setAttribute('r', '90');
  bgCircle.setAttribute('fill', 'none');
  bgCircle.setAttribute('stroke', '#e0e0e0');
  bgCircle.setAttribute('stroke-width', '8');
  
  // Progress circle (green)
  const progressCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  progressCircle.setAttribute('cx', '100');
  progressCircle.setAttribute('cy', '100');
  progressCircle.setAttribute('r', '90');
  progressCircle.setAttribute('fill', 'none');
  progressCircle.setAttribute('stroke', '#4caf50');
  progressCircle.setAttribute('stroke-width', '8');
  progressCircle.setAttribute('stroke-linecap', 'round');
  progressCircle.setAttribute('stroke-dasharray', '565.48'); // 2 * PI * 90
  progressCircle.setAttribute('stroke-dashoffset', '565.48');
  progressCircle.id = 'countdown-progress';
  
  svg.appendChild(bgCircle);
  svg.appendChild(progressCircle);
  
  // Create text display
  const textDisplay = document.createElement('div');
  textDisplay.id = 'countdown-text';
  textDisplay.style.cssText = `
    position: relative;
    font-size: 48px;
    font-weight: 600;
    color: white;
    z-index: 1;
    text-align: center;
  `;
  textDisplay.textContent = seconds;
  
  // Create label
  const label = document.createElement('div');
  label.style.cssText = `
    position: relative;
    font-size: 16px;
    color: #b0b0b0;
    margin-top: 8px;
    z-index: 1;
    text-align: center;
  `;
  label.textContent = 'Joining in...';
  
  // Create cancel button
  const cancelButton = document.createElement('button');
  cancelButton.id = 'countdown-cancel';
  cancelButton.textContent = 'Cancel';
  cancelButton.style.cssText = `
    position: relative;
    margin-top: 20px;
    padding: 10px 24px;
    background-color: #ea4335;
    color: white;
    border: none;
    border-radius: 4px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    z-index: 1;
    transition: background-color 0.2s;
  `;
  cancelButton.addEventListener('mouseenter', () => {
    cancelButton.style.backgroundColor = '#c5221f';
  });
  cancelButton.addEventListener('mouseleave', () => {
    cancelButton.style.backgroundColor = '#ea4335';
  });
  
  circleContainer.appendChild(svg);
  circleContainer.appendChild(textDisplay);
  circleContainer.appendChild(label);
  circleContainer.appendChild(cancelButton);
  overlay.appendChild(circleContainer);
  
  document.body.appendChild(overlay);
  countdownOverlay = overlay;
  
  return { overlay, progressCircle, textDisplay, cancelButton };
}

// Remove countdown overlay
function removeCountdownOverlay(resetCancelled = true) {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  if (countdownOverlay) {
    countdownOverlay.remove();
    countdownOverlay = null;
  }
  // Only reset cancelled flag if explicitly requested (e.g., when countdown finishes naturally)
  // Don't reset it when user cancels
  if (resetCancelled) {
    countdownCancelled = false;
  }
}

// Cancel countdown and prevent auto-join
function cancelCountdown() {
  countdownCancelled = true;
  removeCountdownOverlay(false); // Don't reset cancelled flag
  // Keep joinAttempted = true to prevent restarting the countdown
  // User can still manually click join if they want
  console.log('[Auto-Join] Countdown cancelled by user - auto-join disabled for this page');
}

// Start countdown and then join
async function startCountdownAndJoin(joinButton, countdownSeconds) {
  // Double-check if cancelled before starting
  if (countdownCancelled) {
    console.log('[Auto-Join] Countdown cancelled, not starting');
    return;
  }
  
  if (countdownSeconds <= 0) {
    // No countdown, join immediately
    clickJoinButton(joinButton);
    return;
  }
  
  // Reset cancelled flag only when starting a new countdown
  countdownCancelled = false;
  const { progressCircle, textDisplay, cancelButton } = createCountdownOverlay(countdownSeconds);
  const circumference = 2 * Math.PI * 90; // radius is 90
  let remaining = countdownSeconds;
  
  // Add cancel button click handler
  cancelButton.addEventListener('click', () => {
    cancelCountdown();
  });
  
  // Update display immediately
  textDisplay.textContent = remaining;
  progressCircle.style.strokeDashoffset = circumference.toString();
  
  countdownInterval = setInterval(() => {
    // Check if cancelled
    if (countdownCancelled) {
      clearInterval(countdownInterval);
      countdownInterval = null;
      return;
    }
    
    remaining--;
    
    if (remaining <= 0) {
      // Countdown finished
      if (!countdownCancelled) {
        removeCountdownOverlay(true); // Reset cancelled flag when countdown finishes naturally
        clickJoinButton(joinButton);
      }
    } else {
      // Update display
      textDisplay.textContent = remaining;
      const progress = (countdownSeconds - remaining) / countdownSeconds;
      const offset = circumference - (progress * circumference);
      progressCircle.style.strokeDashoffset = offset.toString();
    }
  }, 1000);
}

// Click join button helper
function clickJoinButton(joinButton) {
  // Scroll button into view if needed
  joinButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
  
  // Small delay to ensure button is ready
  setTimeout(() => {
    try {
      // Try click method
      joinButton.click();
      console.log('[Auto-Join] Join button clicked successfully');
    } catch (error) {
      console.error('[Auto-Join] Error clicking button:', error);
      // Try alternative: dispatch mouse event
      const clickEvent = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: window
      });
      joinButton.dispatchEvent(clickEvent);
    }
  }, 300);
}

// Attempt to click join button
async function attemptJoin() {
  if (joinAttempted) {
    return;
  }
  
  const meetingId = extractMeetingId();
  if (!meetingId) {
    return; // Not on a meeting page
  }
  
  // Check if meeting is whitelisted (or whitelist is empty)
  const isWhitelisted = await isMeetingIdWhitelisted(meetingId);
  if (!isWhitelisted) {
    console.log('[Auto-Join] Meeting ID not in whitelist or extension disabled');
    return;
  }
  
  const joinButton = findJoinButton();
  
  if (joinButton) {
    // If user has cancelled, don't start countdown again
    if (countdownCancelled) {
      console.log('[Auto-Join] Join button found but auto-join was cancelled by user');
      return;
    }
    
    console.log('[Auto-Join] Join button found, starting countdown...');
    joinAttempted = true;
    
    // Get countdown timer setting
    const result = await chrome.storage.sync.get(['countdownSeconds']);
    const countdownSeconds = result.countdownSeconds !== undefined ? result.countdownSeconds : 10;
    
    // Start countdown and then join
    startCountdownAndJoin(joinButton, countdownSeconds);
  } else if (retryCount < MAX_RETRIES && !countdownCancelled) {
    retryCount++;
    console.log(`[Auto-Join] Join button not found, retrying... (${retryCount}/${MAX_RETRIES})`);
    setTimeout(attemptJoin, RETRY_DELAY);
  } else {
    console.log('[Auto-Join] Join button not found after max retries');
  }
}

// Initialize when page loads
function init() {
  // Reset state for new page load
  joinAttempted = false;
  retryCount = 0;
  countdownCancelled = false;
  removeCountdownOverlay(); // Clean up any existing overlay
  
  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(attemptJoin, 1000);
    });
  } else {
    setTimeout(attemptJoin, 1000);
  }
  
  // Also listen for dynamic content changes
  const observer = new MutationObserver(() => {
    // Don't retry if user has cancelled or if already attempted
    if (!joinAttempted && !countdownCancelled && retryCount < MAX_RETRIES) {
      setTimeout(attemptJoin, 500);
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// Start the extension
init();

