const demos = {
  junction: {title: 'pn junction', src: './demos/pn-junction/index.html?embed=1'},
  diffusion: {title: 'Surface Recombination', src: './demos/surface-recombination/index.html?embed=1'},
};
const frame = document.getElementById('demo-frame');
const buttons = [...document.querySelectorAll('[data-demo]')];
let contentObserver = null;
let observedDocument = null;
let resizeFrameRequest = null;

function disconnectFrameObserver() {
  contentObserver?.disconnect();
  contentObserver = null;
  observedDocument = null;
  if (resizeFrameRequest !== null) cancelAnimationFrame(resizeFrameRequest);
  resizeFrameRequest = null;
}

function sizeFrame() {
  resizeFrameRequest = null;
  const doc = observedDocument;
  if (!doc || frame.contentDocument !== doc) return;
  const content = doc.querySelector('.demo-content') || doc.body;
  if (!content) return;
  const bounds = content.getBoundingClientRect();
  const view = frame.contentWindow;
  const style = view.getComputedStyle(content);
  const bottomMargin = Number.parseFloat(style.marginBottom) || 0;
  const top = Math.max(0, bounds.top + view.scrollY);
  const height = Math.ceil(top + Math.max(bounds.height, content.scrollHeight) + bottomMargin);
  frame.style.height = `${Math.max(320, height)}px`;
}

function scheduleFrameSize() {
  if (resizeFrameRequest === null) resizeFrameRequest = requestAnimationFrame(sizeFrame);
}

function observeFrame() {
  disconnectFrameObserver();
  try {
    // Only the two hard-coded, trusted same-origin demo documents are loaded.
    const doc = frame.contentDocument;
    const content = doc?.querySelector('.demo-content') || doc?.body;
    if (!content) return;
    observedDocument = doc;
    if ('ResizeObserver' in window) {
      contentObserver = new ResizeObserver(scheduleFrameSize);
      contentObserver.observe(content);
    }
    scheduleFrameSize();
    doc.fonts?.ready.then(() => {
      if (observedDocument === doc) scheduleFrameSize();
    });
  } catch {
    // Browser error pages may be inaccessible; keep the iframe usable at its
    // initial height and let the visitor select the other local example.
    disconnectFrameObserver();
  }
}

function selectDemo(requested, normalizeURL = true) {
  const id = Object.hasOwn(demos, requested) ? requested : 'junction';
  const demo = demos[id];
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.demo === id));
  document.title = `${demo.title} · EE 216 Interactive demos`;
  frame.title = `${demo.title} interactive demo`;
  if (frame.getAttribute('src') !== demo.src) {
    disconnectFrameObserver();
    frame.setAttribute('src', demo.src);
  }
  if (normalizeURL) {
    const url = new URL(location.href);
    url.searchParams.set('demo', id);
    history.replaceState(null, '', url);
  }
}

frame.addEventListener('load', observeFrame);
for (const button of buttons) button.addEventListener('click', () => selectDemo(button.dataset.demo));
window.addEventListener('resize', scheduleFrameSize);
window.addEventListener('pagehide', disconnectFrameObserver);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) observeFrame();
});
window.addEventListener('popstate', () => selectDemo(new URL(location.href).searchParams.get('demo'), false));
const initialURL = new URL(location.href);
const requested = initialURL.searchParams.get('demo');
selectDemo(requested, initialURL.searchParams.has('demo'));
observeFrame();
