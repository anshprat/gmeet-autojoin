// Google Meet Auto-Join Content Script

let joinAttempted = false;
let retryCount = 0;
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

// Multiple methods to find join button
function findJoinButton() {
  // Method 1: Aria-label based (case-insensitive check in code)
  const ariaSelectors = [
    'button[aria-label*="Join"]',
    'button[aria-label*="join"]',
    'button[aria-label*="JOIN"]',
    '*[role="button"][aria-label*="Join"]',
    '*[role="button"][aria-label*="join"]',
    '*[role="button"][aria-label*="JOIN"]'
  ];
  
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
  
  // Method 3: XPath for text content (fallback)
  const xpathSelectors = [
    "//button[contains(translate(text(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'join')]",
    "//div[@role='button' and contains(translate(text(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'join')]"
  ];
  
  // Try aria-label selectors first (most reliable)
  for (const selector of ariaSelectors) {
    const button = document.querySelector(selector);
    if (button && button.offsetParent !== null && !button.disabled) {
      return button;
    }
  }
  
  // Try common selector patterns
  for (const selector of selectorPatterns) {
    const button = document.querySelector(selector);
    if (button && button.offsetParent !== null && !button.disabled) {
      // Verify it's likely a join button by checking text content
      const text = button.textContent || button.innerText || '';
      const ariaLabel = button.getAttribute('aria-label') || '';
      if (text.toLowerCase().includes('join') || ariaLabel.toLowerCase().includes('join')) {
        return button;
      }
    }
  }
  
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
  
  // Method 4: Search all buttons for join text
  const allButtons = document.querySelectorAll('button, div[role="button"]');
  for (const button of allButtons) {
    if (button.offsetParent === null || button.disabled) continue;
    
    const text = (button.textContent || button.innerText || '').toLowerCase();
    const ariaLabel = (button.getAttribute('aria-label') || '').toLowerCase();
    
    if (text.includes('join') || ariaLabel.includes('join')) {
      // Make sure it's not a "leave" or other join-related button
      if (!text.includes('leave') && !ariaLabel.includes('leave')) {
        return button;
      }
    }
  }
  
  return null;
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
    console.log('[Auto-Join] Join button found, clicking...');
    joinAttempted = true;
    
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
  } else if (retryCount < MAX_RETRIES) {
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
    if (!joinAttempted && retryCount < MAX_RETRIES) {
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

