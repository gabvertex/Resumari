const SITE = 'https://resumari.vercel.app';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: `${SITE}/welcome` });

  // Chrome non inietta i content script nelle schede già aperte: senza questo
  // i bottoni comparirebbero solo dopo aver ricaricato YouTube.
  const tabs = await chrome.tabs.query({ url: 'https://www.youtube.com/*' });
  for (const { id } of tabs) {
    const target = { tabId: id };
    chrome.scripting.insertCSS({ target, files: ['styles.css'] }).catch(() => {});
    chrome.scripting.executeScript({ target, files: ['content.js'] }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'open-video' || !sender.tab) return;
  const { windowId } = sender.tab;
  // `open` va chiamato subito: dopo un await il click dell'utente non vale più.
  const opened = chrome.sidePanel.open({ windowId });
  const request = { videoId: message.videoId, title: message.title, windowId, at: Date.now() };
  Promise.all([opened, chrome.storage.session.set({ request })]).then(
    () => reply(true),
    async () => {
      // Il pannello non si è aperto: la richiesta non deve ripartire (e costare) più tardi.
      await chrome.storage.session.remove('request');
      reply(false);
    },
  );
  return true;
});
