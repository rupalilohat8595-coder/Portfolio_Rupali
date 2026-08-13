/* =====================================================
   Rupali Lohat — Portfolio Script
   ===================================================== */

// Year
document.getElementById('yr').textContent = new Date().getFullYear();

// Nav scroll
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 30);
});

// Burger
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');
burger.addEventListener('click', () => {
  burger.classList.toggle('open');
  navLinks.classList.toggle('open');
});
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  burger.classList.remove('open');
  navLinks.classList.remove('open');
}));

// Active nav link on scroll
const sections = ['home', 'about', 'projects', 'skills', 'contact'];
const navLinkEls = [...navLinks.querySelectorAll('.nav__link')];
const spy = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      const id = e.target.id;
      navLinkEls.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + id));
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach(id => { const el = document.getElementById(id); if (el) spy.observe(el); });

// Theme toggle
const themeToggle = document.getElementById('themeToggle');
const themeIcon = themeToggle.querySelector('i');
function setTheme(dark) {
  document.body.classList.toggle('dark', dark);
  themeIcon.className = dark ? 'bi bi-sun' : 'bi bi-moon-stars';
}
themeToggle.addEventListener('click', () => {
  setTheme(!document.body.classList.contains('dark'));
});

// Reveal on scroll — with subtle stagger inside each grid
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.cat, .about__grid, .skill-pill, .contact-card, .vcard, .card').forEach(el => {
  el.classList.add('reveal');
  io.observe(el);
});
// stagger cards within a grid
document.querySelectorAll('.cat__grid').forEach(grid => {
  [...grid.children].forEach((child, i) => {
    child.style.setProperty('--rev-delay', (i % 4) * 0.08 + 's');
  });
});

/* =====================================================
   REAL THUMBNAILS
   PDFs → render first page via PDF.js
   Live sites → use a screenshot preview service
   ===================================================== */
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
}

function attachThumb(thumbEl, src) {
  const img = document.createElement('img');
  img.className = 'card__thumb-img';
  img.alt = '';
  img.loading = 'lazy';
  img.src = src;
  img.onload = () => {
    thumbEl.classList.remove('loading');
    thumbEl.classList.add('has-img');
  };
  img.onerror = () => { thumbEl.classList.remove('loading'); img.remove(); };
  thumbEl.appendChild(img);
}

async function renderPdfThumb(thumbEl, pdfPath) {
  if (!window.pdfjsLib) return;
  thumbEl.classList.add('loading');
  try {
    const pdf = await pdfjsLib.getDocument(encodeURI(pdfPath)).promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 1 });
    const scale = 640 / viewport.width;           // render crisp width
    const scaled = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = scaled.width;
    canvas.height = scaled.height;
    await page.render({ canvasContext: ctx, viewport: scaled }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    attachThumb(thumbEl, dataUrl);
  } catch (err) {
    thumbEl.classList.remove('loading');
    // leaves the icon fallback in place
  }
}

// Lazily build thumbnails when cards scroll near view.
// Priority: 1) manual image (data-thumb-img)  2) PDF first page  3) live-site screenshot  4) icon fallback
const thumbObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      const el = e.target;
      const manual = el.dataset.thumbImg;   // e.g. assets/thumbs/bever.jpg
      const pdf = el.dataset.thumbPdf;
      const site = el.dataset.thumbSite;
      if (manual) {
        attachThumb(el, manual);
      } else if (pdf) {
        renderPdfThumb(el, pdf);
      } else if (site) {
        // free screenshot preview of a live URL (works on http/https, not file://)
        const shot = 'https://s.wordpress.com/mshots/v1/' + encodeURIComponent(site) + '?w=640';
        attachThumb(el, shot);
      }
      thumbObserver.unobserve(el);
    }
  });
}, { rootMargin: '200px' });
document.querySelectorAll('[data-thumb-img], [data-thumb-pdf], [data-thumb-site]').forEach(el => thumbObserver.observe(el));

/* =====================================================
   MODAL
   ===================================================== */
const modal     = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');
const modalTitle= document.getElementById('modalTitle');

function openModal(title, html) {
  modalTitle.textContent = title || '';
  modalBody.innerHTML = html;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  modalBody.innerHTML = '';
  document.body.style.overflow = '';
}
modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

/* Helpers to build modal contents */
function pdfHTML(src, title) {
  return `<iframe src="${encodeURI(src)}#view=FitH" title="${title}"></iframe>`;
}
function imageHTML(src, title) {
  return `<img src="${encodeURI(src)}" alt="${title}" />`;
}
function siteHTML(url, title) {
  return `<iframe src="${url}" title="${title}" allow="fullscreen"></iframe>`;
}
function fileFallbackHTML(item, url) {
  return `
    <div class="modal-file">
      <i class="bi ${item.icon}"></i>
      <p>This file format can't be previewed in the browser.</p>
      <a href="${url}" download class="btn btn--primary" style="display:inline-flex;">
        <i class="bi bi-download"></i> Download ${item.file}
      </a>
    </div>`;
}

/* PDF cards */
document.querySelectorAll('.card[data-type="pdf"]').forEach(card => {
  card.addEventListener('click', () => {
    openModal(card.dataset.title, pdfHTML(card.dataset.src, card.dataset.title));
  });
});

/* Website cards → open live site in popup iframe */
document.querySelectorAll('.card[data-type="website"]').forEach(card => {
  card.addEventListener('click', () => {
    const url = card.dataset.url;
    const title = card.dataset.title;
    openModal(title, `
      <div style="display:flex;justify-content:flex-end;padding:10px 16px;border-bottom:1px solid var(--line);">
        <a href="${url}" target="_blank" rel="noopener" class="btn btn--ghost" style="padding:8px 16px;font-size:13px;">
          Open in new tab <i class="bi bi-box-arrow-up-right"></i>
        </a>
      </div>
      ${siteHTML(url, title)}
    `);
  });
});

/* UI/UX feature card (Too Good To Go) → choice: prototype or case study */
document.querySelectorAll('.card[data-type="uiux"]').forEach(card => {
  card.addEventListener('click', () => {
    const proto = card.dataset.proto;
    const pdf = card.dataset.pdf;
    const title = card.dataset.title;
    openModal(title, `
      <div class="modal-choice">
        <div class="modal-choice__card" data-choice="proto">
          <i class="bi bi-phone"></i>
          <h5>Live Prototype</h5>
          <p>Open the interactive redesigned app prototype.</p>
        </div>
        <div class="modal-choice__card" data-choice="pdf">
          <i class="bi bi-file-earmark-pdf"></i>
          <h5>Case Study</h5>
          <p>Read the full UI/UX case study (PDF).</p>
        </div>
      </div>
    `);
    modalBody.querySelector('[data-choice="proto"]').addEventListener('click', () => {
      openModal(title + ' · Prototype', `
        <div style="display:flex;justify-content:flex-end;padding:10px 16px;border-bottom:1px solid var(--line);">
          <a href="${proto}" target="_blank" rel="noopener" class="btn btn--ghost" style="padding:8px 16px;font-size:13px;">
            Open in new tab <i class="bi bi-box-arrow-up-right"></i>
          </a>
        </div>
        ${siteHTML(proto, title)}
      `);
    });
    modalBody.querySelector('[data-choice="pdf"]').addEventListener('click', () => {
      openModal(title + ' · Case Study', pdfHTML(pdf, title));
    });
  });
});

/* Placeholder cards */
document.querySelectorAll('.card[data-type="placeholder"]').forEach(card => {
  card.addEventListener('click', () => {
    openModal(card.dataset.title, `
      <div class="modal-file">
        <i class="bi bi-hourglass-split"></i>
        <p>This section is coming soon. I'll add real work here shortly.</p>
      </div>
    `);
  });
});

/* Resume links (hero, about, contact) → open PDF in popup */
document.querySelectorAll('[data-resume]').forEach(el => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    openModal('Resume · Rupali Lohat', pdfHTML('assets/resume.pdf', 'Resume'));
  });
});

/* Video cards — embed YouTube in popup */
document.querySelectorAll('.vcard[data-type="video"]').forEach(card => {
  card.addEventListener('click', () => {
    const id = card.dataset.id;
    const title = card.querySelector('h4')?.textContent || 'Video';
    openModal(title, `
      <div style="position:relative;padding-top:56.25%;background:#000;">
        <iframe
          src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0"
          title="${title}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          style="position:absolute;inset:0;width:100%;height:100%;border:0;"></iframe>
      </div>
    `);
  });
});

/* =====================================================
   COLLAGE (Music covers) → gallery in modal
   PSA & Ad Collection removed per request
   ===================================================== */
const COLLAGES = {
  music: {
    title: 'Music Cover Series',
    base: 'assets/',
    items: [
      { name: 'Lyrics Poster',  file: 'LYRICS poster-1.pdf',    type: 'pdf',   icon: 'bi-file-earmark-pdf' },
      { name: 'Music Poster',   file: 'music poster final .pdf', type: 'pdf',   icon: 'bi-file-earmark-pdf' },
      { name: 'Spotify Cover',  file: 'spotify cover-1.pdf',     type: 'pdf',   icon: 'bi-spotify' },
    ],
  },
};

document.querySelectorAll('.collage').forEach(c => {
  c.addEventListener('click', () => {
    const key = c.dataset.collage;
    const data = COLLAGES[key];
    if (!data) return;

    const grid = data.items.map((item, i) => `
      <div class="gallery__item" data-i="${i}" data-key="${key}">
        <div class="gallery__item-thumb" data-gthumb="${key}-${i}"><i class="bi ${item.icon}"></i></div>
        <div class="gallery__item-name">${item.name}</div>
      </div>
    `).join('');

    openModal(data.title, `<div class="gallery">${grid}</div>`);

    // generate real PDF thumbnails inside the gallery too
    data.items.forEach((item, i) => {
      if (item.type === 'pdf') {
        const el = modalBody.querySelector(`[data-gthumb="${key}-${i}"]`);
        if (el) renderPdfThumb(el, data.base + item.file);
      }
    });

    modalBody.querySelectorAll('.gallery__item').forEach(el => {
      el.addEventListener('click', () => {
        const i = +el.dataset.i;
        const k = el.dataset.key;
        const item = COLLAGES[k].items[i];
        const src  = COLLAGES[k].base + item.file;
        openSubFile(item, src);
      });
    });
  });
});

function openSubFile(item, src) {
  const url = encodeURI(src);
  if (item.type === 'pdf') {
    openModal(item.name, pdfHTML(src, item.name));
  } else if (item.type === 'image') {
    openModal(item.name, imageHTML(src, item.name));
  } else {
    openModal(item.name, fileFallbackHTML(item, url));
  }
}
