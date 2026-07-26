/**
 * router.js
 * A small hash-based client-side router. No build tools or framework
 * required, so the whole app ships as static files — deployable as-is
 * to Vercel, Netlify, or Render.
 *
 * Supported routes:
 *   #/                -> catalog (optionally #/?category=packs)
 *   #/product/:id     -> product detail
 *   #/cart            -> cart
 *   #/about           -> about / contact
 */

const Router = {
  routes: {},
  mainEl: null,

  init(mainEl){
    this.mainEl = mainEl;
    window.addEventListener('hashchange', () => this.resolve());
    window.addEventListener('DOMContentLoaded', () => this.resolve());
  },

  register(pattern, handler){
    this.routes[pattern] = handler;
  },

  navigate(hash){
    window.location.hash = hash;
  },

  parseHash(){
    const raw = window.location.hash.replace(/^#\/?/, ''); // strip "#/"
    const [pathPart, queryPart] = raw.split('?');
    const segments = pathPart.split('/').filter(Boolean);
    const params = new URLSearchParams(queryPart || '');
    return { segments, params };
  },

  resolve(){
    const { segments, params } = this.parseHash();

    let handler = null;
    let routeParams = {};

    if (segments.length === 0) {
      handler = this.routes['home'];
    } else if (segments[0] === 'product' && segments[1]) {
      handler = this.routes['product'];
      routeParams.id = segments[1];
    } else if (segments[0] === 'cart') {
      handler = this.routes['cart'];
    } else if (segments[0] === 'about') {
      handler = this.routes['about'];
    }

    if (!handler) {
      handler = this.routes['notfound'];
    }

    this.mainEl.setAttribute('aria-busy', 'true');
    handler({ params: routeParams, query: params });
    this.mainEl.setAttribute('aria-busy', 'false');

    // Move focus to the main region on navigation — helps screen-reader
    // and keyboard users understand that the page content changed.
    this.mainEl.focus();
    this.updateNavState(segments);
  },

  /** Reflect the active route on nav links via aria-current. */
  updateNavState(segments){
    const current = segments[0] || 'home';
    document.querySelectorAll('[data-nav-link]').forEach(link => {
      const isActive = link.dataset.navLink === current;
      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }
};