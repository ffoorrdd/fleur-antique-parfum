// 1. Плавное появление элементов и фотографий при прокрутке
const revealTargets = [...document.querySelectorAll('.anim-up, .reveal-box')];

function revealVisible() {
  const limit = window.innerHeight * 0.96;
  for (const el of revealTargets) {
    if (el.getAttribute('data-visible') === 'true') continue;
    const rect = el.getBoundingClientRect();
    if (rect.top < limit && rect.bottom > 0) {
      el.setAttribute('data-visible', 'true');
    }
  }
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-visible', 'true');
        obs.unobserve(entry.target);
      }
    },
    { threshold: 0.08 }
  );
  for (const el of revealTargets) observer.observe(el);
  requestAnimationFrame(revealVisible);
  window.addEventListener('scroll', revealVisible, { passive: true });
} else {
  for (const el of revealTargets) el.setAttribute('data-visible', 'true');
}

// 2. Мягкий параллакс арочной витрины первого экрана
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const parallaxNodes = [...document.querySelectorAll('[data-mouse-parallax]')];

if (canHover && !reducedMotion && parallaxNodes.length > 0) {
  let nx = 0;
  let ny = 0;
  let rafId = null;

  const tick = () => {
    for (const el of parallaxNodes) {
      const k = Number(el.getAttribute('data-mouse-parallax')) || 10;
      el.style.transform = `translate3d(${(nx * k).toFixed(2)}px, ${(ny * k).toFixed(2)}px, 0)`;
    }
    rafId = null;
  };

  window.addEventListener(
    'mousemove',
    (e) => {
      nx = (e.clientX / window.innerWidth - 0.5) * 2;
      ny = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!rafId) rafId = requestAnimationFrame(tick);
    },
    { passive: true }
  );
}

// 3. Тост-уведомление
const toastRegion = document.querySelector('.toast-region');
let toastTimer = null;

function showToast(text) {
  if (!toastRegion) return;
  toastRegion.replaceChildren();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = text;
  toastRegion.appendChild(toast);

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.setAttribute('data-closing', 'true');
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
  }, 2400);
}

// 4. Помощник: подставить товар в форму и прокрутить к ней
const orderSection = document.getElementById('order');
const itemInput = document.getElementById('client-item');
const noteInput = document.getElementById('client-note');

function goToOrder(itemText, noteText = '') {
  if (itemInput) itemInput.value = itemText;
  if (noteInput && noteText) noteInput.value = noteText;
  if (orderSection) orderSection.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  showToast(`Выбрано: ${itemText}`);
}

// 5. Выбор объёма разлива в карточках и кнопка «Заказать»
for (const card of document.querySelectorAll('.perfume-card')) {
  const priceEl = card.querySelector('.perfume-price');
  const volButtons = [...card.querySelectorAll('.vol-btn')];
  const orderBtn = card.querySelector('.js-order-btn');

  for (const btn of volButtons) {
    btn.addEventListener('click', () => {
      for (const other of volButtons) other.classList.remove('is-active');
      btn.classList.add('is-active');
      if (priceEl) priceEl.textContent = btn.getAttribute('data-price') || '';
    });
  }

  if (orderBtn) {
    orderBtn.addEventListener('click', () => {
      const name = card.getAttribute('data-product') || 'Аромат';
      const activeVol = card.querySelector('.vol-btn.is-active');
      const vol = activeVol ? activeVol.getAttribute('data-vol') : '10 мл (разлив)';
      const price = activeVol ? activeVol.getAttribute('data-price') : '';
      goToOrder(`${name} — ${vol} (${price})`);
    });
  }
}

// 6. Конструктор собственного аромата
const formulaState = {
  top: 'Сицилийский бергамот',
  heart: 'Дамасская роза',
  base: 'Бурбонская ваниль и амбра',
  vessel: 'Хрустальный флакон · 30 мл',
};

const summaryEls = {
  top: document.getElementById('summary-top'),
  heart: document.getElementById('summary-heart'),
  base: document.getElementById('summary-base'),
  vessel: document.getElementById('summary-vessel'),
};

for (const row of document.querySelectorAll('.chip-row')) {
  const slot = row.getAttribute('data-slot');
  const chips = [...row.querySelectorAll('.chip')];

  for (const chip of chips) {
    chip.addEventListener('click', () => {
      for (const other of chips) other.classList.remove('is-active');
      chip.classList.add('is-active');
      const val = chip.getAttribute('data-value');
      if (slot && val) {
        formulaState[slot] = val;
        if (summaryEls[slot]) summaryEls[slot].textContent = val;
      }
    });
  }
}

const orderCustomBtn = document.getElementById('order-custom-btn');
if (orderCustomBtn) {
  orderCustomBtn.addEventListener('click', () => {
    const formulaText = `Верх: ${formulaState.top}; Сердце: ${formulaState.heart}; Шлейф: ${formulaState.base}.`;
    goToOrder(`Индивидуальный аромат (${formulaState.vessel})`, formulaText);
  });
}

// 7. Кнопка заказа тестового набора с пробниками
const orderSampleBtn = document.getElementById('order-sample-btn');
if (orderSampleBtn) {
  orderSampleBtn.addEventListener('click', () => {
    goToOrder('Тестовый набор с пробниками (5 × 2 мл, 2 900 ₽)');
  });
}

// 8. Отправка формы обратной связи (демо без перезагрузки)
const form = document.getElementById('boutique-form');
const feedback = document.getElementById('form-feedback');

if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('client-name')?.value.trim() || 'Гостья';
    const item = itemInput?.value.trim() || 'Заказ аромата';
    if (feedback) {
      feedback.textContent = `Благодарим, ${name}! Заявка на «${item}» принята. Парфюмер свяжется с вами в ближайшее время.`;
    }
    showToast('Заявка отправлена в бутик');
    form.reset();
    if (itemInput) itemInput.value = item;
  });
}
