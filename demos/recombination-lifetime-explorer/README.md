# Recombination Lifetime Explorer: radiative vs Auger vs SRH

EE 216 Interactive Demo (extra credit). Author: Bahaa

## Description

The demo shows which recombination process limits the lifetime of excess carriers in a uniform piece of Si or GaAs, and why. You set the material, doping, light level (injection), trap population and temperature. The demo then computes the radiative, Auger and Shockley–Read–Hall (SRH) lifetimes and the total lifetime. It shows how they change with doping, with injection level and with trap energy, and how the excess carriers decay after the light is switched off. It covers Lectures 4–5 (Recombination) and HW3.

**To run:** open `index.html` in any modern browser. It is one self-contained file with no libraries, no server, no internet connection and no API key.

## Inputs (all labelled with units in the demo)

| Input | Range | Unit |
|---|---|---|
| Material | Si (indirect gap) or GaAs (direct gap) | — |
| Doping type and density N_D or N_A | n or p, 10¹³–10²⁰ | cm⁻³ |
| Excess carriers Δn = Δp (injection level) | 10⁸–10¹⁹ | cm⁻³ |
| Trap density N_T | 10⁸–10¹⁶ | cm⁻³ |
| Trap level E_T − E_i | ±(E_G/2 − 0.02) | eV |
| Capture cross-section σ (electrons = holes) | 10⁻¹⁷–10⁻¹³ | cm² |
| Temperature T | 200–500 | K |

Each value can be dragged on a slider or typed exactly (e.g. `5e15`). An **Examples** menu loads ready-made cases, including the two hand-check cases below.

## Outputs

The page is deliberately minimal: one result, one chart at a time.

- **Result:** the total lifetime τ_eff (large), which mechanism limits it and its share of the recombination rate, the three individual lifetimes (radiative, Auger, SRH), and one sentence explaining why that mechanism wins. A muted line gives the injection regime, n₀, p₀, n_i and the light needed to hold the chosen Δn (G_L = Δn/τ_eff).
- **Chart (four tabs):**
  - lifetime vs doping;
  - lifetime vs injection level (high injection shaded);
  - lifetime vs trap level E_T − E_i, with dotted lines where τ_SRH doubles;
  - decay of Δn after the light is switched off, against a single low-injection exponential.
- **Caption:** each tab has a short "Look for" and "Why".
- **Details:** hovering shows every curve's value at that point. Equations, parameters, assumptions, sources and a data table are in a collapsed section at the bottom. Light and dark themes follow the system setting.

## Physical trends to look for

1. **Doping (Si):** at low doping τ is set by SRH and is flat. In low injection each trap only has to catch a minority carrier, so τ_SRH ≈ 1/(σ v_th N_T) does not depend on N. Auger needs two majority carriers plus the minority carrier, so τ_Aug = 1/(C N²) falls 2 decades per decade. It overtakes SRH at ≈1.4×10¹⁷ cm⁻³ for N_T = 10¹² cm⁻³.
2. **Direct vs indirect gap:** in GaAs, B is ~6×10⁴ times larger than in Si because no phonon is needed. Radiative recombination dominates and τ drops from tens of µs to tens of ns. This is why LEDs and lasers use direct-gap materials.
3. **Injection:** every lifetime is flat in low injection. Above Δn ≈ N:
   - τ_rad ∝ 1/Δn and τ_Aug ≈ 1/(2CΔn²);
   - τ_SRH *rises* to τ_n0 + τ_p0, because the trap must now wait for both an electron capture and a hole capture.
4. **Trap energy:** midgap traps are the most effective. Beyond the dotted lines, a trapped carrier is more likely to be re-emitted to its band than to recombine, so τ_SRH rises exponentially. For p-type in low injection the upper line is HW3 Problem 2's level, where electron emission equals hole capture. The lower line sits at E_F.
5. **Decay:** in low injection Δn(t) = Δn(0)e^(−t/τ), a straight line on a log axis. Starting in high injection, the decay is not a single exponential. It drops fast (Auger), then slowly (SRH at τ_n0 + τ_p0), and finally follows the low-injection slope.
6. **Temperature:**
   - n₁ and p₁ ∝ n_i grow exponentially with T, so off-midgap traps become less effective.
   - Capture only speeds up as v_th ∝ √T.
   - Near the intrinsic limit, neither carrier is the minority, so even midgap traps move toward τ_n0 + τ_p0.

## Model equations

Equilibrium carriers (full ionisation, Boltzmann statistics). For n-type:

    n₀ = N_D/2 + √[(N_D/2)² + n_i²],   p₀ = n_i²/n₀

Swap n↔p and N_D→N_A for p-type. Under steady light, n = n₀ + Δn and p = p₀ + Δp, with Δn = Δp. For all three mechanisms the driving force is

    np − n_i² = Δn (n₀ + p₀ + Δn)

**Radiative:**

    U_rad = B (np − n_i²)
    τ_rad = 1 / [B (n₀ + p₀ + Δn)]      (low injection: 1/(B N))

**Auger** (eeh: C n²p, hhe: C p²n, same C for both, as in lecture):

    U_Aug = C (n + p)(np − n_i²)
    τ_Aug = 1 / [C (n + p)(n₀ + p₀ + Δn)]      (low injection: 1/(C N²))

**SRH:**

    U_SRH = (np − n_i²) / [τ_p0 (n + n₁) + τ_n0 (p + p₁)]
    τ_n0 = 1/(σ v_th,e N_T),   τ_p0 = 1/(σ v_th,h N_T)
    n₁ = n_i e^((E_T−E_i)/k_BT),   p₁ = n_i e^((E_i−E_T)/k_BT)

When v_th,e = v_th,h this reduces exactly to the lecture form

    U = σ v_th N_T (np − n_i²) / [n + p + 2 n_i cosh((E_T − E_i)/k_BT)]

**Total:**

    1/τ_eff = 1/τ_rad + 1/τ_Aug + 1/τ_SRH,   τ_i = Δn/U_i,   G_L = Δn/τ_eff (steady state)

**Trap levels where τ_SRH reaches twice its midgap value:**

    E_T − E_i = +k_BT ln[(n + p·v_th,h/v_th,e)/n_i]   and   −k_BT ln[(p + n·v_th,e/v_th,h)/n_i]

**Decay after light off:**

    dΔn/dt = −U_rad − U_Aug − U_SRH

This is solved with 4th-order Runge–Kutta in y = ln Δn, with step ≤ 2% of the local τ_eff.

**Temperature dependence:**

    ½ m* v_th² = (3/2) k_BT
    Si:   E_G(T) = 1.17 − 3.83×10⁻⁴ T²/(T + 453) eV,   n_i = 5.7×10¹⁵ T^(3/2) e^(−E_G/2k_BT) cm⁻³
    GaAs: E_G(T) = 1.519 − 5.405×10⁻⁴ T²/(T + 204) eV,   n_i = √(N_C N_V) e^(−E_G/2k_BT),
          N_C = 4.7×10¹⁷ and N_V = 9.0×10¹⁸ cm⁻³ at 300 K (∝ T^(3/2))

## Parameters

| | Si | GaAs |
|---|---|---|
| B (k_rad) | 5×10⁻¹⁵ cm³/s (lecture L4) | 3×10⁻¹⁰ cm³/s (lecture L4) |
| C (Auger) | 1×10⁻³⁰ cm⁶/s (lecture L4/L5) | 2×10⁻³⁰ cm⁶/s (lecture L4/L5) |
| v_th at 300 K | e⁻ 2.0×10⁷, h⁺ 1.68×10⁷ cm/s (L5, HW3 solution) → m* = 0.341, 0.483 m₀ | e⁻ 4.5×10⁷, h⁺ 1.65×10⁷ cm/s from m* = 0.067, ≈0.5 m₀ |
| n_i at 300 K | 1.07×10¹⁰ cm⁻³ | 2.3×10⁶ cm⁻³ |

## Assumptions and limitations

- **Sample:** uniform, with no diffusion and no surface recombination (the course's surface-recombination demo covers that).
- **Carriers:** Δn = Δp (charge neutrality). N_T is small enough that charge stored in traps is negligible.
- **Traps:** one trap level, with equal electron and hole capture cross-sections σ (as in lecture). Different v_th for electrons and holes is kept.
- **Statistics:** full dopant ionisation and Boltzmann statistics. Degeneracy and band-gap narrowing are ignored, so results above ~10¹⁹ cm⁻³ are qualitative only.
- **Coefficients:** B and C are held at their 300 K values, and there is no photon recycling.
- **Data sources:** del Alamo's k_rad for Si is 2×10⁻¹⁵ cm³/s, the value the HW3 solution uses. This demo uses the lecture value 5×10⁻¹⁵ cm³/s. In Si this only matters when the sample is extremely clean.

## Check against hand calculations

**Check 1: lifetimes (Examples → "Check: README hand calculation").** p-Si, N_A = 10¹⁷ cm⁻³, Δn = 10¹³ cm⁻³ (low injection), N_T = 10¹² cm⁻³, σ = 10⁻¹⁵ cm², E_T = E_i, T = 300 K.

| | Hand calculation | Demo |
|---|---|---|
| τ_rad = 1/(B N_A) | 1/(5×10⁻¹⁵ · 10¹⁷) = **2.00 ms** | 2.00 ms |
| τ_Aug = 1/(C N_A²) | 1/(10⁻³⁰ · 10³⁴) = **100 µs** | 100 µs |
| τ_SRH = τ_n0 = 1/(σ v_th,e N_T) | 1/(10⁻¹⁵ · 2×10⁷ · 10¹²) = **50.0 µs** | 50.0 µs |
| τ_eff | 1/(500 + 10 000 + 20 000 s⁻¹) = **32.8 µs** | 32.8 µs |

**Check 2: HW3 Problem 2 (trap level where emission = recombination).** p-Si, N_A = 5×10¹⁵ cm⁻³, 300 K (Examples → "Check: HW3 Problem 2 trap level"):

    E_T − E_i = k_BT ln[N_A v_th,h / (n_i v_th,e)]
              = 0.02585 × ln[5×10¹⁵ × 1.68×10⁷ / (1.068×10¹⁰ × 2.0×10⁷)]
              = 0.333 eV

On the Trap level tab the demo's upper dotted line is labelled +0.333 eV. With E_T set there, τ_SRH = 99.9 µs, exactly twice the midgap value of 50.0 µs. The HW3 solution quotes 0.336 eV. Evaluating its expression with its own inputs (k_BT = 25.59 meV, n_i = 1.07×10¹⁰) gives 0.330 eV, so all three agree to within 1–2%.

**Check 3: low-injection decay (HW3 Problem 1).** For n-Si, N_D = 5×10¹⁶ cm⁻³, starting at Δn = 10¹² cm⁻³, the numerical solution gives Δn(t)/Δn(0) = 0.082085. The analytic e^(−t/τ_eff) gives 0.082085 at the same t, an agreement to 5 significant figures.

## Sources

- EE 216 lecture notes:
  - L3 Carriers (n_i(T), E_G(T))
  - L4 Recombination (rate balance, k_rad values, direct vs indirect)
  - L5 Recombination 2 (Auger coefficients, SRH four processes, v_th ≈ 2×10⁷ cm/s, σ ≈ 10⁻¹⁵ cm²)
  - L6 Surfaces & thermal motion (½m*v_th² = 3/2 k_BT)
- EE 216 HW3 and solutions (Problems 1–3; v_th,h = 1.68×10⁷ cm/s).
- J. A. del Alamo, *Integrated Microelectronic Devices: Physics and Modeling*, Pearson, 2017, ch. 3 (SRH with separate τ_n0, τ_p0).
- S. M. Sze and K. K. Ng, *Physics of Semiconductor Devices*, 3rd ed., Wiley, 2007 (GaAs N_C, N_V, effective masses, E_G(T) parameters).

## Use of an LLM

I used Claude (Anthropic) to write the HTML/JavaScript and to draft this README from my lecture notes and homework. I checked the equations against the L4–L5 notes and HW3. I verified the numbers with the hand calculations above, and I tested that the page runs offline in a browser.
