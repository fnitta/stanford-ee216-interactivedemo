const demoDescription = [
  {
    label: 'Overview',
    text: 'A MOS capacitor is a gate electrode on an oxide on silicon. It is the core of every MOSFET. The gate voltage V_G sweeps the silicon surface through accumulation, depletion, and inversion. The measured small-signal capacitance C(V_G) shows each regime. The demo plots three standard C–V measurements: low frequency (quasi-static), high frequency with a slow DC sweep, and deep depletion (a fast DC sweep). Change the doping, oxide thickness, gate work function, and fixed oxide charge, then use "Hold as reference" to compare two devices on the same axes.'
  },
  {
    label: 'What to look for',
    list: [
      'Accumulation (V_G < V_FB for p-type): C → C_ox. Majority holes pile up in a sheet within a few nm of the oxide, so the device acts like a parallel-plate capacitor of thickness x_ox.',
      'Depletion: C drops. The AC charge now appears at the far edge of a depletion region of width x_d, which adds a series capacitance ε_s/x_d. As V_G rises, x_d grows and C falls.',
      'Inversion splits the three curves. At low frequency, thermal generation keeps up with the AC signal. The inversion layer then responds right at the surface, so C climbs back to C_ox. At high frequency the minority carriers cannot follow. x_d is pinned near x_d,max = √(4ε_s φ_f/qN), so C stays flat at C_min. In a fast sweep there is no time to build an inversion layer, so x_d keeps widening and C falls below C_min (deep depletion).',
      'Heavier doping gives a thinner x_d,max, so C_min/C_ox is higher and the dip is shallower. Heavier doping also gives a larger depletion charge, so V_T rises. Light doping shows the deepest dip.',
      'A thinner oxide gives a larger C_ox. The depletion charge then needs less gate voltage, so V_T moves toward V_FB and C_min/C_ox falls (the semiconductor term matters more).',
      'The gate work function and positive fixed charge N_f shift the whole curve sideways without changing its shape. ΔV_FB = −qN_f/C_ox. Positive oxide charge pushes an NMOS toward "normally on", as in the lecture.',
      'n-type substrate (PMOS body) gives the mirror image: accumulation at positive V_G and inversion at negative V_G, with V_T < V_FB.'
    ]
  },
  {
    label: 'Model and assumptions',
    text: 'Silicon at 300 K: kT/q = 0.025852 V, n_i = 10¹⁰ cm⁻³, χ = 4.05 eV, E_G = 1.12 eV (E_i at midgap), ε_s = 11.7ε₀, ε_ox = 3.9ε₀. φ_f = (kT/q)ln(N/n_i). Φ_S = χ + E_G/2 ± qφ_f. V_FB = (Φ_M − Φ_S)/q − qN_f/C_ox, with C_ox = ε_ox/x_ox. Rather than the piecewise depletion approximation, the demo solves the exact one-dimensional Poisson–Boltzmann charge relation. For a p-type body with band bending ψ: |Q_s| = √2 (ε_s kT/q)/L_D · F(ψ), F² = (e^(−βψ) + βψ − 1) + (n₀/p₀)(e^(βψ) − βψ − 1), L_D = √(ε_s kT/q²N), β = q/kT. The gate voltage is V_G = V_FB + ψ + sgn(ψ)|Q_s|/C_ox, solved for ψ by bisection. The low-frequency capacitance is C_ox in series with dQ_s/dψ. The high-frequency curve uses the DC ψ from full equilibrium, but its AC response keeps only the majority-carrier term (the inversion charge is frozen). Deep depletion drops the minority term from both the DC charge and the AC response. V_T in the readout is the lecture formula V_T = V_FB ± 2φ_f ± √(4ε_s qNφ_f)/C_ox. An n-type body is solved as the mirror image. Assumptions: uniform doping, full ionization, nondegenerate (Boltzmann) statistics, no interface traps (D_it = 0), no gate depletion or quantum confinement, and an ideal leak-free oxide. Deep depletion assumes no nearby source of minority carriers. Results become approximate for x_ox below about 2 nm or for very strong accumulation and inversion, where quantum effects and degeneracy matter.'
  },
  {
    label: 'Source',
    text: 'EE 216 lecture notes, "261117 - MOS capacitors.pdf", pp. 5–15 (regimes, V_FB, V_T, C–V by region, LF/HF/deep depletion, fixed-charge shift), and "261119 - Long Channel Mosfets.pdf", pp. 2–7. The exact charge function follows the standard treatment in J. del Alamo, Integrated Microelectronic Devices (course text, Ch. 8) and S. M. Sze & K. K. Ng, Physics of Semiconductor Devices, 3rd ed., Ch. 4.'
  },
  {
    label: 'Check',
    text: 'p-Si with N_A = 10¹⁷ cm⁻³, x_ox = 10 nm, n⁺ poly gate, N_f = 0. By hand: C_ox = 345.3 nF/cm², φ_f = 0.4167 V, V_FB = 4.05 − 5.0267 = −0.9767 V, x_d,max = 103.8 nm, and V_T = −0.9767 + 0.8334 + 0.4817 = 0.3383 V. The demo reports the same values. At V_G = V_FB the model gives C/C_ox = 0.6988, which matches the flat-band result C_FB = (1/C_ox + L_D/ε_s)⁻¹ with L_D = 12.93 nm. The lecture example (x_ox = 10 nm, N_f = 5 × 10¹¹ cm⁻²) gives ΔV_FB = −0.232 V, consistent with the "≈ −0.2 V" in the notes. The HF floor (read 2 V above V_T) is C_min/C_ox = 0.211 versus 0.224 from the depletion approximation. The exact model includes the kT/q tail of the depletion edge and lets φ_s sit slightly above 2φ_f.'
  },
  {
    label: 'LLM use',
    text: 'Claude (Anthropic, Claude Opus 5.5) was used to help implement the code, based on the EE 216 lecture notes. All numbers in the Check section were verified against an independent hand calculation (see README).'
  }
];
