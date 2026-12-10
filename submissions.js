// Titles come from the submitted demos. Names use the submitted bylines
// where available, and the Canvas submission names otherwise.
const submissions = [
  { slug: 'mos-capacitor-explorer', title: 'MOS capacitor explorer', author: 'Ziyu Feng' },
  { slug: 'mosfet-lab', title: 'MOSFET Lab', author: 'Lisha Goel' },
  { slug: 'mosfet-device-physics-lab', title: 'MOSFET Device Physics Lab', author: 'Daniel Gorbunov' },
  { slug: 'mos-capacitor-cv', title: 'MOS Capacitor C–V', author: 'Annabelle Jayadinata' },
  { slug: 'mos-surface-charge-to-logic', title: 'MOS, from surface charge to logic', author: 'Seoyoung Kim' },
  { slug: 'mosfet-pinch-off', title: 'MOSFET Pinch-Off and Current Saturation', author: 'Sophia LaRatta' },
  { slug: 'long-short-channel-mosfet', title: 'Long/short-channel MOSFET interactive simulation', author: 'Luke Qiao' },
  { slug: 'mos-capacitor-p-type-silicon', title: 'MOS capacitor on p-type Si', author: 'Joseph Shull' },
  { slug: 'silicon-energy-bands-doping', title: 'Interactive Model of Silicon Energy Bands vs. Doping Characteristics', author: 'Craig Weiner' },
];

export function approvedSubmissions() {
  const seen = new Set();
  return submissions.flatMap(({ slug, title = '', author = '' }) => {
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug) || seen.has(slug)) return [];
    if (!title.trim() && !author.trim()) return [];
    seen.add(slug);
    return [{ slug, title: title.trim(), author: author.trim() }];
  });
}

export function submissionBySlug(slug) {
  return approvedSubmissions().find((entry) => entry.slug === slug);
}
