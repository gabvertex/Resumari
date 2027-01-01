// Bottoni Resumari dentro YouTube. Il lavoro vero lo fa il pannello laterale.
(() => {
  const SITE = 'https://resumari.vercel.app';

  // Miniature: layout attuale, layout precedente, Shorts e anteprima al passaggio del mouse.
  const THUMBNAILS = [
    'a.ytLockupViewModelContentImage',
    'a.yt-lockup-view-model__content-image',
    'a#thumbnail',
    'ytm-shorts-lockup-view-model a.reel-item-endpoint',
    'ytd-video-preview a.ytdVideoPreviewMediaContainerLink',
    'ytd-video-preview a#media-container-link',
  ].join(',');
  // Playlist e mix: il link porta al primo video, non a quello che l'utente crede di scegliere.
  const COLLECTION = 'yt-collection-thumbnail-view-model, yt-collections-stack';
  const CHANNEL_PATH = /^\/(@[^/]+|(channel|user|c)\/[^/]+)/;

  const videoIdOf = (href) => {
    try {
      const url = new URL(href, location.origin);
      const id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/shorts\/([^/]+)/)?.[1];
      return /^[\w-]{11}$/.test(id || '') ? id : null;
    } catch {
      return null;
    }
  };

  // YouTube tiene nel DOM anche le pagine già visitate, nascoste.
  const visible = (selector) => [...document.querySelectorAll(selector)].find((el) => el.offsetParent);

  function createButton(kind, label, title, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `resumari-btn resumari-${kind}`;
    button.title = title;
    button.setAttribute('aria-label', title);
    const logo = document.createElement('img');
    logo.src = chrome.runtime.getURL('icons/button.png');
    logo.alt = '';
    button.append(logo);
    if (label) {
      const text = document.createElement('span');
      text.textContent = label;
      button.append(text);
    }
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick(button);
    });
    return button;
  }

  async function openVideo(videoId, title) {
    if (!videoId) return;
    let opened = false;
    try {
      opened = await chrome.runtime.sendMessage({ type: 'open-video', videoId, title });
    } catch {
      // Estensione aggiornata con la scheda aperta: il pannello non è più raggiungibile da qui.
    }
    if (!opened) window.open(`${SITE}/chat?video=${videoId}&action=transcript`, '_blank', 'noopener');
  }

  /** Tiene un solo bottone `kind`, dentro `parent` e prima di `before`. */
  function placeSingle(kind, parent, before, create) {
    for (const old of document.querySelectorAll(`.resumari-${kind}`)) {
      if (old.parentElement !== parent) old.remove();
    }
    if (parent && !parent.querySelector(`:scope > .resumari-${kind}`)) parent.insertBefore(create(), before);
  }

  function thumbnailButtons() {
    for (const link of document.querySelectorAll(THUMBNAILS)) {
      const host = link.parentElement;
      const existing = host.querySelector(':scope > .resumari-thumb');
      const videoId = link.querySelector(COLLECTION) ? null : videoIdOf(link.href);
      if (!videoId) {
        existing?.remove();
        continue;
      }
      if (existing) {
        // YouTube ricicla le schede durante lo scorrimento.
        existing.dataset.videoId = videoId;
        continue;
      }
      const button = createButton('thumb', '', 'Trascrivi con Resumari', ({ dataset }) => {
        const card = host.closest('yt-lockup-view-model, ytm-shorts-lockup-view-model, ytd-video-renderer, ytd-playlist-video-renderer, ytd-playlist-panel-video-renderer');
        openVideo(dataset.videoId, card?.querySelector('h3, #video-title')?.textContent.trim());
      });
      // Nel pannello playlist della pagina video le miniature sono piccole:
      // lì il bottone va ridotto, altrimenti copre quasi tutta l'anteprima.
      const compact = Boolean(host.closest('ytd-playlist-panel-video-renderer'));
      const inset = compact ? 4 : 8;
      if (compact) button.classList.add('resumari-thumb-sm');
      button.dataset.videoId = videoId;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      button.style.top = `${link.offsetTop + inset}px`;
      button.style.left = `${link.offsetLeft + inset}px`;
      host.dataset.resumari = '';
      host.append(button);
    }
  }

  const openCurrentVideo = () => openVideo(videoIdOf(location.href));

  function watchButton() {
    const bar = location.pathname === '/watch' ? visible('ytd-watch-metadata #top-level-buttons-computed') : null;
    const like = bar?.querySelector('segmented-like-dislike-button-view-model, ytd-segmented-like-dislike-button-renderer');
    placeSingle('watch', like ? bar : null, like?.nextSibling, () => {
      const button = createButton('watch', 'Trascrivi', 'Trascrivi questo video con Resumari', openCurrentVideo);
      button.style.height = `${like.offsetHeight || 36}px`;
      return button;
    });
  }

  function shortsButton() {
    const bar = location.pathname.startsWith('/shorts/')
      ? [...document.querySelectorAll('reel-action-bar-view-model')].find((el) => {
          const { top, bottom } = el.getBoundingClientRect();
          return el.offsetParent && top < innerHeight / 2 + 200 && bottom > innerHeight / 2;
        })
      : null;
    placeSingle('shorts', bar?.children.length ? bar : null, bar?.firstChild, () =>
      createButton('shorts', 'Trascrivi', 'Trascrivi questo Short con Resumari', openCurrentVideo),
    );
  }

  function channelButton() {
    const actions = CHANNEL_PATH.test(location.pathname) ? visible('yt-flexible-actions-view-model') : null;
    const native = actions?.querySelector('button:not(.resumari-btn)');
    placeSingle('channel', native ? actions : null, null, () => {
      const button = createButton('channel', 'Trascrivi canale', 'Trascrivi gli ultimi 10 video del canale con Resumari', () => {
        const channel = location.origin + location.pathname.match(CHANNEL_PATH)[0];
        window.open(`${SITE}/videos?channel=${encodeURIComponent(channel)}`, '_blank', 'noopener');
      });
      button.style.height = `${native.offsetHeight || 36}px`;
      return button;
    });
  }

  // Il pannello può seguire il tema di YouTube, ma da lì non vede la pagina.
  let youtubeDark;
  function publishTheme() {
    const dark = document.documentElement.hasAttribute('dark');
    if (dark === youtubeDark) return;
    youtubeDark = dark;
    chrome.storage.local.set({ youtubeDark });
  }

  let timer = null;
  function update() {
    timer = null;
    // Contesto revocato (estensione ricaricata): qui subentra una nuova istanza.
    if (!chrome.runtime?.id) return observer.disconnect();
    for (const job of [publishTheme, thumbnailButtons, watchButton, shortsButton, channelButton]) {
      try {
        job();
      } catch (error) {
        console.warn('[Resumari]', job.name, error);
      }
    }
  }
  const schedule = () => {
    timer ??= setTimeout(update, 200);
  };
  const observer = new MutationObserver(schedule);

  // Lettore della pagina, usato dal pannello per i timestamp. Durante uno spot
  // il tempo del player è quello della pubblicità.
  function player() {
    if (document.querySelector('#movie_player.ad-showing')) return null;
    return visible(location.pathname.startsWith('/shorts/') ? '#shorts-player video' : '#movie_player video') || null;
  }
  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    const video = player();
    if (message.type === 'time') reply(video ? video.currentTime : null);
    if (message.type === 'seek') {
      if (video) {
        video.currentTime = message.seconds;
        video.play().catch(() => {});
      }
      reply(Boolean(video));
    }
  });

  document.querySelectorAll('.resumari-btn').forEach((old) => old.remove());
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dark'] });
  window.addEventListener('yt-navigate-finish', schedule);
  update();
})();
