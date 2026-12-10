# MOS Capacitor C–V

By Annabelle Jayadinata

This demo shows how a MOS capacitor's capacitance changes with gate voltage across accumulation, depletion, and inversion. It plots the three standard measurements on the same axes: low frequency (quasi-static), high frequency with a slow DC sweep, and deep depletion (fast DC sweep). Change the substrate type, doping, oxide thickness, gate work function, and fixed oxide charge. Use **Hold as reference** to overlay a second device for comparison. Four views share the same inputs: **C–V**, **surface potential φ_s(V_G)**, **inversion charge** (log scale, compared with the lecture's C_ox(V_G − V_T)), and the **silicon band diagram** at a probe gate voltage that you set with a slider or by clicking the plot.

## Run

Open `index.html` in any modern browser. Every file the demo needs is in this folder and is loaded by relative path. There is no installation, build step, server, or API key. Add `?embed=1` to the URL to hide the page heading for embedding.

Files:

```text
index.html               page layout
assets/model.js          physics (pure functions, also loadable in Node)
assets/demo.js           controls, readouts, plot modes, CSV export
assets/plot.js           small SVG plotting routine (no external libraries)
assets/description.js    on-page writeup
assets/styles.css        styles
tests/model_check.js     prints the model's values for the check below (node tests/model_check.js)
tests/hand_check.py      independent hand calculation of the same values (python3 tests/hand_check.py)
```

## What to look for, and why

- **Accumulation (V_G < V_FB, p-type):** C → C_ox. Majority holes collect in a thin sheet (about √2·L_D) at the oxide, so the device acts like a parallel-plate capacitor.
- **Depletion:** C falls. The AC charge moves to the edge of a depletion layer of width x_d, adding ε_s/x_d in series with C_ox.
- **Inversion: the three curves split.**
  - *Low frequency:* minority carriers are generated fast enough to follow the AC signal, so the inversion layer screens the depletion region and C returns to C_ox.
  - *High frequency:* the inversion charge cannot follow the AC signal. x_d is pinned near x_d,max = √(4ε_s φ_f / qN), so C sits flat at C_min.
  - *Deep depletion:* the sweep is too fast to form an inversion layer, so x_d keeps growing and C drops below C_min.
- **Doping:** heavier N gives a thinner x_d,max, so C_min/C_ox is higher, and a larger depletion charge, so V_T is higher.
- **Oxide thickness:** a thinner oxide gives a larger C_ox. V_T moves toward V_FB and the dip gets deeper.
- **Gate metal and fixed charge:** these shift the whole curve sideways without changing its shape. ΔV_FB = ΔΦ_M/q − qN_f/C_ox.
- **Surface potential:** φ_s tracks V_G until about 2φ_f, then pins. Each extra kT/q of band bending multiplies the inversion charge by e, so additional gate voltage drops across the oxide instead. In deep depletion, φ_s keeps rising.
- **n-type body (PMOS):** the mirror image, with accumulation at positive V_G and V_T < V_FB.

## Model equations

Constants (Si, 300 K): q = 1.602176634×10⁻¹⁹ C, kT/q = 0.025852 V, n_i = 10¹⁰ cm⁻³, χ = 4.05 eV, E_G = 1.12 eV (E_i at midgap), ε_s = 11.7ε₀, ε_ox = 3.9ε₀, ε₀ = 8.8541878128×10⁻¹⁴ F/cm. Gate work functions: n⁺ poly 4.05 eV, Al 4.10 eV, TiN 4.60 eV, p⁺ poly 5.17 eV.

```text
C_ox  = ε_ox / x_ox
φ_f   = (kT/q) ln(N / n_i)                        (magnitude)
Φ_S   = χ + E_G/2 + φ_f   (p-type)   or   χ + E_G/2 − φ_f   (n-type)
V_FB  = (Φ_M − Φ_S)/q − q N_f / C_ox
V_T   = V_FB ± [ 2φ_f + sqrt(4 ε_s q N φ_f) / C_ox ]     (+ p-type, − n-type; lecture formula)
L_D   = sqrt(ε_s kT / (q² N))
```

Exact charge (Poisson–Boltzmann, p-type body, band bending ψ, β = q/kT, r = n₀/p₀ = n_i²/N²):

```text
F(ψ)²   = (e^(−βψ) + βψ − 1) + r (e^(βψ) − βψ − 1)
|Q_s|   = √2 (ε_s kT/q) / L_D · F(ψ)
V_G     = V_FB + ψ + sgn(ψ) |Q_s| / C_ox            (solved for ψ by bisection)

C_s,LF  = ε_s/(√2 L_D) · |(1 − e^(−βψ)) + r (e^(βψ) − 1)| / F(ψ)        (→ ε_s/L_D at ψ = 0)
C_s,maj = ε_s/(√2 L_D) · |1 − e^(−βψ)| / sqrt(e^(−βψ) + βψ − 1)
C       = (1/C_ox + 1/C_s)^(−1)
```

- **Low frequency:** ψ from the full F, with C_s,LF.
- **High frequency, slow sweep:** ψ from the full F (the inversion layer exists at DC), but only majority carriers respond to the AC signal, so C_s = C_s,maj(ψ).
- **Deep depletion:** the minority term is dropped from both the DC charge (F → F_maj) and the AC response.
- **Inversion sheet charge:** |Q_inv| = |Q_s(ψ)| − Q_maj(ψ).
- **Band diagram:** depth follows from x(ψ) = ∫ dψ / E(ψ) with E = √2 (kT/q)/L_D · F(ψ), integrated numerically; the tail decays as e^(−x/L_D).
- **n-type body:** solved as the mirror image, φ_s = −ψ and V_G − V_FB → −(V_G − V_FB).

## Assumptions

- One-dimensional, uniform doping, full ionization, nondegenerate (Boltzmann) statistics, 300 K.
- No interface traps (D_it = 0), no oxide leakage, no poly-gate depletion, no quantum confinement in the accumulation or inversion layers.
- Fixed charge N_f is a sheet at the Si/SiO₂ interface, so it has the full effect on V_FB.
- High-frequency curve: the inversion charge is frozen at its DC value and only majority carriers at the depletion edge respond. This is the standard depletion-edge approximation; it ignores the small correction from the inversion-layer response of a full small-signal solution.
- Deep depletion assumes no nearby source of minority carriers, such as an adjacent n⁺ region (in a MOSFET, the source and drain supply them, so the C–V looks like LF).
- The readout V_T uses the lecture's depletion-approximation formula. The exact model reaches φ_s = 2φ_f at nearly the same voltage for these parameters.
- Accuracy drops for x_ox ≲ 2 nm or very strong accumulation and inversion, where quantum and degeneracy effects matter.

## Sources

- EE 216 lecture notes, "261117 – MOS capacitors.pdf", pp. 5–15: regimes, V_FB, V_T, C–V by region, LF / HF / deep depletion, fixed-charge shift.
- EE 216 lecture notes, "261119 – Long Channel Mosfets.pdf", pp. 2–7: C–V review, Q_inv ≈ −C_ox(V_G − V_T).
- J. A. del Alamo, *Integrated Microelectronic Devices*, Ch. 8 (course text).
- S. M. Sze and K. K. Ng, *Physics of Semiconductor Devices*, 3rd ed., Ch. 4: exact surface-charge function F(ψ).

## Verified check

Case: p-Si, N_A = 10¹⁷ cm⁻³, x_ox = 10 nm, n⁺ poly gate (Φ_M = 4.05 eV), N_f = 0. The hand calculation is in `tests/hand_check.py`; it shares no code with the demo. The demo values come from `tests/model_check.js` and the on-screen readouts.

| Quantity | Hand calculation | Demo |
|---|---|---|
| C_ox = 3.9ε₀ / 10 nm | 345.31 nF/cm² | 345.31 nF/cm² |
| φ_f = 0.025852 · ln(10⁷) | 0.41669 V | 0.41669 V |
| Φ_S = 4.05 + 0.56 + 0.4167 | 5.0267 eV | — |
| V_FB = 4.05 − 5.0267 | −0.9767 V | −0.97669 V |
| x_d,max = √(4ε_s φ_f / qN_A) | 103.81 nm | 103.81 nm |
| V_T = −0.9767 + 0.8334 + 0.4817 | 0.3383 V | 0.33835 V |
| C_FB/C_ox = 1/(1 + C_ox L_D/ε_s), L_D = 12.93 nm | 0.6988 | 0.6988 (model at V_G = V_FB) |
| HF C_min/C_ox (depletion approx.) | 0.2242 | 0.2107 (exact model, 2 V above V_T) |
| ΔV_FB for N_f = 5×10¹¹ cm⁻² | −0.2320 V | −0.232 V |

- **ΔV_FB from fixed charge:** the lecture example (x_ox = 10 nm, Q_f = 5×10¹¹ cm⁻²) quotes ΔV_FB ≈ −0.2 V, consistent with the −0.232 V above.
- **Why HF C_min is about 6 % lower than the depletion approximation:** the exact model includes the kT/q tail at the depletion edge, and φ_s sits about 0.1 V above 2φ_f in strong inversion.
- **Inversion charge 1 V above V_T:** the model gives 1.79×10¹² cm⁻² versus C_ox(1 V)/q = 2.16×10¹² cm⁻² from the lecture formula. The difference is the same φ_s creep past 2φ_f, which adds depletion charge.
- **Known limits:**
  - LF and HF curves both approach C_ox in accumulation; at V_FB − 2 V the demo shows C/C_ox = 0.973.
  - The n-type body with a p⁺ poly gate reproduces the p-type results with every voltage sign flipped (V_FB = +0.9767 V, V_T = −0.3383 V).

## LLM use

I used Claude (Anthropic, Claude Opus 5.5) to help implement the code, based on the EE 216 lecture notes. I checked the physics against the lecture formulas and checked the numbers with the independent hand calculation above. I tested the demo in a browser: every control, preset, and plot mode, the reference overlay, and the CSV export.
