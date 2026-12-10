import { approvedSubmissions } from './submissions.js';

const examples = {
  junction: {title: 'pn junction', src: './demos/pn-junction/index.html?embed=1'},
  diffusion: {title: 'Surface Recombination', src: './demos/surface-recombination/index.html?embed=1'},
};
const entries = approvedSubmissions();
const students = new Map(entries.map((entry) => [entry.slug, entry]));
const studentCards = new Map();
const exampleButtons = [...document.querySelectorAll('[data-demo]')];
const viewer = document.getElementById('student-demo');
const exampleFrame = document.getElementById('demo-frame');
const studentFrame = document.getElementById('student-frame');
const frameSources = new Map([
  [exampleFrame, exampleFrame.src],
  [studentFrame, 'about:blank'],
]);
const studentHeading = document.getElementById('selected-student-heading');
const studentTitle = document.getElementById('selected-student-title');
const studentAuthor = document.getElementById('selected-student-author');
let active = null;
let contentObserver = null;
let observedDocument = null;
let resizeFrameRequest = null;
let scrollRequest = null;

function renderStudentSubmissions() {
  const section = document.getElementById('student-submissions');
  const list = document.getElementById('submission-list');
  for (const entry of entries) {
    const card = document.createElement('a');
    const url = new URL('./', import.meta.url);
    url.searchParams.set('demo', entry.slug);
    url.hash = 'student-demo';
    card.href = url.href;
    card.className = 'submission-card';
    card.dataset.studentDemo = entry.slug;
    card.setAttribute('aria-controls', 'student-demo');
    if (entry.title) {
      const title = document.createElement('h3');
      title.className = 'submission-title';
      title.textContent = entry.title;
      card.append(title);
    }
    if (entry.author) {
      const name = document.createElement('p');
      name.className = 'submission-author';
      name.textContent = entry.author;
      card.append(name);
    }
    card.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectDemo(entry.slug, {historyMode: 'push', scroll: true});
      if (event.detail === 0) viewer.focus({preventScroll: true});
    });
    studentCards.set(entry.slug, card);
    list.append(card);
  }
  section.hidden = entries.length === 0;
}

function disconnectExampleObserver() {
  contentObserver?.disconnect();
  contentObserver = null;
  observedDocument = null;
  if (resizeFrameRequest !== null) cancelAnimationFrame(resizeFrameRequest);
  resizeFrameRequest = null;
}

function sizeExampleFrame() {
  resizeFrameRequest = null;
  const doc = observedDocument;
  if (active?.kind !== 'example' || exampleFrame.hidden || !doc || exampleFrame.contentDocument !== doc) return;
  const content = doc.querySelector('.demo-content') || doc.body;
  if (!content) return;
  const bounds = content.getBoundingClientRect();
  const view = exampleFrame.contentWindow;
  const bottomMargin = Number.parseFloat(view.getComputedStyle(content).marginBottom) || 0;
  const top = Math.max(0, bounds.top + view.scrollY);
  const height = Math.ceil(top + Math.max(bounds.height, content.scrollHeight) + bottomMargin);
  exampleFrame.style.height = `${Math.max(320, height)}px`;
}

function scheduleExampleSize() {
  if (active?.kind === 'example' && resizeFrameRequest === null) {
    resizeFrameRequest = requestAnimationFrame(sizeExampleFrame);
  }
}

function observeExampleFrame() {
  disconnectExampleObserver();
  if (active?.kind !== 'example' || exampleFrame.hidden) return;
  try {
    // Only these reviewed local examples are observed. The student frame has
    // an opaque-origin sandbox, and its document is never read or modified.
    const doc = exampleFrame.contentDocument;
    const content = doc?.querySelector('.demo-content') || doc?.body;
    if (!content) return;
    observedDocument = doc;
    if ('ResizeObserver' in window) {
      contentObserver = new ResizeObserver(scheduleExampleSize);
      contentObserver.observe(content);
    }
    scheduleExampleSize();
    doc.fonts?.ready.then(() => {
      if (observedDocument === doc) scheduleExampleSize();
    });
  } catch {
    disconnectExampleObserver();
  }
}

function scrollToViewer() {
  if (scrollRequest !== null) cancelAnimationFrame(scrollRequest);
  scrollRequest = requestAnimationFrame(() => {
    scrollRequest = null;
    viewer.scrollIntoView({block: 'start', behavior: 'auto'});
  });
}

function resolveSelection(requested) {
  if (Object.hasOwn(examples, requested)) return {kind: 'example', id: requested};
  if (students.has(requested)) return {kind: 'student', id: requested};
  return {kind: 'example', id: 'junction'};
}

function loadFrame(frame, source) {
  const url = new URL(source, import.meta.url).href;
  if (frameSources.get(frame) === url) return false;
  // Frame loads should not add entries between the gallery's own Back steps.
  frame.contentWindow.location.replace(url);
  frameSources.set(frame, url);
  return true;
}

function selectDemo(requested, {historyMode = 'none', scroll = false} = {}) {
  const selection = resolveSelection(requested);
  const changed = active?.kind !== selection.kind || active?.id !== selection.id;
  active = selection;
  for (const button of exampleButtons) {
    button.setAttribute('aria-pressed', String(selection.kind === 'example' && button.dataset.demo === selection.id));
  }
  for (const [slug, card] of studentCards) {
    if (selection.kind === 'student' && slug === selection.id) card.setAttribute('aria-current', 'true');
    else card.removeAttribute('aria-current');
  }

  if (selection.kind === 'student') {
    const entry = students.get(selection.id);
    const name = entry.title || entry.author || 'Student interactive demo';
    studentTitle.textContent = entry.title || '';
    studentTitle.hidden = !entry.title;
    studentAuthor.textContent = entry.author || '';
    studentAuthor.hidden = !entry.author;
    studentHeading.hidden = false;
    viewer.setAttribute('aria-label', name);
    document.title = `${name} · EE 216`;
    disconnectExampleObserver();
    exampleFrame.hidden = true;
    loadFrame(exampleFrame, 'about:blank');
    studentFrame.title = `${name} interactive demo`;
    studentFrame.hidden = false;
    // Selection is an exact lookup in the first-party publication list.
    loadFrame(studentFrame, `./demos/${entry.slug}/index.html`);
  } else {
    const example = examples[selection.id];
    studentFrame.hidden = true;
    // Replacing its document stops a hidden student's timers, audio and workers.
    loadFrame(studentFrame, 'about:blank');
    studentHeading.hidden = true;
    studentTitle.textContent = '';
    studentAuthor.textContent = '';
    viewer.setAttribute('aria-label', example.title);
    document.title = `${example.title} · EE 216 Interactive demos`;
    exampleFrame.hidden = false;
    exampleFrame.title = `${example.title} interactive demo`;
    if (loadFrame(exampleFrame, example.src)) disconnectExampleObserver();
    else if (changed) observeExampleFrame();
  }

  if (historyMode !== 'none') {
    const url = new URL(location.href);
    url.searchParams.set('demo', selection.id);
    if (scroll) url.hash = selection.kind === 'student' ? 'student-demo' : '';
    if (url.href !== location.href) {
      history[historyMode === 'push' ? 'pushState' : 'replaceState'](null, '', url);
    }
  }
  if (scroll) scrollToViewer();
}

renderStudentSubmissions();
exampleFrame.addEventListener('load', observeExampleFrame);
for (const button of exampleButtons) {
  button.addEventListener('click', (event) => {
    selectDemo(button.dataset.demo, {historyMode: 'push', scroll: true});
    if (event.detail === 0) viewer.focus({preventScroll: true});
  });
}
window.addEventListener('resize', scheduleExampleSize);
window.addEventListener('pagehide', () => {
  disconnectExampleObserver();
  if (scrollRequest !== null) cancelAnimationFrame(scrollRequest);
  scrollRequest = null;
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted && active?.kind === 'example') observeExampleFrame();
});
window.addEventListener('popstate', () => {
  const url = new URL(location.href);
  selectDemo(url.searchParams.get('demo'), {scroll: url.hash === '#student-demo'});
});
const initialURL = new URL(location.href);
selectDemo(initialURL.searchParams.get('demo'), {
  historyMode: initialURL.searchParams.has('demo') ? 'replace' : 'none',
  scroll: initialURL.searchParams.has('demo') || initialURL.hash === '#student-demo',
});
