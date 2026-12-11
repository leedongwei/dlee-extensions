// Runs in the page's own world. The new Reddit design renders inside shadow roots,
// and attaching one to an element already on the page triggers no MutationObserver,
// so announce it to content.js. (Roots on elements that are not on the page yet are
// found when the element is added.)
(() => {
  const { attachShadow } = Element.prototype;
  Element.prototype.attachShadow = function (...args) {
    const root = attachShadow.apply(this, args);
    if (this.isConnected) {
      this.dispatchEvent(new CustomEvent('reddit-stealth:shadow', { bubbles: true, composed: true }));
    }
    return root;
  };
})();
