// MV3 service worker: clicking the toolbar icon opens the side panel. Nothing else runs in the background.
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((e) => console.error('[background]', e));
});
