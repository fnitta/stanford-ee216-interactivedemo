import { submissionBySlug } from './submissions.js';

const entry = submissionBySlug(new URL(location.href).searchParams.get('demo'));
const frame = document.getElementById('student-frame');
const title = document.getElementById('student-title');
const author = document.getElementById('student-author');
const caption = document.getElementById('student-caption');
const downloads = document.getElementById('student-downloads');
const status = document.getElementById('student-status');

if (!entry) {
  title.textContent = 'Demo not found';
  status.textContent = 'Choose a project from the student submissions gallery.';
  status.hidden = false;
} else {
  title.textContent = entry.title;
  document.title = `${entry.title} · EE 216`;
  if (entry.author) {
    author.textContent = `by ${entry.author}`;
    author.hidden = false;
  }
  if (entry.description) {
    caption.textContent = entry.description;
    caption.hidden = false;
  }
  for (const note of entry.readme) {
    const link = document.createElement('a');
    link.href = new URL(`./demos/${entry.slug}/${encodeURIComponent(note.file)}`, import.meta.url).href;
    link.download = note.file;
    link.textContent = `Download ${note.label}`;
    downloads.append(link);
  }
  downloads.hidden = entry.readme.length === 0;
  frame.title = `${entry.title} interactive demo`;
  // The query chooses only from the reviewed publication list. It is never
  // used as an arbitrary URL, and the opaque-origin sandbox stays in place.
  const source = new URL(`./demos/${entry.slug}/index.html`, import.meta.url);
  frame.src = source.href;
  frame.hidden = false;
}
