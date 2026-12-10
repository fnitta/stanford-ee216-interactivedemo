# Crystal Lattices in 3D: Bravais Lattice + Basis, Miller Planes, and Atom Densities

**EE 216 Interactive Demo (Extra Credit)**

To run it, open `index.html` in any modern browser. It needs no installation, server or internet connection. All files use relative paths (`index.html`, `style.css`, `lattice.js`, `app.js`).

## Description

Crystal structure is hard to learn from flat textbook figures because it is three-dimensional. This demo lets you build and rotate the cubic crystals from lecture (simple cubic, BCC, FCC, diamond and zincblende) and cut them with any Miller plane. It computes the related densities from the structure, the lattice constant *a* and the chosen plane.

**Inputs you can vary**
- Crystal structure and material (C, Si, Ge, α-Sn, GaP, AlAs, GaAs, InP, InAs, plus metal examples Po, Fe, W, Cu, Al)
- Lattice constant *a* (Å), set from handbook values or freely with a slider
- Number of unit cells shown (1×1×1 to 3×3×3)
- **Basis shift** of the second FCC sublattice, from 0 to (¼,¼,¼)·*a*. This builds Si from two FCC lattices, as in lecture.
- Miller indices (hkl) from −4 to 4, and which parallel plane of that family is shown. You can also enter **axis intercepts**, and the demo runs the lecture procedure (intercepts → reciprocals → whole numbers).
- Dopant concentration N (cm⁻³)
- Display options: color by sublattice/element or by **sharing** (corner/edge/face/interior), bonds, hard spheres, view along [100]/[110]/[111]/[hkl]

**Outputs (with units)**
- Atoms per conventional cell, with the lecture counting method shown (e.g. 8 × ⅛ + 6 × ½ + 4 × 1 = 8)
- Coordination number, nearest-neighbor distance (Å), bond angle, atomic packing fraction
- Cell volume (Å³, cm³), atomic density (cm⁻³), mass density (g/cm³) compared with the handbook value
- For the plane: spacing of identical planes d<sub>hkl</sub> (Å), gaps between atomic layers (Å), atoms on the plane, areal density (cm⁻² and atoms/nm²), angle to {100}, and the axis intercepts drawn on the 3D view
- Host atoms per dopant, dopant fraction (ppm) and mean dopant spacing (nm and units of *a*)
- Comparison charts: planar density of {100}/{110}/{111} for the current crystal, and band gap vs. lattice constant across materials

## Physical trends the demo shows

1. **Si = FCC lattice + 2-atom basis.** As the second FCC sublattice slides by (¼,¼,¼)·*a*, each atom ends up with 4 tetrahedral neighbors at √3·a/4 (2.35 Å in Si), 109.47° apart. This geometry follows from the four sp³ hybrid orbitals of a group-IV atom. In zincblende (GaAs), each FCC sublattice holds one element, so every Ga is bonded only to As.
2. **Diamond is an open structure.** Its packing fraction is 34%, against 74% for FCC, because directional covalent bonding limits each atom to 4 neighbors. The empty channels are visible along [110].
3. **{111} layers come in bilayers.** In Si, neighboring (111) layers are alternately 0.78 Å apart (3 bonds per atom between them) and 2.35 Å apart (1 bond per atom). Breaking 1 bond per atom costs the least energy. This is why Si cleaves on {111}, why KOH etches {111} slowest, and why (100) wafers show 54.74° etch sidewalls (the angle between (100) and (111)). In zincblende each (111) layer holds a single element, so the (111) surfaces are polar.
4. **The densest plane depends on the structure.** It is {111} for FCC, {110} for BCC, and {110} for a single diamond layer.
5. **A larger lattice constant goes with a smaller band gap.** Down column IV (C → Si → Ge → α-Sn), *a* grows from 3.57 to 6.49 Å and E<sub>g</sub> falls from 5.47 to 0 eV, because orbital overlap and bonding–antibonding splitting decrease. This is a trend, not a law. AlAs and GaAs have nearly equal *a* but different gaps, and that lattice match is what makes AlGaAs/GaAs heterostructures possible.
6. **Doping is a tiny perturbation.** 10¹⁶ cm⁻³ in Si is 1 dopant per 5×10⁶ host atoms, with dopants about 46 nm (≈85 *a*) apart.

## Model equations

All positions are fractional coordinates in units of the cubic lattice constant *a*.

| Quantity | Equation |
|---|---|
| Lattice points | **T** = u₁**a**₁ + u₂**a**₂ + u₃**a**₃, with u<sub>i</sub> integers; crystal = lattice + basis |
| Atoms per cell | N<sub>cell</sub> = N<sub>corner</sub>/8 + N<sub>edge</sub>/4 + N<sub>face</sub>/2 + N<sub>interior</sub> |
| Atomic density | n = N<sub>cell</sub> / a³ |
| Mass density | ρ = (Σ<sub>basis</sub> M<sub>i</sub>) / (N<sub>A</sub> a³) |
| Nearest-neighbor distance | SC: a · BCC: √3a/2 · FCC: a/√2 · diamond/zincblende: √3a/4 |
| Packing fraction | APF = N<sub>cell</sub> · (4/3)π r³ / a³, with r = d<sub>NN</sub>/2 |
| Plane through an atom at (x, y, z) | h x + k y + l z = c |
| Spacing of identical planes (h,k,l reduced) | d<sub>hkl</sub> = a / √(h² + k² + l²) |
| Areal density of one atomic layer | σ = N<sub>layer</sub> / (a² √(h² + k² + l²)) |
| Angle between planes (cubic) | cos θ = (h₁h₂ + k₁k₂ + l₁l₂) / (√(h₁²+k₁²+l₁²) √(h₂²+k₂²+l₂²)) |
| Miller indices from intercepts | (hkl) ∝ (1/x<sub>int</sub>, 1/y<sub>int</sub>, 1/z<sub>int</sub>), cleared to the smallest integers |
| Mean dopant spacing | ≈ N<sup>−1/3</sup> |

N<sub>layer</sub> is found by grouping the basis atoms of one conventional cell by frac(h x + k y + l z). Each group is one distinct atomic layer of the family. The layers repeat with period d<sub>hkl</sub>, so a layer holds N<sub>layer</sub>/a³ × d<sub>hkl</sub> atoms per unit area.

## Assumptions

- The crystal is perfect and infinite: no vacancies, dislocations, thermal vibration, surface relaxation or reconstruction.
- Only cubic lattices are modeled (SC, BCC, FCC, diamond, zincblende). Wurtzite and hexagonal crystals are not included.
- Atoms are points. For the packing fraction they are hard spheres that touch along the nearest-neighbor direction.
- Lattice constants, band gaps and handbook densities are 300 K tabulated values. Band gaps are **not** computed by the model. They are plotted only to show the trend.
- The basis-shift slider is a teaching construction. Real Si does not form by sliding lattices.
- Mean dopant spacing assumes uniformly, randomly placed dopants.

## Check against hand calculations and known results

**Silicon, a = 5.431 Å (handbook value, Sze & Ng)**

| Quantity | Hand calculation | Demo output | Known value |
|---|---|---|---|
| Atoms per cell | 8 × ⅛ + 6 × ½ + 4 × 1 = 8 | 8 | 8 |
| Atomic density | 8 / (5.431×10⁻⁸ cm)³ = 8 / 1.602×10⁻²² cm³ = 4.99×10²² cm⁻³ | 4.99×10²² cm⁻³ | 5.0×10²² cm⁻³ |
| Mass density | 4.99×10²² × 28.086 / 6.022×10²³ = 2.329 g/cm³ | 2.329 g/cm³ | 2.329 g/cm³ |
| Nearest-neighbor distance | √3 × 5.431 / 4 = 2.352 Å | 2.352 Å | 2.35 Å (Si–Si bond) |
| (100) planar density | 2 / a² = 2 / (5.431×10⁻⁸)² = 6.78×10¹⁴ cm⁻² | 6.78×10¹⁴ cm⁻² | 6.78×10¹⁴ cm⁻² |
| (110) planar density | 4 / (√2 a²) = 9.59×10¹⁴ cm⁻² | 9.59×10¹⁴ cm⁻² | 9.59×10¹⁴ cm⁻² |
| (111) planar density (one layer) | 4 / (√3 a²) = 7.83×10¹⁴ cm⁻² | 7.83×10¹⁴ cm⁻² | 7.83×10¹⁴ cm⁻² |
| Angle (100)–(111) | cos⁻¹(1/√3) = 54.74° | 54.74° | 54.7° KOH sidewall |
| Packing fraction | 8 × (4/3)π (√3/8)³ = √3π/16 = 0.340 | 0.340 | 0.34 |

Packing fractions for SC, BCC and FCC (0.524, 0.680, 0.740) match the textbook values π/6, √3π/8 and √2π/6. The computed mass density is within 1% of the handbook value for all 14 materials (see the "Material data table" in the demo).

## Sources

1. J. A. del Alamo, *Integrated Microelectronic Devices: Physics and Modeling*, Pearson, 2017.
2. EE 216 lecture notes, 9/22/26, "Introduction and Crystal Structures" (Bravais lattice, basis, unit cell, atom counting, Miller indices).
3. S. M. Sze and K. K. Ng, *Physics of Semiconductor Devices*, 3rd ed., Wiley, 2007. Appendices (lattice constants, band gaps, densities).
4. C. Kittel, *Introduction to Solid State Physics*, 8th ed., Wiley, 2005. Ch. 1 (packing fractions, metal lattice constants).
5. Ioffe Physico-Technical Institute, "NSM Archive — Physical Properties of Semiconductors," https://www.ioffe.ru/SVA/NSM/Semicond/
6. B. Van Zeghbroeck, *Principles of Semiconductor Devices*, http://truenano.com/PSD20 (crystal structure and Miller indices).

## Use of an LLM

I used **Claude Code (Anthropic, Claude Opus 5.5)** to help write and debug the HTML/JavaScript code: the 3D canvas renderer, the plane-clipping geometry, the charts and the page layout. It also helped draft the explanation text and this README. I checked the physics myself against the hand calculations above, and I confirmed the demo runs offline in a browser.
