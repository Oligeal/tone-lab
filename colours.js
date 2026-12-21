(() => {
  // Reference swatches. Give smaller type a separate ink where the display
  // pairing is better suited to large letters and graphic accents.
  const studies = [
    // 1970s / Record Player has a fixed Cream & oxblood palette and Stipple grain animated background.
    [['Cream & oxblood', '#e5dfd1', '#4a272d']],
    // 1980s / Walkman has a fixed Pool blue & hot magenta palette and Grooves background.
    [['Pool blue & hot magenta', '#15c3ff', '#ea3d85']],
    // 1990s / CD Player has a fixed Urban Hymns palette and Dither background.
    [['Urban Hymns', '#183852', '#ff7b24']],
    // 2000s / iPod has a fixed Navy & hot pink palette and Grooves background.
    [['Navy & hot pink', '#01065a', '#ff58ad']],
    // Today / Spotify has a fixed Obsidian & paper palette and Soft light background.
    [['Obsidian & paper', '#0d0d0d', '#f4f4f4']]
  ];

  const storageKey = i => ['sound-studies:colours:vinyl-70s-locked', 'sound-studies:colours:walkman-memphis-pop', 'sound-studies:colours:cd-urban-hymns', 'sound-studies:colours:ipod-rpa', 'sound-studies:colours:spotify-mono-pantone'][i] || `sound-studies:colours:${i}`;
  const picked = studies.map((options, i) => {
    try {
      const saved = Number(localStorage.getItem(storageKey(i)));
      if (options[saved]) return saved;
    } catch { /* Storage is optional. */ }
    return 0;
  });
  const pairs = document.getElementById('pairs');
  const pairing = document.getElementById('pairing');
  const palette = document.getElementById('palette');
  const paletteTitle = palette.querySelector('strong');
  const pairingLabel = pairing.querySelector('span + span');
  const hasFilters = () => false;
  let renderedPlayer;

  function themeFor(i) {
    const [, bg, display, ink = display] = studies[i][picked[i]];
    return { bg, ink, display, accent: display };
  }

  function renderOptions(i) {
    if (renderedPlayer !== undefined) palette.hidePopover?.();
    renderedPlayer = i;
    const hasPairs = studies[i].length > 1;
    const filters = hasFilters(i);
    const effects = document.getElementById('effects');
    if (effects) effects.hidden = !filters;
    pairing.hidden = !hasPairs && !filters;
    if (pairingLabel) pairingLabel.textContent = hasPairs ? 'Colours' : 'Filters';
    pairing.setAttribute('aria-label', hasPairs ? 'Explore player colours' : 'Choose background filter');
    if (paletteTitle) paletteTitle.textContent = hasPairs ? 'Player colours' : 'Background filters';
    if (!hasPairs) { pairs.replaceChildren(); return; }
    pairs.replaceChildren(...studies[i].map(([name, bg, display, ink = display], n) => {
      const button = document.createElement('button');
      const chip = document.createElement('span');
      chip.className = 'duo';
      chip.style.setProperty('--bg', bg);
      chip.style.setProperty('--display', display);
      chip.style.setProperty('--ink', ink);
      button.append(chip, name);
      button.onclick = () => {
        picked[i] = n;
        applyTheme(i);
        try { localStorage.setItem(storageKey(i), n); } catch { /* Keep the in-memory choice. */ }
      };
      return button;
    }));
  }

  function applyTheme(i) {
    if (renderedPlayer !== i) renderOptions(i);
    const theme = themeFor(i);
    for (const [key, value] of Object.entries(theme)) {
      document.body.style.setProperty(`--${key}`, value);
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme.bg);
    window.dispatchEvent(new CustomEvent('player-colour',{detail:i}));
    pairing.title = studies[i].length > 1 ? 'Colours: ' + studies[i][picked[i]][0] : 'Background filters';
    [...pairs.children].forEach((button, n) => {
      button.setAttribute('aria-pressed', String(n === picked[i]));
    });
  }

  window.themeFor = themeFor;
  window.applyTheme = applyTheme;
})();
