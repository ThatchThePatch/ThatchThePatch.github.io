const THEME_KEY = 'portfolio-theme';

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function getProjectBySlug(slug) {
  const list = window.PORTFOLIO_PROJECTS || [];
  return list.find((p) => p.slug === slug) || null;
}

function setupYear() {
  const el = document.getElementById('year');
  if (el) el.textContent = String(new Date().getFullYear());
}

function setupHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const onScroll = () => {
    if (window.scrollY > 10) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

function setupMobileNav() {
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');
  if (!toggle || !menu) return;

  const closeMenu = () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    menu.classList.remove('is-open'); // ← swap
    document.body.style.overflow = '';
  };

  const openMenu = () => {
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close menu');
    menu.classList.add('is-open'); // ← swap
    document.body.style.overflow = 'hidden';
  };

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    if (expanded) closeMenu();
    else openMenu();
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  window.addEventListener('resize', () => {
    if (window.matchMedia('(min-width: 768px)').matches) closeMenu();
  });
}

function getStoredTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch (e) {
    void e;
  }
  return null;
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (e) {
    void e;
  }
}

function setupThemeToggle() {
  const stored = getStoredTheme();
  const prefersLight =
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: light)').matches;
  if (stored) applyTheme(stored);
  else if (prefersLight) applyTheme('light');

  const btn = document.querySelector('.theme-toggle');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const next =
      document.documentElement.getAttribute('data-theme') === 'light'
        ? 'dark'
        : 'light';
    applyTheme(next);
  });
}

const GALLERY_CSS = `
  #image-modal {
    position: fixed; inset: 0; z-index: 1000;
    width: 100%; height: 100%; margin: 0; padding: 0;
    overflow-y: auto; background: rgba(8, 10, 14, 0.95);
  }
  #image-modal #modal-images {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 16px; box-sizing: border-box;
    width: 100%; max-width: 1100px; margin: 0 auto; padding: 72px 20px 32px;
  }
  #image-modal .gallery-thumb {
    aspect-ratio: 4 / 3; padding: 8px; cursor: zoom-in;
    background: #171a21; border: 1px solid #333945; border-radius: 8px;
  }
  #image-modal .gallery-thumb img {
    display: block; width: 100%; height: 100%;
    max-width: 100%; margin: 0; object-fit: contain;
  }
  #image-modal .gallery-thumb:hover { border-color: #aab3c5; }
  #image-modal #modal-close {
    position: fixed; top: 12px; right: 20px; z-index: 1;
    color: #fff; font-size: 32px; cursor: pointer;
  }
  .lightbox {
    width: 100vw; height: 100vh; height: 100dvh;
    max-width: none; max-height: none; margin: 0; padding: 0;
    border: 0; background: #000; color: #fff;
  }
  .lightbox img {
    width: 100%; height: 100%; object-fit: contain;
  }
  .lightbox button {
    position: absolute; width: 48px; height: 48px;
    font-size: 28px; line-height: 1; cursor: pointer; color: #fff;
    background: rgba(0, 0, 0, 0.6); border: 1px solid #555; border-radius: 50%;
  }
  .lightbox .lb-close { top: 16px; right: 16px; }
  .lightbox .lb-prev { left: 16px; top: calc(50% - 24px); }
  .lightbox .lb-next { right: 16px; top: calc(50% - 24px); }
  .lightbox .lb-count {
    position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%);
    padding: 4px 12px; background: rgba(0, 0, 0, 0.6); border-radius: 12px;
  }
`;

function createImageGallery(project) {
  const modal = document.getElementById('image-modal');
  const grid = document.getElementById('modal-images');
  const closeBtn = document.getElementById('modal-close');
  if (!modal || !grid || !closeBtn) return null;

  const style = document.createElement('style');
  style.textContent = GALLERY_CSS;
  document.head.appendChild(style);

  const images = [].concat(project.image); // accepts one path or an array
  const label = project.imageAlt || project.title;

  // Full-screen viewer (a <dialog> sits above everything else on the page)
  const lightbox = document.createElement('dialog');
  lightbox.className = 'lightbox';
  lightbox.setAttribute('aria-label', 'Image viewer');
  lightbox.innerHTML = `
    <img alt="">
    <button type="button" class="lb-close" aria-label="Close full screen">×</button>
    <button type="button" class="lb-prev" aria-label="Previous image">‹</button>
    <button type="button" class="lb-next" aria-label="Next image">›</button>
    <span class="lb-count"></span>
  `;
  document.body.appendChild(lightbox);

  const full = lightbox.querySelector('img');
  const prev = lightbox.querySelector('.lb-prev');
  const next = lightbox.querySelector('.lb-next');
  const count = lightbox.querySelector('.lb-count');
  let current = 0;

  const show = (index) => {
    current = (index + images.length) % images.length;
    full.src = images[current];
    full.alt = `${label}, image ${current + 1}`;
    count.textContent = `${current + 1} / ${images.length}`;
  };

  if (images.length < 2) prev.hidden = next.hidden = count.hidden = true;

  prev.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  lightbox
    .querySelector('.lb-close')
    .addEventListener('click', () => lightbox.close());

  lightbox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  // Swipe between images on phones
  let startX = 0;
  lightbox.addEventListener(
    'touchstart',
    (e) => {
      startX = e.touches[0].clientX;
    },
    { passive: true },
  );
  lightbox.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
  });

  // Thumbnail grid
  grid.innerHTML = '';
  images.forEach((src, i) => {
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'gallery-thumb';

    const img = document.createElement('img');
    img.src = src;
    img.alt = `${label}, image ${i + 1}`;
    img.loading = 'lazy';
    thumb.appendChild(img);

    thumb.addEventListener('click', () => {
      view(i);
    });
    grid.appendChild(thumb);
  });

  const close = () => {
    modal.style.display = 'none';
    document.body.style.overflow = '';
  };

  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target === grid) close();
  });
  document.addEventListener('keydown', (e) => {
    // Escape closes the full-screen view first, then the gallery
    if (e.key === 'Escape' && !lightbox.open) close();
  });

  // Full-screen view starting at any image
  const view = (index) => {
    show(index);
    lightbox.showModal();
    document.body.style.overflow = 'hidden';
  };
  // Keep the page locked only if the grid is still open underneath
  lightbox.addEventListener('close', () => {
    document.body.style.overflow =
      modal.style.display === 'block' ? 'hidden' : '';
  });

  // What the View Image(s) button does
  const open = () => {
    if (images.length === 1) {
      view(0); // one image: skip the grid
      return;
    }
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
  };

  return { open, view };
}

// Side arrows that flip through images directly on the page
function setupHeroArrows(img, images) {
  if (images.length < 2) return;

  const wrap = document.createElement('div');
  wrap.style.position = 'relative';
  img.before(wrap);
  wrap.appendChild(img);

  let current = 0;
  const addArrow = (symbol, side, step, label) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = symbol;
    btn.setAttribute('aria-label', label);
    btn.style.cssText = `position:absolute; top:50%; ${side}:12px; transform:translateY(-50%);
      width:44px; height:44px; border-radius:50%; border:1px solid #555; cursor:pointer;
      background:rgba(0,0,0,0.6); color:#fff; font-size:28px; line-height:1;`;
    btn.addEventListener('click', () => {
      current = (current + step + images.length) % images.length;
      img.src = images[current];
    });
    wrap.appendChild(btn);
  };

  addArrow('‹', 'left', -1, 'Previous image');
  addArrow('›', 'right', 1, 'Next image');
}

const PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/';

// Turns every PDF in the list into one image per page; other paths pass through
async function expandPdfs(paths) {
  const pages = [];
  for (const path of paths) {
    if (!/\.pdf($|[?#])/i.test(path)) {
      pages.push(path);
      continue;
    }
    try {
      const pdfjs = await import(`${PDFJS_URL}pdf.min.mjs`);
      pdfjs.GlobalWorkerOptions.workerSrc = `${PDFJS_URL}pdf.worker.min.mjs`;
      const pdf = await pdfjs.getDocument(path).promise;
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 1600 / base.width });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport })
          .promise;
        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, 'image/png'),
        );
        pages.push(URL.createObjectURL(blob));
      }
    } catch (e) {
      console.error(`Could not load PDF: ${path}`, e);
    }
  }
  return pages;
}

function renderProjectDetail() {
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('id');
  const notFound = document.getElementById('detail-not-found');
  const article = document.getElementById('detail-article');

  if (!slug || !notFound || !article) return;

  const project = getProjectBySlug(slug);
  if (!project) {
    notFound.hidden = false;
    article.hidden = true;
    document.title = 'Project not found | Thatcher Pacholl';
    return;
  }

  notFound.hidden = true;
  article.hidden = false;

  document.title = `${project.title} | Thatcher Pacholl`;

  const titleEl = document.getElementById('detail-title');
  if (titleEl) titleEl.textContent = project.title;

  const tagsEl = document.getElementById('detail-tags');
  if (tagsEl) {
    tagsEl.textContent = project.tags.join(', ');
  }

  const img = document.getElementById('detail-hero-img');
  if (img) {
    img.alt = project.imageAlt || project.title;
  }

  const overviewEl = document.getElementById('detail-overview');
  if (overviewEl && project.overviewParagraphs) {
    overviewEl.innerHTML = project.overviewParagraphs
      .map((html) => `<p class="detail-overview-p">${html}</p>`)
      .join('');
  }

  const highlightsEl = document.getElementById('detail-highlights');
  if (highlightsEl && project.highlights) {
    highlightsEl.innerHTML = project.highlights
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');
  }

  const techEl = document.getElementById('detail-tech');
  if (techEl && project.technologies) {
    techEl.innerHTML = project.technologies
      .map((t) => `<li>${escapeHtml(t)}</li>`)
      .join('');
  }

  const yearEl = document.getElementById('detail-year');
  if (yearEl) yearEl.textContent = project.year || '';

  const gh = document.getElementById('detail-github');
  const showsImages = (project.githubUrl || '').trim().toLowerCase() === 'none';
  let gallery = null;

  if (gh && showsImages) {
    gh.innerText = 'Loading…';
    gh.addEventListener('click', (e) => {
      e.preventDefault(); // stop link navigation
      if (gallery) gallery.open();
    });
  } else if (gh) {
    gh.innerText = 'View Source Code';
    gh.href = project.githubUrl;
  }

  // PDFs take a moment to render, so set up the pictures once they're ready
  expandPdfs([].concat(project.image)).then((images) => {
    if (gh && showsImages) {
      gh.innerText = images.length === 1 ? 'View Image' : 'View Images';
    }
    if (!images.length) return;
    if (img) {
      img.src = images[0];
      setupHeroArrows(img, images);
    }
    gallery = createImageGallery({ ...project, image: images });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  setupYear();
  setupHeaderScroll();
  setupMobileNav();
  setupThemeToggle();
  renderProjectDetail();
});