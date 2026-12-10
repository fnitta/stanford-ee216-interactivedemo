# MOS Capacitor Explorer: band diagrams, charge and C–V

**EE 216 interactive demo extra credit. Author: Ziyu Feng**

Open `index.html` in any modern browser (Chrome, Firefox, Safari, Edge). It is a single self-contained file: no installation, server, internet connection or API key is needed.

## Description

The demo teaches how the gate voltage of a metal–oxide–semiconductor capacitor sets its operating regime: accumulation, flat band, depletion, weak inversion and strong inversion. Drag the gate-voltage slider at the top, and four linked views update together:

1. **Energy band diagram** (metal | oxide | silicon), drawn like the lecture's regime figure. It shows E_C, E_i, E_F and E_V in the silicon, the metal Fermi level shifted by qV_G, the tilted oxide (tilt = qφ_ox), the band bending qφ_s, the depletion width x_d, and electrons or holes piling up at the surface.
2. **Charge diagram**: the gate sheet charge, the accumulation or inversion sheet, the block of ionized dopants of width x_d, and any oxide or interface charge.
3. **C–V curve** with the present bias marked. It shows the curve at a chosen AC frequency, the low-frequency (quasi-static), high-frequency and deep-depletion limits, an optional family of curves from 1 Hz to 1 MHz, and an "ideal" reference curve with no oxide or interface charge.
4. **Small-signal equivalent circuit** (C_ox in series with C_acc or C_d, C_inv and C_it), with the live value of each branch.

A text panel explains what is happening at the current bias, with live numbers, and a table lists φ_s, φ_ox, V_FB, V_T, x_d, the surface carrier densities, each charge and each capacitance. A "Things to try" section sets up eight guided experiments, each stating what to look for and why it happens.

### Inputs (with units)

| Input | Range |
|---|---|
| Gate voltage V_G (V) | auto range around V_FB and V_T |
| Substrate type | p-type (NMOS) or n-type (PMOS) |
| Doping N_A or N_D (cm⁻³) | 10¹⁴ to 10¹⁸ |
| Gate dielectric | SiO₂ (κ = 3.9) or HfO₂ (κ ≈ 20) |
| Dielectric thickness x_ox (nm) | 1 to 100 |
| Gate work function Φ_M (eV) | 3.8 to 5.6; presets Al 4.10, n⁺ poly 4.05, p⁺ poly 5.17 |
| Fixed oxide charge Q_f/q (cm⁻²) | −10¹² to +10¹² |
| Interface-trap density D_it (cm⁻² eV⁻¹) | 0 to 2×10¹², acceptor-like or donor-like |
| AC test frequency f (Hz) | 1 Hz to 10 MHz |
| Inversion-layer response time τ_R (s) | 10 µs to 10 s |
| DC sweep speed | slow (equilibrium) or fast (deep depletion) |

C–V data can be exported as CSV.

### The physical trend to look for

As V_G increases (p-type body), the bands go from bending up (holes accumulate, C ≈ C_ox), to flat at V_FB, to bending down as holes are pushed away. In depletion, x_d grows and C falls, because C_d = ε_s/x_d is in series with C_ox. Once φ_s reaches about 2φ_f (V_G = V_T), the surface electron density, which grows as exp(qφ_s/kT), exceeds N_A. A few kT/q of extra bending then supplies all the extra charge, so the bands stop bending, x_d freezes near x_d,max, and any further gate voltage drops across the oxide (Q_inv ≈ −C_ox(V_G − V_T)).

Whether the C–V meter sees the inversion layer depends on whether the minority carriers can follow the AC signal. At f ≫ 1/(2πτ_R), C stays at C_min (HF); at f ≪ 1/(2πτ_R), C returns to C_ox (LF); in a fast sweep, no inversion layer forms and C falls below C_min (deep depletion). Fixed charge shifts the curve rigidly by −Q_f/C_ox. Interface traps both shift and stretch it, and they add C_it only at frequencies low enough for the traps to respond.

## Model and equations

Constants: T = 300 K, kT/q = 25.85 mV, ε_s = 11.7ε₀, ε_ox = κε₀, n_i = 10¹⁰ cm⁻³, E_G = 1.12 eV, χ_Si = 4.05 eV.

**Bulk and flat band**

```
p0 = N_A/2 + sqrt(N_A²/4 + n_i²),  n0 = n_i²/p0                (p-type; mirrored for n-type)
φ_f = (kT/q) ln(p0/n_i)                                       (= (E_i − E_F)/q in the bulk)
Φ_S = χ + E_G/2 + qφ_f,    V_FB0 = (Φ_M − Φ_S)/q,    C_ox = ε_ox/x_ox
```

**Gate voltage vs. surface potential** (charges at the Si/oxide interface image fully on the gate)

```
V_G = V_FB0 + φ_s + φ_ox,     φ_ox = −(Q_s + Q_f + Q_it)/C_ox
V_FB = V_G at φ_s = 0,        V_T = V_G at φ_s = 2φ_f
```

**Silicon charge: exact solution of Poisson's equation** (Boltzmann statistics, full ionization; no depletion approximation), with u = qφ_s/kT:

```
Q_s = −sgn(u) · sqrt(2 ε_s kT) · sqrt[ p0 (e^(−u) + u − 1) + n0 (e^(u) − u − 1) ]
```

The depletion charge Q_dep is the majority-carrier term alone, and Q_inv = Q_s − Q_dep. The displayed depletion width is x_d = |Q_dep|/(qN). For deep depletion, the minority term is dropped (no inversion layer).

**Band profile.** φ(x) is integrated from the surface with RK4 using dφ/dx = −ℰ(φ), where ℰ(φ) = sgn(φ)·sqrt{(2kT/ε_s)[p0(e^(−u)+u−1) + n0(e^(u)−u−1)]}. Then E_C(x) = E_C,bulk − qφ(x), and likewise for E_i and E_V. The metal Fermi level is at −qV_G relative to the silicon E_F, and the oxide band edges are straight lines whose drop equals qφ_ox.

**Interface traps** (uniform D_it across the gap). Acceptor-like: Q_it = −qD_it·(E_F − E_V)_surface. Donor-like: Q_it = +qD_it·(E_C − E_F)_surface. Both are clipped to the gap. For DC, all traps follow the slow sweep, which gives the shift and stretch-out: dV_G/dφ_s = 1 + (C_s + qD_it)/C_ox.

**Small-signal capacitance.** C_s = |dQ_s/dφ_s| (analytic derivative). C_maj is the same derivative using the majority-carrier term only (= C_acc in accumulation, ≈ ε_s/x_d in depletion), and C_inv = C_s − C_maj.

```
LF (quasi-static):  C_LF = [1/C_ox + 1/(C_s + C_it)]⁻¹,   C_it = qD_it
HF:                 C_HF = [1/C_ox + 1/C_maj]⁻¹
At frequency f:     Y_s = jωC_maj + [1/(jωC_inv) + 1/G_R]⁻¹ + (qD_it/τ_it) ln(1 + jωτ_it)
                    Y   = [1/(jωC_ox) + 1/Y_s]⁻¹,   C = Im(Y)/ω   (parallel-equivalent C, as an LCR meter reports)
                    G_R = [C_inv (C_ox + C_d,min)/(C_inv + C_ox + C_d,min)] / τ_R
                    τ_it = 1/(σ v_th p_s)   (σ = 10⁻¹⁶ cm², v_th = 10⁷ cm/s)
```

The trap term is the Nicollian–Goetzberger continuum admittance. The inversion-layer branch has one response time τ_R: in weak inversion it is C_inv in series with ≈ C_inv/τ_R, and in strong inversion the generation conductance saturates at (C_ox + C_d,min)/τ_R, so the C–V corner frequency is f_R = 1/(2πτ_R).

**Lecture formulas shown for comparison:** V_T = V_FB ± √(4ε_s qN|φ_f|)/C_ox ± 2|φ_f|, x_d,max = √(4ε_s|φ_f|/qN), C_min = (1/C_ox + x_d,max/ε_s)⁻¹, C_FB = (1/C_ox + L_D/ε_s)⁻¹, L_D = √(ε_s kT/q²N).

## Assumptions

- One-dimensional, uniformly doped silicon at 300 K, with full ionization and Boltzmann statistics. Strong accumulation, where the surface becomes degenerate, is slightly overestimated.
- E_i is taken at midgap, and n_i = 10¹⁰ cm⁻³.
- The oxide is an ideal insulator (no leakage or tunneling). The gate is a metal with no poly depletion; poly gates are represented only by their work function.
- Q_f and Q_it are sheets exactly at the Si/oxide interface, so they shift V_FB by the full −Q/C_ox. Mobile and oxide-trapped charge are not modeled separately.
- Interface traps exchange charge with the majority-carrier band only. Their response to minority carriers is ignored.
- The minority-carrier (generation) response is lumped into one phenomenological time τ_R. The default τ_R = 1 ms puts the LF-to-HF transition near f_R ≈ 160 Hz, the same order as the measured curves in the lecture notes, which change between about 400 Hz and 2 kHz. Clean silicon at room temperature can have τ_R of seconds.
- The oxide band offsets (SiO₂: χ = 0.95 eV, E_G = 9 eV; HfO₂: χ ≈ 2.5 eV, E_G ≈ 5.8 eV) are used only for drawing. By default the drawing shortens them so the silicon bands stay readable; the tilt stays to scale. The "Everything to scale" view shows the true offsets and the vacuum level.

## Check against hand calculation

Device: p-type, N_A = 10¹⁷ cm⁻³, x_ox = 10 nm SiO₂, Al gate (Φ_M = 4.10 eV), Q_f = D_it = 0 (the demo's default).

| Quantity | Hand calculation | Demo readout |
|---|---|---|
| C_ox = 3.9·8.854×10⁻¹⁴ / 10⁻⁶ cm | 345.3 nF/cm² | 345.3 nF/cm² |
| φ_f = 0.02585·ln(10¹⁷/10¹⁰) | 0.417 V | 0.417 V |
| V_FB = 4.10 − (4.05 + 0.56 + 0.417) | −0.927 V | −0.927 V |
| x_d,max = √(4ε_sφ_f/qN_A) | 103.8 nm | 103.8 nm (x_d at V_T: 102.2 nm) |
| V_T = V_FB + qN_A x_d,max/C_ox + 2φ_f = −0.927 + 0.482 + 0.833 | 0.388 V | 0.388 V (exact model at φ_s = 2φ_f) |
| C_FB = (1/C_ox + L_D/ε_s)⁻¹, L_D = 12.9 nm | 241.3 nF/cm² | 241.3 nF/cm² (C at V_G = V_FB) |
| C_min = (1/C_ox + x_d,max/ε_s)⁻¹ | 77.4 nF/cm² | 73.0 nF/cm² at V_G = 2 V, 1 MHz (see note) |
| ΔV_FB for Q_f/q = 5×10¹¹ cm⁻² (lecture example) = −qN_f/C_ox | −0.232 V ("≈ −0.2 V" in lecture) | −0.232 V |
| LF C in strong inversion (V_G = 2 V) | → C_ox = 345 nF/cm² | 335.7 nF/cm² (0.97 C_ox) |
| Q_inv at V_G = 2 V, ≈ −C_ox(V_G − V_T)/q | −3.5×10¹² cm⁻² | −3.0×10¹² cm⁻² |

Notes on the small differences. The demo solves Poisson's equation exactly, while the hand formulas use the depletion approximation at exactly φ_s = 2φ_f. At V_G = 2 V the exact surface potential is 0.993 V, which is about 6 kT/q past 2φ_f; the lecture's "deep into inversion" figure shows the same thing. The depletion layer is therefore slightly wider (112 nm instead of 104 nm), so the HF floor sits a little below the textbook C_min. The same extra band bending uses some of the gate voltage, so Q_inv is a little smaller than C_ox(V_G − V_T). The analytic derivative C_s = |dQ_s/dφ_s| was also checked against a finite-difference derivative of Q_s at eight surface potentials from −0.2 V to 1.0 V, and agreed to 5 significant figures.

## Sources

- EE 216 lecture notes, "MOS capacitors": regime band diagrams, electrostatics, V_T, C–V by region, LF/HF/deep depletion, fixed charge and interface traps.
- J. A. del Alamo, *Integrated Microelectronic Devices: Physics and Modeling*, Pearson, 2017, Ch. 8 (course reading).
- E. H. Nicollian and J. R. Brews, *MOS (Metal Oxide Semiconductor) Physics and Technology*, Wiley, 1982: the exact surface-charge expression and the interface-trap continuum admittance.

## Use of an LLM

I used Claude (Anthropic, model Claude Opus 5.5, through claude.ai) to write the HTML/JavaScript code and to draft this README. I provided the design: a gate-voltage slider driving band diagrams in the style of the lecture's regime figure, plus a C–V view showing the effects of frequency and interface traps based on the lecture's D_it figure. Claude implemented the physics model, the drawing and the explanations. It also checked the model's outputs against the hand calculations in the table above, using the lecture formulas.
