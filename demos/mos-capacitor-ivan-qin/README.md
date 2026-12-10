# MOS capacitor
Ivan Qin

## Description

**Overview.** Move the gate voltage to take a P-type MOS capacitor through accumulation, depletion, and inversion. The band diagram, charge plots, and C–V curve update together. Change the doping and oxide thickness to see how V_fb, V_t, and the C–V curve shift.

**Model and assumptions.** N⁺ poly-Si gate on P-type Si at 300 K.
- Flat band: V_fb = −(E_g/2q + φ_B), where φ_B = (kT/q) ln(N_a/n_i)
- Gate voltage: V_g = V_fb + φ_s + V_ox, where V_ox = −Q_sub/C_ox and C_ox = ε_ox/T_ox
- Accumulation: φ_s ≈ 0, Q_acc = −C_ox(V_g − V_fb), C = C_ox
- Depletion: φ_s = qN_aW_dep²/2ε_s, C = C_ox/√(1 + 2C_ox²(V_g − V_fb)/qN_aε_s)
- Threshold: φ_s = 2φ_B, V_t = V_fb + 2φ_B + √(qN_a·2ε_s·2φ_B)/C_ox
- Inversion: W_dep = W_dmax = √(2ε_s·2φ_B/qN_a), Q_inv = −C_ox(V_g − V_t). C = C_ox (quasi-static) or (1/C_ox + W_dmax/ε_s)⁻¹ (high frequency)

Constants: kT/q = 0.02585 V, n_i = 10¹⁰ cm⁻³, E_g = 1.12 eV, Si–SiO₂ barrier = 3.1 eV, ε_s = 11.9ε₀, ε_ox = 3.9ε₀. The model uses the depletion approximation and treats the surface and gate charges as thin sheets. It ignores oxide charge, poly-gate depletion, quantum effects, and deep depletion. Plots are drawn to scale.

**Source.** C. Hu, *Modern Semiconductor Devices for Integrated Circuits*, Ch. 5 (Sections 5.1–5.6).

**Check.** For Hu Problem 5.8 (N_a = 5×10¹⁶ cm⁻³, T_ox = 10 nm), the hand calculation and the demo both give C_ox = 345.31 nF/cm², V_fb = −0.9587 V, W_dmax = 144.84 nm, and V_t = 0.1747 V. At V_g = 2 V, the high-frequency C = 60.08 nF/cm².

**LLM use.** Claude Opus 5.5 (Anthropic) helped generate the demo, including the model and code.
