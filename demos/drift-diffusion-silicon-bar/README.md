# Drift vs. Diffusion in a Nonuniformly Doped Bar

EE 216 Extra Credit · Albert Wang

## What it is

When I was studying band diagrams, I kept getting stuck on one question: if the bands bend in thermal equilibrium, are the drift and diffusion currents zero, or are they nonzero and just canceling? I built this demo to see the answer directly.

You pick a doping type and profile (uniform, linear, exponential, or a smooth step), the bar length, a mobility model, and an applied voltage. The demo plots:

- the band diagram (E_c, E_v, E_i, E_F)
- n, p, and the doping profile
- the field, the potential, and the charge density
- all four current components: electron drift, electron diffusion, hole drift, hole diffusion

A probe slider shows the current breakdown at any point, and you can pin one case as a dashed reference to compare against another.

**What to look for:**
- **Uniform doping, V = 0:** everything is zero.
- **Graded doping, V = 0:** all four components are nonzero, but drift cancels diffusion for each carrier separately, so J_e = J_h = 0. The bands bend while E_F stays flat.
- **Add a voltage:** E_F tilts and current flows. On a graded bar, the total current stays constant along x while the split between drift and diffusion changes.

To run it, open `index.html` in any browser. No install or internet needed.

## Model

Every equation is from del Alamo (JDA) Ch. 4 and the EE 216 drift and diffusion lectures:

- Quasi-neutral: majority carriers ≈ N(x), minority = n_i²/majority (JDA §4.5)
- Drift: J = qμn𝓔. Diffusion: J_e = qD_e dn/dx, J_h = −qD_h dp/dx. Einstein: D/μ = kT/q (JDA 4.21–4.22, 4.38–4.41)
- Built-in field in equilibrium: 𝓔 = −(kT/q)(1/n)(dn/dx) (JDA 4.55–4.56)
- Current from the quasi-Fermi level: J = μn dE_F/dx (JDA 4.95–4.96)
- Gauss's law for ρ: d𝓔/dx = ρ/ε (JDA 4.50)
- Optional doping-dependent mobility (JDA Eq. E.5)

With bias, I assume ohmic contacts and no generation or recombination, so J is constant and J = −V / ∫dx/σ(x). Setting V = 0 gives thermal equilibrium.

## Assumptions

- Si at 300 K, n_i = 1e10 cm⁻³, nondegenerate, fully ionized, one dopant type at a time
- Quasi-neutral and low-field. The demo flags when either assumption breaks down (Debye length, JDA 4.68/4.77; velocity saturation, JDA 4.14).
- No minority-carrier injection under bias, so E_Fe = E_Fh

## Hand checks

1. **Linear p-type, 1e16 → 1e17 cm⁻³ over 10 µm, V = 0:**
   𝓔(0) = 0.0259 × 9e19 / 1e16 = 233.1 V/cm, and 𝓔(10 µm) = 23.3 V/cm.
   Hole diffusion = −179.2 A/cm², exactly canceled by hole drift.
   The demo matches all three.
2. **Uniform n-type, 1e16 cm⁻³, 10 µm, V = 0.1 V:**
   J = σV/L = 229.1 A/cm², all drift.
   The demo gives 229.09.

## AI use

I used Claude (Anthropic) to write the HTML/JS and the plotting code from my spec. I chose the concept, the inputs and outputs, and kept it to course and textbook equations. I checked the physics against the hand calculations above and tested all the controls myself.

## Sources

- J. A. del Alamo, *Integrated Microelectronic Devices*, Ch. 4 and App. E
- EE 216 lecture notes: Drift (10/13), Diffusion I and II (10/20, 10/22)
