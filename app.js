/**
 * app.js
 * Wires data.js + cart.js + router.js together and renders each route
 * into the <main> landmark.
 */

(function () {
  'use strict';

  const mainEl = document.getElementById('main-content');
  const cartCountEl = document.getElementById('cart-count');
  const themeToggle = document.getElementById('theme-toggle');
  const currencySelect = document.getElementById('currency-select');
  const liveRegion = document.getElementById('a11y-announcer');

  const RATES_CACHE_KEY = 'ridgeway:rates';
  let currentCurrency = localStorage.getItem('ridgeway:currency') || 'USD';
  let rates = { USD: 1 };

  // ---------- Accessibility helper ----------
  function announce(message){
    liveRegion.textContent = '';
    // Re-set on next tick so repeated identical messages still announce
    requestAnimationFrame(() => { liveRegion.textContent = message; });
  }

  // ---------- Theme (light/dark via CSS variables) ----------
  function applyTheme(theme){
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ridgeway:theme', theme);
    themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    themeToggle.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  }

  function initTheme(){
    const saved = localStorage.getItem('ridgeway:theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  }

  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  // ---------- Currency conversion (async fetch + error handling) ----------
  // Uses the free, keyless Frankfurter API (frankfurter.app) so this
  // capstone still demonstrates real async/await + fetch + error
  // handling, without requiring any API key setup.
  async function loadRates(){
    try {
      const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,INR');
      if (!res.ok) throw new Error(`Rate service returned status ${res.status}`);
      const data = await res.json();
      rates = { USD: 1, ...data.rates };
      sessionStorage.setItem(RATES_CACHE_KEY, JSON.stringify(rates));
    } catch (err) {
      console.error('Currency rates unavailable, falling back to USD only.', err);
      // Fail soft: keep USD-only rates so the catalog still renders.
      const cached = sessionStorage.getItem(RATES_CACHE_KEY);
      rates = cached ? JSON.parse(cached) : { USD: 1 };
    }
  }

  currencySelect.addEventListener('change', () => {
    currentCurrency = currencySelect.value;
    localStorage.setItem('ridgeway:currency', currentCurrency);
    Router.resolve(); // re-render current route with new currency
  });

  function price(amount){
    const rate = rates[currentCurrency] || 1;
    return formatPrice(amount, currentCurrency, rate);
  }

  // ---------- Cart badge ----------
  function refreshCartBadge(){
    const count = Cart.count();
    cartCountEl.textContent = String(count);
    cartCountEl.parentElement.setAttribute('aria-label', `Cart, ${count} item${count === 1 ? '' : 's'}`);
  }
  document.addEventListener('cart:changed', refreshCartBadge);

  // ---------- Route: Home / Catalog ----------
  function renderHome({ query }){
    const activeCategory = query.get('category') || 'all';
    const filtered = activeCategory === 'all'
      ? PRODUCTS
      : PRODUCTS.filter(p => p.category === activeCategory);

    const filterButtons = Object.keys(CATEGORY_LABELS).map(key => `
      <button
        type="button"
        class="filter-chip"
        data-category="${key}"
        role="tab"
        aria-selected="${key === activeCategory}"
        id="tab-${key}"
      >${CATEGORY_LABELS[key]}</button>
    `).join('');

    const cards = filtered.map(p => `
      <li class="product-card">
        <article aria-labelledby="product-${p.id}-name">
          <img src="${productImage(p)}" alt="" width="320" height="240" loading="lazy" />
          <div class="product-card-body">
            <h3 id="product-${p.id}-name"><a href="#/product/${p.id}">${p.name}</a></h3>
            <p class="product-blurb">${p.blurb}</p>
            <p class="product-price" aria-label="Price">${price(p.price)}</p>
            <button type="button" class="btn btn-primary" data-add-to-cart="${p.id}">
              Add to cart<span class="visually-hidden"> — ${p.name}</span>
            </button>
          </div>
        </article>
      </li>
    `).join('');

    mainEl.innerHTML = `
      <h1>Gear catalog</h1>
      <p class="lede">Field-tested equipment for multi-day routes, priced in ${currentCurrency}.</p>
      <div class="filter-bar" role="tablist" aria-label="Filter by category">${filterButtons}</div>
      <ul class="product-grid" aria-live="polite">${cards || '<li>No products match this filter.</li>'}</ul>
    `;

    mainEl.querySelectorAll('[data-category]').forEach(btn => {
      btn.addEventListener('click', () => {
        Router.navigate(`/?category=${btn.dataset.category}`);
      });
    });
    wireAddToCartButtons();
  }

  // ---------- Route: Product detail ----------
  function renderProduct({ params }){
    const product = getProductById(params.id);
    if (!product) {
      renderNotFound();
      return;
    }
    mainEl.innerHTML = `
      <nav aria-label="Breadcrumb" class="breadcrumb">
        <a href="#/">Catalog</a> <span aria-hidden="true">/</span> <span aria-current="page">${product.name}</span>
      </nav>
      <article class="product-detail">
        <img src="${productImage(product)}" alt="" width="320" height="240" />
        <div>
          <h1>${product.name}</h1>
          <p class="product-price" aria-label="Price">${price(product.price)}</p>
          <p>${product.blurb}</p>
          <p class="stock-note">${product.stock} in stock</p>
          <form data-add-form>
            <label for="qty-${product.id}">Quantity</label>
            <input type="number" id="qty-${product.id}" name="qty" min="1" max="${product.stock}" value="1" />
            <button type="submit" class="btn btn-primary">Add to cart</button>
          </form>
        </div>
      </article>
    `;
    const form = mainEl.querySelector('[data-add-form]');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const qty = Math.max(1, Number(new FormData(form).get('qty')) || 1);
      Cart.add(product.id, qty);
      announce(`Added ${qty} × ${product.name} to cart.`);
    });
  }

  // ---------- Route: Cart (full CRUD) ----------
  function renderCart(){
    const items = Cart.read();

    if (items.length === 0) {
      mainEl.innerHTML = `
        <h1>Your cart</h1>
        <p>Your cart is empty. <a href="#/">Browse the catalog</a>.</p>
      `;
      return;
    }

    const rows = items.map(item => {
      const product = getProductById(item.id);
      if (!product) return '';
      return `
        <tr>
          <th scope="row">
            <a href="#/product/${product.id}">${product.name}</a>
          </th>
          <td>${price(product.price)}</td>
          <td>
            <label class="visually-hidden" for="qty-cart-${product.id}">Quantity for ${product.name}</label>
            <input type="number" id="qty-cart-${product.id}" min="1" max="${product.stock}" value="${item.qty}" data-update-qty="${product.id}" />
          </td>
          <td>${price(product.price * item.qty)}</td>
          <td>
            <button type="button" class="btn btn-text" data-remove="${product.id}">
              Remove<span class="visually-hidden"> ${product.name}</span>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    mainEl.innerHTML = `
      <h1>Your cart</h1>
      <table class="cart-table">
        <caption class="visually-hidden">Items in your cart</caption>
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Price</th>
            <th scope="col">Qty</th>
            <th scope="col">Line total</th>
            <th scope="col"><span class="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="cart-summary">
        <p><strong>Subtotal: ${price(Cart.subtotal())}</strong></p>
        <button type="button" class="btn btn-text" id="clear-cart">Clear cart</button>
        <button type="button" class="btn btn-primary" id="checkout-btn">Checkout</button>
      </div>
    `;

    mainEl.querySelectorAll('[data-update-qty]').forEach(input => {
      input.addEventListener('change', () => {
        const id = Number(input.dataset.updateQty);
        Cart.setQty(id, Math.max(1, Number(input.value) || 1));
        renderCart();
        announce('Cart quantity updated.');
      });
    });

    mainEl.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.remove);
        const product = getProductById(id);
        Cart.remove(id);
        renderCart();
        announce(`${product ? product.name : 'Item'} removed from cart.`);
      });
    });

    mainEl.querySelector('#clear-cart').addEventListener('click', () => {
      Cart.clear();
      renderCart();
      announce('Cart cleared.');
    });

    mainEl.querySelector('#checkout-btn').addEventListener('click', () => {
      announce('This is a demo catalog — checkout is not wired to a payment processor.');
    });
  }

  // ---------- Route: About / Contact ----------
  function renderAbout(){
    mainEl.innerHTML = `
      <h1>About Ridgeway</h1>
      <p>Ridgeway is a demo outdoor-gear catalog built to showcase a modular,
         accessible, client-side-routed front end — no backend required.</p>

      <h2>Contact us</h2>
      <form id="contact-form" novalidate>
        <div class="form-row">
          <label for="contact-name">Name</label>
          <input type="text" id="contact-name" name="name" autocomplete="name" required aria-required="true" />
        </div>
        <div class="form-row">
          <label for="contact-email">Email</label>
          <input type="email" id="contact-email" name="email" autocomplete="email" required aria-required="true" aria-describedby="email-hint" />
          <p id="email-hint" class="field-hint">We'll only use this to reply to you.</p>
        </div>
        <div class="form-row">
          <label for="contact-message">Message</label>
          <textarea id="contact-message" name="message" rows="5" required aria-required="true"></textarea>
        </div>
        <p id="contact-status" role="status" aria-live="polite"></p>
        <button type="submit" class="btn btn-primary">Send message</button>
      </form>
    `;

    const form = mainEl.querySelector('#contact-form');
    const status = mainEl.querySelector('#contact-status');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        status.textContent = 'Please fill in every field before sending.';
        form.reportValidity();
        return;
      }
      status.textContent = 'Thanks — this demo form doesn\u2019t send anywhere yet, but it validated successfully.';
      form.reset();
    });
  }

  function renderNotFound(){
    mainEl.innerHTML = `
      <h1>Page not found</h1>
      <p>That route doesn't exist. <a href="#/">Back to the catalog</a>.</p>
    `;
  }

  // ---------- Shared: wire "Add to cart" buttons on the catalog grid ----------
  function wireAddToCartButtons(){
    mainEl.querySelectorAll('[data-add-to-cart]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.addToCart);
        const product = getProductById(id);
        Cart.add(id, 1);
        announce(`Added ${product.name} to cart.`);
      });
    });
  }

  // ---------- Boot ----------
  async function boot(){
    initTheme();
    currencySelect.value = currentCurrency;
    await loadRates();

    Router.register('home', renderHome);
    Router.register('product', renderProduct);
    Router.register('cart', renderCart);
    Router.register('about', renderAbout);
    Router.register('notfound', renderNotFound);
    Router.init(mainEl);
    Router.resolve();

    refreshCartBadge();
  }

  boot();
})();