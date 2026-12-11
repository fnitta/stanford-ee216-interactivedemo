// Titles come from the submitted demos. Names use the submitted bylines
// where available, and the Canvas submission names otherwise.
const submissions = [
  { slug: "mos-capacitor-cv-bucky", title: "MOS capacitor C–V", author: "Bucky" },
  { slug: "trap-detective", title: "Trap Detective", author: "Abeer Alyousef" },
  { slug: "recombination-generation-explorer", title: "Recombination & Generation Explorer", author: "Justin Berish" },
  { slug: "metal-semiconductor-contacts", title: "Metal–semiconductor contacts", author: "Guilherme Suranyi" },
  { slug: "silicon-light-lab", title: "Silicon Light Lab", author: "Joseph Chen" },
  { slug: "mosfet-iv-explorer", title: "MOSFET I–V Explorer: Long vs Short Channel", author: "Andy Durham" },
  { slug: 'mos-capacitor-explorer', title: 'MOS capacitor explorer', author: 'Ziyu Feng' },
  { slug: "nmosfet-pinch-off-characteristics", title: "Long-Channel NMOSFET: ID–VDS Characteristics & Pinch-Off", author: "Zora Gao" },
  { slug: 'mosfet-lab', title: 'MOSFET Lab', author: 'Lisha Goel' },
  { slug: 'mosfet-device-physics-lab', title: 'MOSFET Device Physics Lab', author: 'Daniel Gorbunov' },
  { slug: "long-channel-mosfets", title: "Long-Channel MOSFETs", author: "Yu-Chuan Hao" },
  { slug: "pn-junction-band-lab", title: "PN Junction", author: "Hannah Hong" },
  { slug: "schottky-ohmic-contacts", title: "Schottky vs. ohmic contacts", author: "David Hu" },
  { slug: "mos-capacitor-gate-voltage", title: "MOS capacitor: where does the gate voltage go?", author: "Zara Jahan" },
  { slug: 'mos-capacitor-cv', title: 'MOS Capacitor C–V', author: 'Annabelle Jayadinata' },
  { slug: "fab-tool-visualizer", title: "Fab Tool Visualizer", author: "Matthew S. Johnson" },
  { slug: "drift-diffusion-lab", title: "Drift–Diffusion Lab", author: "Hyungjae Kim" },
  { slug: 'mos-surface-charge-to-logic', title: 'MOS, from surface charge to logic', author: 'Seoyoung Kim' },
  { slug: 'mosfet-pinch-off', title: 'MOSFET Pinch-Off and Current Saturation', author: 'Sophia LaRatta' },
  { slug: "recombination-lifetime-explorer", title: "Recombination Lifetime Explorer", author: "Bahaa Lawrence" },
  { slug: "crystal-lattices-in-3d", title: "Crystal Lattices in 3D", author: "Annie Peng" },
  { slug: 'long-short-channel-mosfet', title: 'Long/short-channel MOSFET interactive simulation', author: 'Luke Qiao' },
  { slug: "mos-capacitor-ivan-qin", title: "MOS capacitor", author: "Ivan Qin" },
  { slug: "acoustic-optical-phonons", title: "Acoustic & optical phonons", author: "Sasvath Ramachandran" },
  { slug: "pn-junction-lab", title: "PN Junction Lab", author: "Nuha Khadija Sahraoui" },
  { slug: "trap-states-srh-recombination", title: "Trap States & SRH Recombination", author: "Miti Shah" },
  { slug: 'mos-capacitor-p-type-silicon', title: 'MOS capacitor on p-type Si', author: 'Joseph Shull' },
  { slug: "drift-diffusion-silicon-bar", title: "Drift vs. Diffusion in a Nonuniformly Doped Silicon Bar", author: "Albert Wang" },
  { slug: 'silicon-energy-bands-doping', title: 'Interactive Model of Silicon Energy Bands vs. Doping Characteristics', author: 'Craig Weiner' },
  { slug: "mos-capacitor-band-diagram", title: "Interactive MOS capacitor band-diagram explorer", author: "Jackson Whitt" },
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
