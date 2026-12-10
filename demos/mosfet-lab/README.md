# MOSFET Lab

An interactive MOSFET simulator that runs in the browser. You change the device (geometry, doping, gate stack, bias, temperature) and the cross-section, I–V curves, capacitances, mobility, channel potential, body-bias response and small-signal model all recompute from one physics model.

A second page, the FinFET Lab (section 9), applies the same engine to fin-type devices.

Open the page, drag a slider, and watch everything move together. Use **Pin as reference** to freeze the current curves as faint lines, then change a parameter to see exactly what shifted. Percent changes appear on the readouts and on the circuit elements.

Claude has helped with the visualisation and verification files, all the assumptions of the model were cross checked especially GCA(Gradual Channel) by comparing Ey and Ex values. All quiz questions were also derived from interesting observations on playing with the simulator, more self testing questions can be developed and verified with simulator.
---

## 1. What you can tune

| Group | Parameter | Range | Notes |
|---|---|---|---|
| Device | Channel type | n or p | p-channel plots show magnitudes |
| | Semiconductor | Si, Ge, GaAs | Ge and GaAs parameters are rough; GaAs has no good native oxide |
| | Temperature | 200 to 450 K | acts on ni, φF, mobility, vsat |
| Geometry | Gate width W | 0.1 to 100 µm | |
| | Gate length L | 10 nm to 10 µm | |
| | Gate–S/D overlap | 0 to 50 nm | sets Leff = L − 2·Lov and the overlap capacitance |
| | Junction depth xj | 5 to 200 nm | sets series resistance, junction area, cross-section |
| | S/D contact length | 20 to 500 nm | sets series resistance and junction area |
| Doping | Body doping | 10¹⁴ to 10¹⁹ cm⁻³ | sets φF, γ, depletion width, mobility, Vth |
| | Source/drain doping | 10¹⁸ to 10²¹ cm⁻³ | sets junction built-in voltage, series resistance, short-channel strength |
| Gate stack | Metal work function φm | 3.8 to 5.6 eV | chips: n⁺ poly 4.1, Ti/TiN 4.5, mid-gap 4.6, p⁺ poly 5.2 |
| | Dielectric constant κ | 1 to 60 | chips: SiO₂ 3.9, Si₃N₄ 7.5, Al₂O₃ 9, HfO₂ 22 |
| | Oxide thickness tox | 0.5 to 50 nm | |
| | Fixed oxide charge | ±5×10¹² cm⁻² | shifts Vfb |
| Bias | Vgs, Vds, Vbs | see sliders | for p-channel, signs flip. Negative Vbs is reverse bias on an n-channel; positive Vbs is reverse on a p-channel |
| | Plot sweep range | 0.5 to 5 V | the largest voltage on the plot axes |
| Physics | Velocity saturation, mobility degradation, short-channel effects, channel-length modulation, series resistance | on/off | the CLM strength slider sets λ·L |
| | Overlay ideal square-law | on/off | the dashed grey curves |

Presets: **Textbook long-channel**, **180 nm CMOS** (the default), **45 nm high-κ**.

---

## 2. What each tab shows

**Cross-section.** Gate, oxide, body, source and drain, the depletion region, the inversion channel (electrons or holes), and the velocity-saturated stretch in orange. Carriers can be animated; they move faster where the local velocity is higher. Dimensions are compressed logarithmically, so the picture is not to scale, but all labels carry the real values.

**Current–voltage.** Output curves (Id vs Vds, a family of Vgs) and the transfer curve (Id vs Vgs) in linear, log and √Id views. Dashed grey is the ideal square law; the gap is everything the ideal model ignores.

**Capacitance.** Cgs, Cgd, Cgb and Cgg against Vgs and against Vds, with a Cox·W·L reference line. The overlap capacitance is included in Cgs and Cgd.

**Mobility and velocity.** Mobility against Vgs, drift velocity against lateral field, carrier speed and charge along the channel, and mobility against vertical field. It also holds the three field plots: Ex along the channel, Ey along the channel, and Ey against depth.

**Channel potential.** V(x) from the source to the drain, computed three ways, plus a step-by-step integration table and a plot of the pinch-off distance against Vds at fixed Vgs. Section 5 explains the integration.

**Body bias.** Transfer curves at several Vbs, threshold shift ΔVth, the ratio gmb/gm and the maximum depletion width. Section 6 explains it.

**Band diagram.** Two energy-band plots and two depletion plots. The vertical cut shows Ec, Ev, Ei, the body Fermi level, the channel quasi-Fermi level and the gate Fermi level through the gate stack and into the silicon, at any point from source to drain (use the slider). The lateral cut shows the bands along the channel at the interface, so you can see the source-to-channel barrier that the gate lowers, and the quasi-Fermi level dropping by Vds. Surface potential and depletion width against Vgs show the pinning at inversion. The p-channel view is the mirror image.

**Quiz.** Thirty-five multiple-choice questions on the effect of a change (temperature, ballistic transport, body bias, gate stack, doping, short-channel effects, parasitics, and scaling and analog trends), with explanations and a button that runs each change in the simulator. Section 10 lists them.

**Small-signal model.** A hybrid-π circuit with live values (gm, gmb, ro, Cgs, Cgd, Cgb, Cdb, Csb, Rs, Rd), a value table, conductances against Vgs, and the frequency response (|h21| and |Av|).

---

## 3. The physics inside

Everything is built from a charge-based compact model (the ACM/EKV family) on the depletion approximation. One expression covers accumulation, depletion, weak, moderate and strong inversion. Voltages for a p-channel device are mirrored so the same equations serve both.

**Gate stack and threshold**

- Oxide capacitance: Cox = κ·ε0 / tox
- Fermi potential: φF = (kT/q)·ln(N / ni)
- Flat-band voltage: Vfb = φm − (χ + Eg/2 ± φF) − Qf/Cox
- Body factor: γ = √(2·q·εs·N) / Cox
- Long-channel threshold: Vth = Vfb + 2φF + γ·√(2φF + Vsb)

**Pinch-off voltage and inversion charge.** With ψ0 = 2φF and a = √ψ0 + γ/2, the pinch-off voltage as a function of gate voltage is

Vp = (s − a)(s + a − γ), where s = √(Vgb − Vt0 + a²)

At each end of the channel the normalised inversion charge q solves ln q + 2q = (Vp − V)/Vt. The channel current is then

Id = Is·(qs² + qs − qd² − qd), with Is = 2·n·μ·Cox·(W/L)·Vt²

and the slope factor n = 1 + γ / (2√(ψ0 + Vp)). This reproduces the square law in strong inversion and the exponential law below threshold.

**Mobility.** The low-field value comes from a doping-dependent curve (Masetti-type for Si), scaled by 0.6 for the inversion layer and by (T/300)^−1.5. The effective mobility is

μeff = μ0 / (1 + (Eeff/E0)^ν), with Eeff = (Qdep + η·Qinv) / εs

**Velocity saturation.** Sakurai–Newton form: the current is divided by (1 + Vdse/Vc) with Vc = (vsat/μeff)·L. The saturation voltage becomes

Vdsat = Vc·(√(1 + 2·(Vp − Vs)/Vc) − 1)

and the saturated current tends to W·Cox·vsat·(Vgs − Vth) for very short channels.

**Short-channel effects.** Scale length λ = √((εs/εox)·tox·Wdep). Threshold roll-off and drain-induced barrier lowering both scale as exp(−Leff / 2λ).

**Channel-length modulation.** Id is multiplied by (1 + λ_clm·(Vds − Vdsat)) with λ_clm = (CLM strength)/L. This is an empirical form that captures the 1/L trend.

**Series resistance.** Rs = Rd = Rsheet·(Lsd/W) with Rsheet = 1/(q·μ·ND·xj). The terminal currents are solved self-consistently.

**Capacitances.** The total gate charge is Qg = W·L·Cox·(Vgb − Vfb − ψ0 − Vp + 2Vt·qI), where qI is the average inversion charge along the channel, in closed form. Cgs = −∂Qg/∂Vs, Cgd = −∂Qg/∂Vd and Cgg = ∂Qg/∂Vg are taken by finite differences, and Cgb follows from charge neutrality. Overlap and junction capacitances are added on top.

**Small-signal values.** gm, gds and gmb are numerical derivatives of the full current at the operating point. The circuit is solved in complex arithmetic for |h21| (output shorted) and |Av| (output open).

---

### Modelling assumptions

These are the approximations the model rests on. They explain where its numbers can differ from a real device or from an exact solution.

**Gradual channel approximation (GCA).** The field across the oxide (Ey) is assumed to be much larger than the field along the channel (Ex), so at each position x the inversion charge depends only on the local channel potential V(x). Current continuity, Id = W·Qi(V)·v at every x, is then integrated from source to drain. GCA is used in every region up to pinch-off. It is the same relation that the **Channel potential** tab integrates numerically.

**No average-charge shortcut.** The textbook linear-region formula, Id = μ·Cox·(W/L)·(Vgs − Vth − Vds/2)·Vds, replaces the channel charge by its value at the midpoint and ignores the bulk charge. The simulator does not use it. The current comes from the integral of charge over potential, with the bulk-charge slope n (> 1) kept, which is why the Vds² coefficient is n/2 rather than 1/2. Channel averages appear in only two places:
- The total inversion charge used for capacitances is the exact average, qI = [ (2/3)(qs² + qs·qd + qd²) + ½(qs + qd) ] / (qs + qd + 1), evaluated in closed form.
- The effective vertical field for mobility degradation uses an approximate average inversion charge, qs·(1 − 0.33·ratio), where ratio is a number between 0 and 1 that rises with Vds. This avoids a circular dependence between mobility and velocity saturation. It does not enter the charge or potential profiles.

**Linearised bulk charge.** The depletion (bulk) charge is treated as linear in surface potential, with slope set by n. This is the ACM/EKV simplification and the main reason the model sits 6 to 12 % below the exact charge-sheet integral (section 7.2). The gap shrinks at higher overdrive.

**Saturation.** GCA holds only up to pinch-off, so it is not used beyond it. The model evaluates the current at the saturation voltage and clamps the effective drain voltage to Vdsat with a smooth transition. Without velocity saturation, Vdsat is the long-channel pinch-off voltage. With it, Vdsat = Vc·(√(1 + 2·(Vp − Vs)/Vc) − 1), where Vc = (vsat/μ)·L.

**Beyond pinch-off.** Nothing is computed from the physics in the pinch-off region. The current rise above Vdsat comes from the empirical factor F = 1 + λ·(Vds − Vdsat) with λ proportional to 1/L, plus DIBL when short-channel effects are on. The simulator reads that factor as a shorter conducting channel, Id = Id,sat·Leff/(Leff − ΔL), so the pinch-off distance from the source is xp = Leff/F and ΔL = Leff·(1 − 1/F). That is what the cross-section draws (dashed line, ΔL label and depleted gap between the pinch-off point and the drain), what the Channel potential tab plots against Vds, and what stretches the model's V(x) and band curves. At or below Vdsat, ΔL = 0 and the channel reaches the drain. With channel-length modulation switched off, ΔL = 0 at every Vds, which is the ideal gradual-channel picture.

The 2D field near the drain is not solved, and the abrupt-junction estimate ΔL = √(2·εs·(Vds − Vdsat)/(q·N)) is not used: for a 10¹⁷ cm⁻³ body it gives about 80 nm for 0.5 V of excess voltage, several times the 16 nm that the empirical factor implies at 180 nm. Real devices fall in between because the inversion charge and the saturation field limit the gap. Treat ΔL as a way of reading the modelled current, not as a calculation of the drain-end field.

**Other assumptions**
- Depletion approximation with uniform body doping.
- A single velocity–field law, v = μE / (1 + E/Ec) with Ec = vsat/μ, which corresponds to the Sakurai–Newton form.
- Lateral transport is drift-dominated above threshold. Diffusion matters only in the weak-inversion part of the model.
- Capacitances include only intrinsic, overlap and junction terms. There is no separate fringe term.
- Ex and Ey are one-dimensional profiles along and across the channel, not a 2D field map.

---

### Band diagram construction

- Energies are in eV relative to the body Fermi level. In the body, Ei − EF = qφF, Ec = Ei + Eg/2 and Ev = Ei − Eg/2.
- Band bending in the silicon uses the depletion approximation, ψ(y) = ψs·(1 − y/Wd)², with the surface potential ψs = ψ0 + Vp − 2Vt·q taken from the charge profile at the chosen position and Wd = √(2εs·ψs/(qN)).
- The potential across the oxide is Vox = Vge − Vfb − ψs. The oxide conduction band sits 3.1 eV above the silicon one (SiO₂ barrier) and drops by Vox across the oxide. The oxide is drawn thicker than real so it is visible, and for the p-channel view the barrier is the mirrored value, not the 4.8 eV valence-band offset.
- The gate Fermi level is at −Vge. The channel quasi-Fermi level is at −(Vsb + V(x)), where V(x) is the channel potential from the Channel potential tab.
- In the source and drain, Ec − EF = Eg/2 − Vt·ln(ND/ni), the non-degenerate estimate. The junction regions are drawn as short linear ramps, not solved.
- The thin inversion layer is not resolved: the bands near the surface are the depletion-approximation curve, so the quantum well and the extra bend of a few Vt in strong inversion are missing.

---

## 4. Fields along the channel

- **Lateral, Ex.** In the gradual-channel model Ex = dV/dx = Vt·(qs² + qs − qd² − qd) / (q·L). It is small near the source and grows toward the drain. With velocity saturation on, the plotted field comes from inverting the velocity–field curve v = μE/(1 + E/Ec), Ec = vsat/μ, at the local carrier speed v = Id/(W·Qi), clipped at 99.5 % of vsat. The dashed line is the unclipped gradual-channel value, which diverges at pinch-off.
- **Vertical, Ey.** At the silicon surface, Ey = (Qdep + Qi) / εs. In the oxide it is lower by εs/εox. Against depth y, Ey falls linearly to zero at the depletion edge, Ey(y) = q·N·(Wd − y) / εs.

---

## 5. Channel potential by numerical integration

The **Channel potential** tab computes V(x), the channel potential relative to the source, by integrating the current-continuity equation rather than reading it off the compact model.

**Drift only.** With Id = W·Qi(V)·v and v = μ·dV/dx, the product Id·dx = μ·W·Qi(V)·dV. Integrating from the source,

x(V) = L · ∫₀ᵛ Qi dV′ / ∫₀ᵛᵐ Qi dV′

where Qi(V) = Cox·(Vge − Vfb − ψ − γ√ψ), ψ = 2φF + Vsb + V, and Vm is the smaller of Vds and the pinch-off voltage at which Qi reaches zero. The integral uses the trapezoid rule on 400 steps. The current from the same integral is Id = μ·(W/L)·∫₀ᵛᵐ Qi dV.

**With velocity saturation.** The model's current is imposed, so v = Id/(W·Qi). The field comes from the velocity curve, E = (v/μ) / (1 − v/vsat), which is the velocity curve v = μE / (1 + E/Ec) with Ec = vsat/μ that the compact model's Sakurai–Newton current corresponds to exactly, and x = ∫ dV/E. The integration stops when v reaches 99.9 % of vsat. How much of the length it covers is a consistency check: for the default device at Vgs = 1.2 V, Vds = 1 V it reaches 156 nm for a 160 nm channel. At other biases it ranges from about 120 nm to 190 nm, because the compact model's current is roughly 10 % below the exact charge-sheet value (section 7.2) and because the model adds channel-length modulation and series resistance that the integral does not contain.

**Table.** The tab lists eleven integration steps with V, Qi, the running integral, and x for both methods, so you can follow the arithmetic.

**Ideal curve.** The textbook closed form for Vds ≤ Vov is

V(x) = Vov − √( Vov² − (x/L)·(2·Vov·Vds − Vds²) )

---

## 6. Back bias (Vbs)

Reverse body bias (Vsb > 0) widens the depletion region under the channel. More depletion charge must be balanced before the surface inverts, so the threshold rises:

ΔVth = γ·( √(2φF + Vsb) − √(2φF) )

Other things that move with it:

- the maximum depletion width grows as √(2φF + Vsb);
- the slope factor n falls slightly as the depletion capacitance drops;
- the back-gate transconductance ratio is gmb/gm ≈ γ / (2·√(2φF + Vsb)), so back bias gets weaker as it gets larger;
- the junction capacitances Csb and Cdb fall as 1/√(1 + Vsb/Vbi).

The **Body bias** tab shows transfer curves at four Vbs values, the analytic ΔVth against the one extracted from the simulated curves (the gate voltage that reaches a constant current of 100 nA·W/L at Vds = 50 mV), the gmb/gm ratio and the depletion width.

Forward body bias (Vbs between 0 and about +0.4 V for n-channel) lowers Vth. The sliders stop at 0.5 V because the source–body junction would start to conduct.

---

## 7. Verification

The test device unless stated: n-channel Si, W = 10 µm, L = 10 µm, tox = 10 nm, κ = 3.9, N = 10¹⁶ cm⁻³, φm = 4.6 eV, T = 300 K, all non-ideal effects off.

### 7.1 Static quantities (hand calculation vs model)

| Quantity | Hand calculation | Model |
|---|---|---|
| Cox (µF/cm²) | 0.3453 | 0.3453 |
| φF (V) | 0.3572 | 0.3572 |
| γ (V^½) | 0.1668 | 0.1668 |
| Vfb (V) | −0.3672 | −0.3672 |
| Vth (V) | 0.4882 | 0.4882 |

Worked by hand: Cox = 3.9 × 8.854×10⁻¹⁴ / 10⁻⁶ cm = 3.453×10⁻⁷ F/cm²; φF = 0.025852 × ln(10⁶) = 0.3572 V; Vfb = 4.6 − (4.05 + 0.56 + 0.3572) = −0.3672 V; Vth = −0.3672 + 0.7144 + 0.1668 × √0.7144 = 0.4882 V.

### 7.2 Long-channel drain current (model vs independent charge-sheet integral)

The reference is a Simpson integral of Qi(V) written separately from the model, so it uses the exact bulk-charge term rather than the model's linearised one. Currents in µA.

| Vgs / Vds (V) | Model | Charge-sheet integral | Model ÷ integral | Ideal square law |
|---|---|---|---|---|
| 1.5 / 0.1 | 21.38 | 23.52 | 0.909 | 23.64 |
| 1.5 / 0.5 | 80.41 | 90.87 | 0.885 | 93.62 |
| 2.0 / 1.0 | 211.21 | 238.49 | 0.886 | 248.69 |
| 2.0 / 3.0 | 235.83 | 260.33 | 0.906 | 280.88 |
| 3.0 / 0.2 | 111.42 | 118.09 | 0.944 | 118.56 |
| 3.0 / 3.0 | 666.81 | 723.45 | 0.922 | 775.35 |

The model sits 6 to 12 % below the integral. That is the cost of linearising the bulk charge, and it shrinks at higher overdrive. The ideal square law, which drops the bulk charge altogether, overshoots by 0 to 8 %. Use the compact model for trends, not for fitting a measured device to better than about 10 %.

### 7.3 Body effect (ΔVth from analytic formula vs extracted from simulated curves)

| Vsb (V) | Analytic ΔVth (V) | Simulated ΔVth (V) |
|---|---|---|
| 0.5 | 0.0428 | 0.0441 |
| 1.0 | 0.0774 | 0.0794 |
| 2.0 | 0.1339 | 0.1365 |
| 3.0 | 0.1805 | 0.1836 |

Worked for Vsb = 2 V: 2φF = 0.7144 V, √0.7144 = 0.8452, √2.7144 = 1.6475, difference 0.8023, times γ = 0.1668 gives 0.1338 V. The simulated shift agrees to within about 3 %, which comes from the gradual rise of the inversion charge near the constant-current point.

### 7.4 Subthreshold slope

| | Hand calculation | Simulated |
|---|---|---|
| n = 1 + Cd/Cox | 1.099 | – |
| SS (mV/decade) | 65.4 | 68.1 |

The hand value is n·(kT/q)·ln 10 with Cd evaluated at ψs = 2φF. The simulated slope is measured between Vgs = 0.05 V and 0.15 V, where ψs is slightly lower and Cd slightly larger, which accounts for the 4 % difference.

### 7.5 Capacitance limits (fractions of Cox·W·L)

| Case | Expected | Model |
|---|---|---|
| Cgs, Vds = 0, strong inversion | 0.500 | 0.494 |
| Cgd, Vds = 0, strong inversion | 0.500 | 0.494 |
| Cgs, saturation | 0.667 | 0.659 |
| Cgd, saturation | 0.000 | 0.000 |
| Cgb, accumulation | 1.000 | 1.000 |
| Cgg, depletion (Vgs = 0) | 0.136 | 0.137 |

The 1 % shortfall in the first four rows is the small residual Cgb in strong inversion. The depletion row uses Cd/(Cox + Cd) with Cd = √(q·εs·N / (2ψs)) and ψs = (√(γ²/4 + Vgs − Vfb) − γ/2)².

### 7.6 Velocity saturation

Device: L = 100 nm, tox = 2 nm, N = 10¹⁷ cm⁻³, W = 1 µm, velocity saturation on, everything else off. Currents in µA, Vds well above Vdsat.

| Vgs (V) | Model | Closed-form Sakurai–Newton | Model ÷ closed form | W·Cox·vsat·Vgt | Model ÷ limit |
|---|---|---|---|---|---|
| 1.0 | 295.2 | 332.1 | 0.889 | 858.1 | 0.344 |
| 1.5 | 800.5 | 871.9 | 0.918 | 1721.4 | 0.465 |
| 2.5 | 2007.3 | 2126.2 | 0.944 | 3447.9 | 0.582 |
| 4.0 | 4018.2 | 4188.2 | 0.959 | 6037.8 | 0.666 |
| 8.0 | 9818.7 | 10084.2 | 0.974 | 12944.0 | 0.759 |

The model matches the closed-form result to 3 to 11 %, and the current climbs toward the W·Cox·vsat·Vgt ceiling from below as the overdrive grows. It never crosses it.

### 7.7 Pinch-off location in the ideal model

x_p/L = 1 / (1 − (1 − Vds/Vov)²). Midpoint potential V(L/2) for Vov = 1 V, comparing the closed form with a numerical integral of Qi = Cox·(Vov − V):

| Vds/Vov | x_p / L | V(L/2), closed form (V) | V(L/2), numerical (V) |
|---|---|---|---|
| 0.25 | 2.286 | 0.1161 | 0.1161 |
| 0.50 | 1.333 | 0.2094 | 0.2094 |
| 0.75 | 1.067 | 0.2711 | 0.2711 |
| 0.90 | 1.010 | 0.2894 | 0.2894 |
| 1.00 | 1.000 | 0.2929 | 0.2929 |

x_p/L is above 1 whenever Vds < Vov, which means pinch-off lies beyond the drain and the channel is fully formed. It reaches 1 at Vds = Vov and stays there in the ideal model.

### 7.8 Numerical integration of the channel potential

Device: N = 10¹⁴ cm⁻³ (so the bulk charge is negligible), L = 2 µm, tox = 2 nm, Vgs = 1 V, Vds = 5 V. Here Vov = 0.7696 V and the numerical pinch-off voltage is 0.7682 V. The closed form for Vds = Vov is V = Vov − √(Vov²·(1 − x/L)).

| x / L | Closed form (V) | Numerical integration (V) |
|---|---|---|
| 0.25 | 0.1031 | 0.1037 |
| 0.50 | 0.2254 | 0.2266 |
| 0.75 | 0.3848 | 0.3841 |
| 1.00 | 0.7696 | 0.7682 |

The two agree within about 1.5 mV; the residue comes from the small remaining bulk-charge term.

### 7.9 Small-signal consistency (default 180 nm device)

| Check | Value A | Value B |
|---|---|---|
| fT: gm / (2π·(Cgs + Cgd + Cgb)) vs |h21| = 1 from the circuit solver | 47.72 GHz | 47.38 GHz |
| Low-frequency |Av| vs gm/gds | 5.502 | 5.502 |

The 0.7 % difference in fT is the series resistances, which the closed formula ignores and the circuit solver includes.

### 7.10 Depletion width at the onset of inversion

The question: how wide is the depletion region when the surface inverts, and does it stop growing? The depletion-approximation maximum is Wdep,max = √(2·εs·(2φF + Vsb) / (q·N)), which the simulator uses. The reference is the exact one-dimensional Poisson–Boltzmann solution with mobile holes and electrons. From its first integral, E(ψ)² = (2·q·N·Vt/εs)·[ (e^(−ψ/Vt) + ψ/Vt − 1) + (ni²/N²)·e^(−V/Vt)·(e^(ψ/Vt) − ψ/Vt − 1) ], the depletion charge is Qdep = q·N·∫₀^ψs (1 − e^(−ψ/Vt)) / E dψ, and the exact width is Qdep/(q·N). ψs is set to 2φF + Vsb, with the channel potential V = Vsb, and the integral is a 4000-step Simpson sum. Widths in nm.

| Body doping (cm⁻³) | Vsb (V) | Depletion approximation | Exact Poisson–Boltzmann | Simulator Wdep,max (Vsb = 0) | Exact ÷ approximation |
|---|---|---|---|---|---|
| 10¹⁵ | 0 | 877.4 | 857.7 | 877.4 | 0.978 |
| 10¹⁵ | 1 | 1436.3 | 1424.6 | 877.4 | 0.992 |
| 10¹⁶ | 0 | 303.9 | 298.3 | 303.9 | 0.981 |
| 10¹⁶ | 1 | 470.8 | 467.3 | 303.9 | 0.992 |
| 10¹⁷ | 0 | 103.8 | 102.2 | 103.8 | 0.984 |
| 10¹⁷ | 1 | 154.0 | 152.9 | 103.8 | 0.993 |
| 10¹⁸ | 0 | 35.1 | 34.6 | 35.1 | 0.986 |
| 10¹⁸ | 1 | 50.3 | 49.9 | 35.1 | 0.993 |

The depletion approximation overestimates the width by 1 to 2 % at Vsb = 0 and by under 1 % at Vsb = 1 V, because the hole density falls off smoothly over about one Debye length instead of stepping to zero. The Simulator column is the Vsb = 0 width; the Body bias and Band diagram tabs add the Vsb term.

Does the width pin? The second table follows the source-end depletion width in the simulator as Vgs is raised through threshold (N = 10¹⁷ cm⁻³, Vsb = 0, Vds = 50 mV). Wdep,max is 103.8 nm.

| Vgs − Vth (V) | ψs (V) | ψs ÷ 2φF | Depletion width (nm) | Width ÷ Wdep,max |
|---|---|---|---|---|
| −0.3 | 0.559 | 0.671 | 85.1 | 0.819 |
| −0.1 | 0.740 | 0.888 | 97.8 | 0.942 |
| 0.0 | 0.811 | 0.974 | 102.4 | 0.987 |
| +0.2 | 0.862 | 1.034 | 105.6 | 1.017 |
| +0.5 | 0.887 | 1.064 | 107.1 | 1.032 |
| +1.0 | 0.906 | 1.087 | 108.2 | 1.043 |

The width reaches 99 % of Wdep,max at threshold and then grows only 4 % over the next volt of gate voltage. The surface potential creeps up by a few Vt (about 0.1 V) instead of staying fixed at 2φF, which is the logarithmic rise of the inversion charge. The extra gate voltage goes into inversion charge, not into more depletion, which is why 2φF is used as the threshold surface potential.

### 7.11 Why capacitances other than Cgs are usually dropped, and when that fails

The usual argument has four parts. In saturation Cgd collapses to the overlap value. Cgb is small once the channel screens the body. Cdb and Csb sit between the output nodes and the ac-grounded body, so they do not load the gate input. And fT = gm / (2π·(Cgs + Cgd)) is dominated by Cgs. The table checks each part for three devices in saturation, then shows where the argument breaks. Capacitances in fF.

| Device | Cgs | Cgd | Cgb | Cdb | Csb | Cgd ÷ Cgs (%) | Cgb ÷ Cgs (%) | fT, all caps (GHz) | fT, Cgs only (GHz) | Error from dropping the rest (%) |
|---|---|---|---|---|---|---|---|---|---|---|
| Textbook 2 µm | 47.05 | 0.783 | 1.121 | 0.588 | 1.197 | 1.7 | 2.4 | 2.7 | 2.8 | 4.0 |
| 180 nm CMOS | 1.420 | 0.123 | 0.029 | 0.080 | 0.112 | 8.6 | 2.1 | 47.7 | 52.8 | 10.7 |
| 45 nm high-κ | 0.538 | 0.099 | 0.021 | 0.098 | 0.134 | 18.5 | 4.0 | 78.9 | 96.6 | 22.5 |

Parts one to three hold for the long device: Cgd is 1.7 % of Cgs and dropping both Cgd and Cgb changes fT by 4 %. The error grows as the channel shrinks, because Cgs scales with W·L while the overlap, which makes up almost all of Cgd in saturation, does not. The next table shows this trend for the 180 nm process at fixed 10 nm overlap, scaling L only:

| L (nm) | Cgs (fF) | Cgd (fF) | Cgd ÷ Cgs (%) |
|---|---|---|---|
| 1000 | 7.444 | 0.174 | 2.3 |
| 500 | 3.780 | 0.142 | 3.8 |
| 180 | 1.420 | 0.123 | 8.6 |
| 90 | 0.731 | 0.118 | 16.2 |
| 45 | 0.361 | 0.105 | 29.0 |

The approximation also depends on the operating region (180 nm device):

| Region | Cgs (fF) | Cgd (fF) | Cgb (fF) | Cgd ÷ Cgs (%) | Cgb ÷ Cgs (%) |
|---|---|---|---|---|---|
| Triode (Vds = 0.05 V) | 1.018 | 0.969 | 0.005 | 95.2 | 0.5 |
| Saturation (Vds = 1 V) | 1.420 | 0.123 | 0.029 | 8.6 | 2.1 |
| Subthreshold (Vgs = 0.2 V) | 0.115 | 0.115 | 0.180 | 100.0 | 156.0 |

And in an amplifier the Miller effect multiplies Cgd by (1 + |Av|). For a common-source stage with a 1 kΩ source resistance and the transistor's own ro as load, the input pole is 1 / (2π·Rsig·Ceq):

| Device | |Av| = gm/gds | Input pole, Cgs only (GHz) | Input pole with Cgd, Cgb and Miller (GHz) |
|---|---|---|---|
| Textbook 2 µm | 53.7 | 3.38 | 1.75 |
| 180 nm CMOS | 5.5 | 112.06 | 70.81 |
| 45 nm high-κ | 2.1 | 295.93 | 183.60 |

Summary. Dropping everything but Cgs is a reasonable first estimate only for a long, saturated device used as a current-gain element, where it costs a few percent. It is wrong in three places: in triode (Cgd = Cgs), in subthreshold (Cgb is the largest capacitance), and in any voltage-gain stage, where the Miller multiplication of Cgd cuts the bandwidth by 40 to 50 % even when Cgd looks small. For short channels the overlap capacitance is no longer small next to Cgs, so the fT error rises from 4 % to over 20 %. Cdb and Csb do not affect the input pole but they set the output pole, so any load-driving stage needs them.

### 7.12 Pinch-off position against drain voltage (constant Vgs)

At fixed Vgs the simulator should keep the channel to the drain edge up to Vdsat and then pull the pinch-off point toward the source as Vds rises. The table gives the pinch-off distance xp = Leff/F from the model for two devices.

| Device | Vds (V) | Vdsat (V) | Factor F | Pinch-off distance (nm) | ΔL (nm) |
|---|---|---|---|---|---|
| 180 nm, Vgs = 1.2 V (Leff = 160 nm) | 0.1 | 0.420 | 1.000 | 160.0 | 0.0 |
| | 0.3 | 0.423 | 1.000 | 160.0 | 0.0 |
| | 0.5 | 0.428 | 1.015 | 157.7 | 2.3 |
| | 0.7 | 0.433 | 1.062 | 150.6 | 9.4 |
| | 1.0 | 0.445 | 1.134 | 141.1 | 18.9 |
| | 1.5 | 0.465 | 1.253 | 127.7 | 32.3 |
| | 1.8 | 0.476 | 1.324 | 120.8 | 39.2 |
| | 3.0 | 0.521 | 1.611 | 99.3 | 60.7 |
| | 5.0 | 0.594 | 2.087 | 76.7 | 83.3 |
| 2 µm, Vgs = 2 V (Leff = 1960 nm) | 0.5 | 1.133 | – | 1960 | 0 |
| | 1.0 | 1.129 | – | 1960 | 0 |
| | 2.0 | 1.128 | – | 1926 | 34 |
| | 3.0 | 1.129 | – | 1888 | 72 |
| | 5.0 | 1.129 | – | 1817 | 143 |

The pinch-off point stays at the drain up to about Vdsat, then retreats monotonically. The long device loses 7 % of its channel at Vds = 5 V; the short one loses 52 %. As a cross-check, the velocity-saturated numerical integration of the Channel potential tab reaches the point where the carriers hit vsat at 112.8 nm for the 180 nm device at Vgs = 1.2 V, Vds = 1.8 V, 7 % short of the 120.8 nm obtained from the current rise.

---

## 8. Limits of the model

- Quantum confinement, polysilicon depletion, gate tunnelling, band-to-band leakage, impact ionisation and self-heating are not modelled.
- Channel-length modulation is an empirical 1/L law. The pinch-off distance and ΔL are inferred from the current rise it produces (section 3, Beyond pinch-off), not computed from the drain-end field.
- Below threshold, the Channel potential tab's charge-sheet integration has no result (the formula needs strong inversion); the compact model's V(x) curve still shows.
- The depletion approximation assumes uniform body doping. Halo and retrograde profiles are not covered.
- Velocity-saturated fields are clipped at 99.5 % of vsat when plotting Ex.
- The Ge and GaAs parameters are approximate, and a GaAs gate oxide is an idealisation.
- For devices shorter than about 30 nm the 1D electrostatics break down. Expect the trends to hold but not the numbers.

---


## 9. Quiz

The **Quiz** tab holds thirty-five multiple-choice questions of the form "this change is made to a device; what happens?". Each question gives four options. After you answer, the explanation appears with the numbers the simulator gives, and a button runs the same change in the simulator: it loads the starting device, pins its curves as faint reference lines, applies the change and opens the tab where the effect is visible, with percent changes on the readouts. A **Back to the quiz** bar returns you to the question. A score and a per-topic summary are kept in memory for the session (nothing is stored).


"Ib" in the original request is taken to mean the body bias, Vbs. The body-bias questions cover the effect on the saturation current and on the subthreshold transconductance.

| # | Topic | Change | Correct outcome | Simulator value |
|---|---|---|---|---|
| 1 | Temperature | Long channel, strong inversion, 300 K to 400 K | Id falls, mobility loss dominates | 1685 µA to 1250 µA (−26 %) |
| 2 | Temperature | Same device, threshold | Vth falls about 1 mV/K | 0.488 V to 0.388 V |
| 3 | Temperature | Subthreshold, 300 K to 400 K | Current up about 200×, swing grows with T | 68 to 92 mV/decade |
| 4 | Temperature | Zero-temperature-coefficient point | Id rises with T below the ZTC point, falls above | crossing near Vgs = 0.74 V |
| 5 | Ballistic transport | Channel shorter than the mean free path | Isat nearly independent of L, set by injection velocity | not modelled |
| 6 | Ballistic transport | Mobility doubled near the ballistic limit | On-current barely changes (enters only through backscattering) | not modelled |
| 7 | Body bias | Vbs from 0 to −2 V | Isat −14 %, subthreshold gm down about 200× | 763 to 658 µA; gm ratio 5×10⁻³ |
| 8 | Body bias | Vbs = +0.3 V | Vth −34 mV, Isat +2.8 %, subthreshold current ×4.8 | as stated |
| 9 | Body bias | Doping 10¹⁶ to 10¹⁷ cm⁻³ | gmb/gm rises about 3× | 0.080 to 0.267 |
| 10 | Gate stack | tox halved at fixed overdrive | Current about 2×, γ halves | 379 to 724 µA; γ 0.167 to 0.083 |
| 11 | Gate stack | SiO₂ to HfO₂ at fixed overdrive | Current rises, at most 5.6×, less in practice | 379 to 1454 µA (3.8×) |
| 12 | Gate stack | Work function +0.3 eV | Vth +0.3 V, current falls about 5× | 108 to 21 µA |
| 13 | Gate stack | Positive oxide charge 10¹² cm⁻² | Vth falls by qNf/Cox | 0.488 V to 0.024 V |
| 14 | Doping | Body doping 10¹⁶ to 10¹⁷ cm⁻³ | Vth +0.4 V, current falls about 5× | 387 to 77 µA |
| 15 | Short channel | L from 1 µm to 100 nm at fixed overdrive | Current rises about 4.7×, not 10× | 100 to 471 µA |
| 16 | Short channel | Overdrive doubled in a velocity-saturated device | Current rises about 2.5× | 2.49× (3.27× without velocity saturation) |
| 17 | Short channel | Vds from 1 to 3 V in saturation | Current rises about 14 % (channel-length modulation) | 1673 to 1908 µA |
| 18 | Short channel | Vds from 50 mV to 1 V, off state, 45 nm | Vth falls about 90 mV, leakage up about 45× | 0.424 to 0.334 V; 45.5× |
| 19 | Parasitics | Lightly doped, shallow, long S/D | Id down about 80 %, gm down about 45 % | 259 to 43 µA; 471 to 255 µS |
| 20 | Scaling | Width doubled | fT unchanged | 47.7 GHz at both widths |
| 21 | Analog trends | gm/Id from weak to strong inversion | Falls from about 34 V⁻¹ to about 1 V⁻¹ | 33.9 V⁻¹ at 0.1 V; 1.08 V⁻¹ at 2 V |
| 22 | Analog trends | L from 180 nm to 1 µm at fixed overdrive | Intrinsic gain rises about 11× | 6.8 to 77 |
| 23 | Scaling trends | L from 360 nm to 90 nm at fixed overdrive | fT rises about 10×, between 1/L and 1/L² | 15.5 to 150 GHz |
| 24 | Power and speed | Vth lowered by 0.1 V | Ion +26 %, Ioff ×31 | 1.26× and 31.4× |
| 25 | Power and speed | Vdd halved from 1.8 V to 0.9 V | Ion falls to 19 %, leakage falls about 11× | 645 to 121 µA; leakage ×0.088 |
| 26 | Scaling trends | L from 1 µm to 90 nm at Vds = 50 mV | Vth falls about 0.13 V (roll-off) | 0.551 V to 0.422 V |
| 27 | Scaling trends | tox from 3 nm to 1.5 nm at L = 100 nm | DIBL falls about 40 % | 270 to 157 mV/V |
| 28 | Subthreshold | tox from 10 nm to 1 nm | Swing falls towards, not below, 60 mV/decade | 81, 66, 62 mV/decade |
| 29 | Capacitance | Vds from 20 mV to 5 V at Vgs = 3 V | Cgs rises from 0.5 to about 0.7, Cgd collapses | 0.496 to 0.702; 0.493 to 0.001 |
| 30 | Capacitance | Gate in accumulation | Cgb carries all of Cox·W·L | Cgb = 1.000 |
| 31 | Mobility | Vgs from 1 V to 3 V | μeff falls about 28 % | 672 to 483 cm²/V·s |
| 32 | Scaling trends | Vdsat at 1 V overdrive, 2 µm against 100 nm | About 0.47 V against 0.82 V | 0.472 V and 0.817 V |
| 33 | Analog trends | Early voltage when L doubles | VA doubles each time | 14.3, 26.7, 51.2 V |
| 34 | Scaling trends | Cgd/Cgs in saturation, L from 1 µm to 45 nm | Rises from about 2 % to about 29 % | 2.3 % to 29.0 % |
| 35 | Analog trends | gmb/gm for Vbs from 0 to −3 V | Falls by about half | 0.101 to 0.052 |

The thirty-three questions that run in the simulator use these starting devices: the long-channel textbook device (L = 2 µm, W = 10 µm, tox = 10 nm, N = 10¹⁶ cm⁻³, φm = 4.6 eV), the default 180 nm device, and the 45 nm high-κ preset.

---

## 10. Files

| File | What it is |
|---|---|
| `mosfet-lab.html` | the planar MOSFET simulator (one self-contained page) |
| `README.md` | this document |
