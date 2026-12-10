import { submissionBySlug } from './submissions.js';

// Keep links from the first release working after moving the viewer home.
const previous = new URL(location.href);
const submission = submissionBySlug(previous.searchParams.get('demo'));
const gallery = new URL('./', previous);
if (submission) {
  gallery.searchParams.set('demo', submission.slug);
  gallery.hash = 'student-demo';
} else {
  gallery.hash = 'student-submissions';
}
location.replace(gallery);
