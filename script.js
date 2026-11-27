'use strict';

const MENUS = {
  hot: {
    title: 'بار گرم', english: 'HOT DRINKS', items: [
      'قهوه اسپرسو', 'قهوه ترک','قهوه آمریکانو', 'قهوه فرانسه', 'قهوه یونانی', 'قهوه کورتادو', 'قهوه یزدی','لاته (تک + دبل)', 'لاته طعم‌دار', 'کاپوچینو', 'هات چاکلت', 'شیر کاکائو', 'شیر بادام', 'شیر قهوه', 'شیر نارگیل','شیر پسته', 'شیر عسل', 'موکا عسلی', 'موکا', 'ماکیاتو', 'کارامل ماکیاتو', 'موکا شکلات عسلی', 'چایی ماسالا', 'چایی کرک', 'پینک چاکلت', 'کوکو پینک', 'کافی', 'چایی زعفرانی', 'چایی'
    ]
  },
  cold: {
    title: 'بار سرد', english: 'COLD DRINKS', items: [
      'شیر موز', 'شیر موز بستنی', 'آب هویج', 'آب هویج بستنی', 'موهیتو (رد موهیتو + بلو موهیتو)', 'لیموناد', 'شیک توت فرنگی', 'شیک شکلات', 'شیک وانیل', 'شیک وانیل فندقی', 'شیک انبه', 'شیک بادام زمینی', 'وایت چاکلت', 'لته وانیلی', 'معجون', 'بستنی' , 'آفوگاتو'
    ]
  },
  herbal: {
    title: 'دمنوش', english: 'HERBAL TEA', items: [
      'بابونه', 'آویشن', 'گل ختمی', 'گل گاوزبان', 'پونه کوهی', 'چایی کوهی', 'چایی سبز', 'چایی ترش', 'نعنا فلفلی', 'به لیمو', 'اسطوخودوس', 'سنبل الطیب', 'سرما خوردگی', 'هفت گیاه', 'بهارنارنج', 'آرامش', 'مرهم سینه' , 
    ]
  }
};

const cards = Array.from(document.querySelectorAll('[data-menu]'));
const panel = document.getElementById('menuPanel');
const menuList = document.getElementById('menuList');
const menuTitle = document.getElementById('menuTitle');
const menuEnglish = document.getElementById('menuEnglish');
const closeMenu = document.getElementById('closeMenu');
const searchForm = document.getElementById('siteSearch');
const searchInput = document.getElementById('searchInput');
const suggestions = document.getElementById('searchSuggestions');
const searchStatus = document.getElementById('searchStatus');
const nav = document.getElementById('mainNav');
const navToggle = document.getElementById('navToggle');
const beanLayer = document.getElementById('beanLayer');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeMenu = null;
let beanTimer = null;

function normalizeText(value) {
  return String(value).toLocaleLowerCase('fa-IR')
    .replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ').trim();
}
function toPersianDigits(value) {
  return String(value).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}
function allItems() {
  return Object.entries(MENUS).flatMap(([key, menu]) => menu.items.map((name, index) => ({ key, category: menu.title, name, index })));
}
function scrollPanelIntoView() {
  window.requestAnimationFrame(() => panel.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' }));
}
function clearSelection() {
  activeMenu = null;
  cards.forEach(card => {
    card.classList.remove('selected');
    card.setAttribute('aria-expanded', 'false');
  });
}
function renderRows(items, { highlight = '', showCategory = false } = {}) {
  menuList.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-result';
    empty.textContent = 'موردی پیدا نشد. نام نوشیدنی را کوتاه‌تر بنویسید.';
    menuList.append(empty);
    return;
  }
  items.forEach((entry, index) => {
    const row = document.createElement('div');
    row.className = 'menu-row';
    row.style.animationDelay = `${Math.min(index * 24, 240)}ms`;
    const number = document.createElement('span');
    number.className = 'menu-number';
    number.textContent = `${toPersianDigits((entry.index ?? index) + 1)}.`;
    const name = document.createElement('span');
    name.className = 'menu-name';
    name.textContent = entry.name;
    if (highlight && normalizeText(entry.name).includes(normalizeText(highlight))) name.classList.add('search-hit');
    const dots = document.createElement('span');
    dots.className = 'menu-dots';
    dots.setAttribute('aria-hidden', 'true');
    const price = document.createElement('span');
    price.className = 'menu-price';
    price.textContent = 'قیمت';
    row.append(number, name, dots, price);
    if (showCategory) {
      const category = document.createElement('span');
      category.className = 'menu-category';
      category.textContent = entry.category;
      row.append(category);
      row.classList.add('row-with-category');
    }
    menuList.append(row);
  });
}
function openMenu(key, { scroll = true, highlight = '' } = {}) {
  const menu = MENUS[key];
  if (!menu) return;
  activeMenu = key;
  menuTitle.textContent = menu.title;
  menuEnglish.textContent = menu.english;
  searchStatus.hidden = true;
  searchStatus.textContent = '';
  renderRows(menu.items.map((name, index) => ({ name, index })), { highlight });
  panel.hidden = false;
  clearSelection();
  activeMenu = key;
  cards.forEach(card => {
    const selected = card.dataset.menu === key;
    card.classList.toggle('selected', selected);
    card.setAttribute('aria-expanded', String(selected));
  });
  hideSuggestions();
  if (scroll) scrollPanelIntoView();
}
function showSearchResults(query, { scroll = true } = {}) {
  const normalized = normalizeText(query);
  if (!normalized) return closePanel();
  const results = allItems().filter(entry => normalizeText(entry.name).includes(normalized));
  menuTitle.textContent = `نتایج جست‌وجو برای «${query.trim()}»`;
  menuEnglish.textContent = 'SEARCH RESULTS';
  searchStatus.textContent = results.length ? `${toPersianDigits(results.length)} مورد پیدا شد` : 'نتیجه‌ای پیدا نشد';
  searchStatus.hidden = false;
  renderRows(results, { highlight: query, showCategory: true });
  panel.hidden = false;
  clearSelection();
  hideSuggestions();
  if (scroll) scrollPanelIntoView();
}
function closePanel() {
  panel.hidden = true;
  clearSelection();
  searchStatus.hidden = true;
}
function hideSuggestions() {
  suggestions.hidden = true;
  suggestions.replaceChildren();
}
function showSuggestions(query) {
  const normalized = normalizeText(query);
  if (!normalized) return hideSuggestions();
  const results = allItems().filter(entry => normalizeText(entry.name).includes(normalized)).slice(0, 6);
  suggestions.replaceChildren();
  if (!results.length) {
    const empty = document.createElement('div');
    empty.className = 'suggestion-empty';
    empty.textContent = 'موردی پیدا نشد';
    suggestions.append(empty);
  } else {
    results.forEach(entry => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'suggestion-option';
      option.setAttribute('role', 'option');
      const name = document.createElement('span');
      name.textContent = entry.name;
      const category = document.createElement('small');
      category.textContent = entry.category;
      option.append(name, category);
      option.addEventListener('click', () => {
        searchInput.value = entry.name;
        openMenu(entry.key, { highlight: entry.name });
        const matchingRow = Array.from(menuList.querySelectorAll('.menu-row')).find(row => row.querySelector('.menu-name')?.textContent === entry.name);
        if (matchingRow) {
          matchingRow.classList.add('chosen-result');
          matchingRow.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
        }
      });
      suggestions.append(option);
    });
  }
  suggestions.hidden = false;
}

cards.forEach(card => card.addEventListener('click', () => {
  const key = card.dataset.menu;
  if (activeMenu === key && !panel.hidden) closePanel();
  else {
    openMenu(key);
    burstBeans(card);
  }
}));
closeMenu.addEventListener('click', closePanel);
searchInput.addEventListener('input', () => showSuggestions(searchInput.value));
searchInput.addEventListener('focus', () => {
  if (searchInput.value.trim()) showSuggestions(searchInput.value);
});
searchForm.addEventListener('submit', event => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (query) showSearchResults(query);
  else searchInput.focus();
});
document.addEventListener('click', event => {
  if (!searchForm.contains(event.target)) hideSuggestions();
  if (nav.classList.contains('open') && !nav.contains(event.target) && !navToggle.contains(event.target)) closeMobileNav();
});
function closeMobileNav() {
  nav.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
}
navToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  closeMobileNav();
  if (link.getAttribute('href') === '#menu') document.getElementById('menu').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' });
}));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closePanel();
    hideSuggestions();
    closeMobileNav();
  }
});

// Tiny coffee beans burst from the tapped menu card; capped for mobile performance.
function burstBeans(origin) {
  if (reduceMotion.matches || !beanLayer) return;
  const rect = origin.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + Math.min(rect.height * .34, 100);
  const count = window.innerWidth < 640 ? 100 : 100;
  for (let i = 0; i < count; i += 1) {
    const bean = document.createElement('span');
    bean.className = 'coffee-bean';
    bean.style.left = `${centerX + (Math.random() - .5) * Math.min(rect.width, 220)}px`;
    bean.style.top = `${centerY}px`;
    bean.style.setProperty('--dx', `${(Math.random() - .5) * 220}px`);
    bean.style.setProperty('--dy', `${70 + Math.random() * 230}px`);
    bean.style.setProperty('--spin', `${(Math.random() - .5) * 900}deg`);
    bean.style.setProperty('--duration', `${700 + Math.random() * 650}ms`);
    beanLayer.append(bean);
    bean.addEventListener('animationend', () => bean.remove(), { once: true });
  }
  if (beanLayer.childElementCount > 48) {
    Array.from(beanLayer.children).slice(0, beanLayer.childElementCount - 48).forEach(bean => bean.remove());
  }
}
// Subtle entrance particles only once, not a permanent animation loop.
window.addEventListener('load', () => {
  if (reduceMotion.matches) return;
  const hero = document.querySelector('.hero');
  if (hero && window.innerWidth > 640) {
    const rect = hero.getBoundingClientRect();
    const bean = document.createElement('span');
    bean.className = 'coffee-bean ambient-bean';
    bean.style.left = `${window.innerWidth * .72}px`;
    bean.style.top = `${Math.max(90, rect.top + 90)}px`;
    bean.style.setProperty('--dx', '-90px');
    bean.style.setProperty('--dy', '150px');
    bean.style.setProperty('--spin', '220deg');
    bean.style.setProperty('--duration', '1500ms');
    beanLayer.append(bean);
    bean.addEventListener('animationend', () => bean.remove(), { once: true });
  }
});

const navLinks = Array.from(document.querySelectorAll('.nav-link'));
const sections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    const current = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!current) return;
    navLinks.forEach(link => {
      const active = link.getAttribute('href') === `#${current.target.id}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-20% 0px -60% 0px', threshold: [0, .1, .25, .5] });
  sections.forEach(section => observer.observe(section));
}
