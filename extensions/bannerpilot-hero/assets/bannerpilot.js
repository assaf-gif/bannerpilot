(() => {
  const parseManifest = (root) => {
    const el = root.querySelector('[data-bannerpilot-manifest]');
    if (!el) return { version: 0, campaigns: [] };
    try { return JSON.parse(el.textContent || '{}'); } catch { return { version: 0, campaigns: [] }; }
  };

  const activeCampaign = (manifest) => {
    const now = Date.now();
    return (manifest.campaigns || []).find((campaign) => {
      const start = Date.parse(campaign.startAt);
      const end = Date.parse(campaign.endAt);
      return Number.isFinite(start) && Number.isFinite(end) && now >= start && now <= end;
    });
  };

  const captureEvergreen = (root) => {
    const source = root.querySelector('[data-bannerpilot-mobile]');
    const image = root.querySelector('[data-bannerpilot-desktop]');
    const headline = root.querySelector('[data-bannerpilot-headline]');
    const subheadline = root.querySelector('[data-bannerpilot-subheadline]');
    const cta = root.querySelector('[data-bannerpilot-cta]');
    const alignment = ['right','center','left'].find((value) => root.classList.contains(`bannerpilot-align-${value}`)) || 'right';
    return {
      mobileImage: source?.getAttribute('srcset') || '',
      desktopImage: image?.getAttribute('src') || '',
      desktopSrcset: image?.getAttribute('srcset') || '',
      alignment,
      headline: headline?.textContent || '',
      subheadline: subheadline?.textContent || '',
      ctaLabel: cta?.textContent || '',
      ctaUrl: cta?.getAttribute('href') || '',
      textColor: getComputedStyle(root).getPropertyValue('--bp-text').trim(),
      overlay: getComputedStyle(root).getPropertyValue('--bp-overlay').trim(),
    };
  };

  const setContent = (root, data, isEvergreen = false) => {
    const source = root.querySelector('[data-bannerpilot-mobile]');
    const image = root.querySelector('[data-bannerpilot-desktop]');
    const headline = root.querySelector('[data-bannerpilot-headline]');
    const subheadline = root.querySelector('[data-bannerpilot-subheadline]');
    const cta = root.querySelector('[data-bannerpilot-cta]');
    const placeholder = root.querySelector('[data-bannerpilot-placeholder]');

    if (source) source.srcset = data.mobileImage || '';
    if (image) {
      if (data.desktopImage) {
        image.src = data.desktopImage;
        image.hidden = false;
        if (isEvergreen && data.desktopSrcset) image.srcset = data.desktopSrcset;
        else image.removeAttribute('srcset');
        if (placeholder) placeholder.hidden = true;
      } else {
        image.removeAttribute('src');
        image.removeAttribute('srcset');
        image.hidden = true;
        if (placeholder) placeholder.hidden = false;
      }
    }
    if (headline) headline.textContent = data.headline || '';
    if (subheadline) subheadline.textContent = data.subheadline || '';
    if (cta) {
      cta.textContent = data.ctaLabel || '';
      if (data.ctaUrl) cta.href = data.ctaUrl;
      cta.hidden = !data.ctaLabel;
    }
    if (data.textColor) root.style.setProperty('--bp-text', data.textColor);
    if (data.overlay !== undefined && data.overlay !== '') root.style.setProperty('--bp-overlay', data.overlay);
    if (data.alignment) {
      root.classList.remove('bannerpilot-align-right', 'bannerpilot-align-center', 'bannerpilot-align-left');
      root.classList.add(`bannerpilot-align-${data.alignment}`);
    }
  };

  const initRoot = (root) => {
    const evergreen = captureEvergreen(root);
    let manifest = parseManifest(root);
    let appliedId = 'evergreen';

    const render = () => {
      const campaign = activeCampaign(manifest);
      const nextId = campaign?.id || 'evergreen';
      if (nextId === appliedId) return;

      if (campaign) {
        setContent(root, campaign, false);
        root.dataset.bannerpilotCampaign = campaign.id;
      } else {
        setContent(root, evergreen, true);
        root.dataset.bannerpilotCampaign = 'evergreen';
      }
      appliedId = nextId;
    };

    // Force first evaluation in case a scheduled campaign is already active.
    appliedId = '';
    render();
    setInterval(render, 30000);

    const proxy = root.dataset.bannerpilotProxy;
    if (proxy) {
      const refresh = async () => {
        try {
          const response = await fetch(proxy, { cache: 'no-store', credentials: 'same-origin' });
          if (!response.ok) return;
          const next = await response.json();
          if ((next.version || 0) !== (manifest.version || 0)) {
            manifest = next;
            appliedId = '';
            render();
          }
        } catch (_) {}
      };
      setTimeout(refresh, 5000);
      setInterval(refresh, 300000);
    }
  };

  const boot = () => document.querySelectorAll('[data-bannerpilot-root]').forEach(initRoot);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
