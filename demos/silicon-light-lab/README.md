# Silicon Light Lab — Optical Absorption and Rear-Mirror Light Trapping
EE 216 Interactive Demo Extra Credit

## Description and use
Open `index.html` in any modern browser after extracting the ZIP. No installation, server, internet connection or API key is required. The demo teaches the Beer–Lambert absorption law and how optical path length affects absorption in silicon, based on EE 216 HW3 Problem 4.

Select a wavelength (500, 800 or 1100 nm), change the wafer thickness (1–20,000 µm), rear reflectivity (0–100%), incident photon flux (10^12–10^19 photons/cm²/s), and depth probe (0–100% of thickness). The optical budget, flux and generation profiles, and three-wavelength thickness sweep update immediately. Use the guided experiment buttons to compare a 200 µm wafer with and without a mirror, a thin wafer, and a wafer one absorption length thick. The log profile scale reveals weak tails; values below its display floor are omitted from the plot only, not from calculations.

**Physical trend:** Shorter-wavelength light at the specified wavelengths has a larger absorption coefficient and is absorbed nearer the front. Near-band-edge light has a longer absorption length and can escape a thin wafer. A rear mirror returns surviving light through the wafer, increasing absorption and generation. A mirror makes little difference if nearly all light has already been absorbed before reaching it. Increasing incident flux increases the absolute generation rate linearly but does not change the absorbed fraction in this model.

## Model equations
Let x be depth from the illuminated front, d the thickness (both in cm; 1 µm = 10^-4 cm), α the absorption coefficient (cm^-1), Φ₀ the incident photon flux (photons/cm²/s), and R the rear intensity reflectivity (dimensionless, 0 ≤ R ≤ 1).

- Forward photon flux: Φ₊(x) = Φ₀ exp(−αx).
- Reflected photon flux magnitude: Φ₋(x) = RΦ₀ exp[−α(2d − x)]. At x = d, Φ₋(d) = RΦ₊(d).
- Single-pass transmission factor: T = exp(−αd).
- Total fraction absorbed in silicon: A = (1 − T)(1 + RT). The first pass absorbs 1 − T; the return pass absorbs RT(1 − T).
- Rear loss fraction: Lrear = (1 − R)T. Front escape fraction: Lfront = RT². Thus A + Lrear + Lfront = 1.
- For R = 0: A = 1 − exp(−αd). For R = 1: A = 1 − exp(−2αd).
- Absorption length: Labs = 1/α (at that distance the forward flux is 1/e of the incident flux).
- Thickness for 95% absorption: solve RT² + (1 − R)T = 0.05. The stable positive root is T = 0.1 / [(1 − R) + sqrt((1 − R)² + 0.2R)]. Then d95 = −ln(T)/α. This includes R = 0 and R = 1 without special cases.
- Local optical generation rate: G(x) = α[Φ₊(x) + Φ₋(x)] (electron–hole pairs/cm³/s). Each absorbed photon produces one pair.
- Average generation rate: Gavg = Φ₀ A/d (pairs/cm³/s), obtained by integrating G(x) over the wafer and dividing by d.

Course-provided approximate absorption coefficients (used directly; no interpolation):

| Wavelength (nm) | α (cm^-1) | Absorption length (µm) |
|---|---:|---:|
| 500 | 10,000 | 1 |
| 800 | 1,000 | 10 |
| 1100 | 4 | 2,500 |

## Assumptions and limitations
Uniform silicon near room temperature, monochromatic light at normal incidence, constant α independent of flux and depth, no front reflection in either direction, one possible rear reflection (no further bounces), no scattering or coherent interference, and unity pair generation per absorbed photon. The unreflected rear light is lost from silicon (it may be transmitted or absorbed outside the silicon). Photon fluxes are directional magnitudes; their sum is used for generation, not as net photon flow. The model calculates optical absorption and generation only, not recombination, collection, current or solar-cell efficiency. Real optical coefficients vary with temperature and wavelength; the three α values are the approximations supplied in HW3, not a general optical database. The wafer drawing is schematic, not to scale.

## Hand calculation / verification
HW3 Problem 4(iv), λ = 1100 nm, α = 4 cm^-1, d = 200 µm = 0.0200 cm, R = 1:

αd = 4 × 0.0200 = 0.08.

No mirror: A = 1 − exp(−0.08) = 0.07688365 = 7.688365%.

Perfect mirror: A = 1 − exp(−0.16) = 0.14785621 = 14.785621%.

Gain = 14.785621 − 7.688365 = 7.097256 percentage points.

Absorption length = 1/4 cm = 2,500 µm.

For 95% absorption with R = 1, d95 = ln(20)/(2 × 4) cm = 0.37446653 cm = 3,744.67 µm. Without a mirror, d95 = 7,489.33 µm.

At Φ₀ = 10^17 photons/cm²/s and x = 100 µm = 0.01 cm:
G = 4 × 10^17 [exp(−0.04) + exp(−0.12)] = 7.39084 × 10^17 pairs/cm³/s (rounded).
Gavg = 10^17 × 0.14785621 / 0.0200 = 7.39281 × 10^17 pairs/cm³/s.

The demo displays 7.688% without a mirror, 14.786% with the mirror, a 7.097 pp gain, 2,500 µm absorption length, 3,744.67 µm thickness for 95% absorption, and generation values rounded to 7.39e17. For the same 200 µm wafer, 800 nm and 500 nm are both essentially fully absorbed with a perfect mirror (A = 1 − exp(−40) and 1 − exp(−400), respectively).

Browser and numerical checks: all controls and presets were exercised in Chromium with networking disabled, using the HTML content because the test environment blocks file:// navigation. 1,515 parameter combinations passed photon conservation, mirror monotonicity, rear reflection boundary conditions, integrated absorption and the 95% thickness equation. Desktop and mobile layouts were checked.

## Sources
1. EE 216 HW3, Problem 4, course handout (2026): absorption coefficients, absorption length, 95% absorption thickness, and ideal rear-mirror example.
2. PV Education, *Absorption Depth*: https://www.beta.pvcdrom.org/pvcdrom/pn-junctions/absorption-depth.html — inverse relation between absorption depth and coefficient and wavelength-dependent penetration.
3. PV Education, *Generation Rate*: https://www.beta.pvcdrom.org/pvcdrom/pn-junctions/generation-rate.html — optical generation from absorption.
4. PV Education, *Material Thickness*: https://www.beta.pvcdrom.org/pvcdrom/design-of-silicon-cells/material-thickness.html — absorption and optical path length.

## LLM disclosure
OpenAI ChatGPT (GPT-6.2) helped select the topic from HW3, derive and review the model, write the HTML/CSS/JavaScript, prepare the README, and test numerical results and browser interactions. The course-provided absorption coefficients were retained.
