// Cut-down Reddit pages. `user` is the logged-in account.

export const oldReddit = (user) => `<!doctype html>
<html><head><title>overview for ${user}</title></head><body>
<div id="header"><div id="header-bottom-right">
  <span class="user"><a href="https://old.reddit.com/user/${user}/">${user}</a>&nbsp;(<span class="userkarma">123</span>)</span>
</div></div>
<p class="tagline">submitted by <a class="author" href="/user/${user}" title="${user}">${user}</a></p>
<p id="other">by <a href="/user/${user}-fan">${user}-fan</a></p>
<textarea id="reply" placeholder="Reply as ${user}">I am ${user}</textarea>
<div id="editor" contenteditable="true"><p>I am ${user}</p></div>
</body></html>`;

// <late-root> gets its shadow root after it is on the page, like a component whose script loads late.
// Each frame, the page notes whether the name is about to be painted.
export const newReddit = (user) => `<!doctype html>
<html><head><title>u/${user}</title></head><body>
<user-menu><template shadowrootmode="open"><span>u/${user}</span><img alt="u/${user} avatar">
  <nested-item><template shadowrootmode="open"><b>${user}</b></template></nested-item>
</template></user-menu>
<late-root></late-root>
<script>
  const textOf = (root) => [...root.querySelectorAll('*')].reduce(
    (text, el) => text + (el.shadowRoot ? textOf(el.shadowRoot) : ''), root.textContent.replace(/const textOf[^]*/, ''));
  window.allText = () => textOf(document.body);
  window.framesWithName = 0;
  (function check() {
    if (getComputedStyle(document.body).opacity > 0 && allText().includes('${user}')) window.framesWithName++;
    requestAnimationFrame(check);
  })();
  addEventListener('load', () => {
    customElements.define('late-root', class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = '<i>${user}</i>';
      }
    });
    window.lateRoot = document.querySelector('late-root').shadowRoot;
  });
</script>
</body></html>`;
