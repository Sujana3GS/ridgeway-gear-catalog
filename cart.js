/**
 * cart.js
 * Client-side cart state with full CRUD, persisted to localStorage
 * so the cart survives a reload — same pattern as the To-Do app task.
 */

const CART_KEY = 'ridgeway:cart';

const Cart = {
  /** Read the full cart from storage. Returns [] if empty or corrupt. */
  read(){
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error('Cart: failed to read localStorage, resetting.', err);
      return [];
    }
  },

  /** Persist the full cart array. */
  write(items){
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch (err) {
      console.error('Cart: failed to write to localStorage.', err);
    }
    document.dispatchEvent(new CustomEvent('cart:changed', { detail: items }));
  },

  /** Create — add a product, or increment quantity if already present. */
  add(productId, qty = 1){
    const items = this.read();
    const existing = items.find(i => i.id === productId);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({ id: productId, qty });
    }
    this.write(items);
  },

  /** Update — set an exact quantity; removes the line if qty <= 0. */
  setQty(productId, qty){
    let items = this.read();
    if (qty <= 0) {
      items = items.filter(i => i.id !== productId);
    } else {
      const existing = items.find(i => i.id === productId);
      if (existing) existing.qty = qty;
    }
    this.write(items);
  },

  /** Delete — remove a line entirely. */
  remove(productId){
    const items = this.read().filter(i => i.id !== productId);
    this.write(items);
  },

  /** Delete all. */
  clear(){
    this.write([]);
  },

  count(){
    return this.read().reduce((sum, i) => sum + i.qty, 0);
  },

  subtotal(){
    return this.read().reduce((sum, i) => {
      const product = getProductById(i.id);
      return sum + (product ? product.price * i.qty : 0);
    }, 0);
  }
};