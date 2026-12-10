// First-party publication list. Add only reviewed local project folders here.
// Names and titles should match the students' supplied metadata.
// Entry shape: { slug, title, author, description?, readme?: [{ file, label }] }.
export const submissions = [
  {
    slug: 'mos-capacitor-explorer',
    title: 'MOS Capacitor Explorer',
    author: 'Ziyu Feng',
    description: 'Explore band diagrams, charge, and capacitance as you vary the gate bias and device parameters.',
    readme: [{ file: 'README.md', label: 'README' }],
  },
  {
    slug: 'mosfet-lab',
    title: 'MOSFET Lab',
    author: 'Lisha Goel',
    description: 'Compare the device cross-section, current–voltage curves, capacitances, and small-signal circuit.',
    readme: [{ file: 'README.md', label: 'README' }],
  },
  {
    slug: 'mos-capacitor-cv',
    title: 'MOS Capacitor C–V',
    author: 'Annabelle Jayadinata',
    description: 'Compare low- and high-frequency capacitance and see how structure and fixed charge shift the curves.',
    readme: [{ file: 'README.md', label: 'README' }],
  },
  {
    slug: 'mos-surface-charge-to-logic',
    title: 'MOS, from surface charge to logic',
    author: 'Seoyoung Kim',
    description: 'Follow MOS electrostatics through transistor behavior and a CMOS inverter.',
    readme: [
      { file: 'README.txt', label: 'README' },
      { file: 'MODEL_NOTES.txt', label: 'model notes' },
      { file: 'SHORT_CHANNEL_NOTES.txt', label: 'short-channel notes' },
    ],
  },
  {
    slug: 'mosfet-pinch-off',
    title: 'MOSFET Pinch-Off and Current Saturation',
    author: 'Sophia LaRatta',
    description: 'Change gate and drain voltages to see where the channel pinches off and how the current saturates.',
    readme: [{ file: 'README.pdf', label: 'README' }],
  },
  {
    slug: 'long-short-channel-mosfet',
    title: 'Long/short-channel MOSFET interactive simulation',
    author: 'Luke Qiao',
    description: 'Compare long- and short-channel devices across six experiments.',
    readme: [{ file: 'README.md', label: 'README' }],
  },
  {
    slug: 'mos-capacitor-p-type-silicon',
    title: 'MOS capacitor on p-type Si',
    author: 'Joseph Shull',
    description: 'Compare the depletion and sheet-charge model with a Poisson–Boltzmann solution.',
  },
];

export function approvedSubmissions() {
  const seen = new Set();
  return submissions.filter((entry) => {
    if (!entry || typeof entry.slug !== 'string' || typeof entry.title !== 'string') return false;
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(entry.slug) || !entry.title.trim() || seen.has(entry.slug)) return false;
    seen.add(entry.slug);
    return true;
  }).map((entry) => ({
    slug: entry.slug,
    title: entry.title.trim(),
    author: typeof entry.author === 'string' ? entry.author.trim() : '',
    description: typeof entry.description === 'string' ? entry.description.trim() : '',
    readme: Array.isArray(entry.readme) ? entry.readme.filter((note) =>
      note && typeof note.file === 'string' && note.file.length <= 128 &&
      /^[a-z0-9][a-z0-9_.-]*\.(?:md|txt|pdf)$/i.test(note.file) && !note.file.includes('..')
    ).map((note) => ({
      file: note.file,
      label: typeof note.label === 'string' && note.label.trim() ? note.label.trim() : note.file,
    })) : [],
  }));
}

export function submissionBySlug(slug) {
  return approvedSubmissions().find((entry) => entry.slug === slug);
}
