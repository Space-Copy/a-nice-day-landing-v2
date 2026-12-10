const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const gallery = document.querySelector('.gallery-track');
const galleryViewport = document.querySelector('.gallery-viewport');
const previous = document.querySelector('.gallery-prev');
const next = document.querySelector('.gallery-next');
const slides = [...gallery.children];
const galleryLinks = slides.map(slide => slide.querySelector('a'));
let galleryPosition = .5;

function positionGallery(direction = 0) {
  const width = galleryViewport.clientWidth;
  const stride = slides[1].offsetLeft - slides[0].offsetLeft;
  const limit = Math.max(0, gallery.offsetWidth - width);
  const offset = Math.min(limit, Math.max(0, (galleryPosition + direction) * stride));

  galleryPosition = offset / stride;
  gallery.classList.toggle('is-sliding', direction !== 0);
  gallery.style.setProperty('--gallery-shift', `${-offset}px`);
  previous.disabled = offset <= 1;
  next.disabled = offset >= limit - 1;
  for (const [index, slide] of slides.entries()) {
    const start = slide.offsetLeft - offset;
    const visible = Math.min(width, start + slide.offsetWidth) - Math.max(0, start);
    galleryLinks[index].tabIndex = visible >= slide.offsetWidth / 2 ? 0 : -1;
  }
}

previous.addEventListener('click', () => positionGallery(-1));
next.addEventListener('click', () => positionGallery(1));
window.addEventListener('resize', () => positionGallery());
document.querySelector('.gallery-controls').hidden = false;
positionGallery();

const viewer = document.querySelector('.media-dialog');
const viewerTitle = document.querySelector('#media-title');
const viewerBody = document.querySelector('.media-dialog-body');
let openedCard;

gallery.addEventListener('click', event => {
  const card = event.target.closest('a[data-photo]');
  if (!card || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;

  event.preventDefault();
  openedCard = card;
  viewerTitle.textContent = card.dataset.photo;

  const photo = document.createElement('img');
  photo.src = card.href;
  photo.alt = card.querySelector('img').alt;
  viewerBody.replaceChildren(photo);
  viewer.showModal();
});

viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const bounds = viewer.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
    viewer.close();
  }
});

viewer.addEventListener('close', () => {
  viewerBody.replaceChildren();
  openedCard?.focus();
});

const numbers = document.querySelector('.numbers-grid');
const counters = [...numbers.querySelectorAll('[data-count]')].map(element => ({
  element,
  start: Number(element.dataset.start ?? 0),
  end: Number(element.dataset.count)
}));

function animateNumbers() {
  if (reducedMotion.matches) return;
  numbers.classList.add('is-counting');
  const started = performance.now();

  function draw(now) {
    const progress = Math.min(1, (now - started) / 1080);
    const eased = 1 - (1 - progress) ** 3;
    for (const { element, start, end } of counters) {
      element.textContent = Math.round(start + (end - start) * eased);
    }

    if (progress < 1) {
      requestAnimationFrame(draw);
    } else {
      numbers.classList.remove('is-counting');
    }
  }

  requestAnimationFrame(draw);
}

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      revealObserver.unobserve(entry.target);
      if (entry.target === numbers) {
        animateNumbers();
      } else {
        entry.target.classList.add('is-revealed');
      }
    }
  }, { threshold: .22 });

  revealObserver.observe(numbers);
  document.querySelectorAll('.benefit').forEach(card => revealObserver.observe(card));
}
