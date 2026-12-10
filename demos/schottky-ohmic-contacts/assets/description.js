const demoDescription = [
  {
    label: 'Overview',
    text: 'A metal on a semiconductor makes either a rectifying Schottky contact or an ohmic contact. Change doping, metal, pinning and bias, and watch carriers try to cross: teal go over the barrier, violet tunnel through it, gray turn back.'
  },
  {
    label: 'What to look for',
    text: 'Pinning, not the metal, sets the barrier: when pinned, qφ_B = 2E_G/3 ≈ 0.75 eV in Si for any Φ_M. At light doping the barrier is wide, so carriers must go over it and the contact rectifies. Heavy doping keeps the barrier just as tall but raises ℰ_max and shrinks x_d, so Θ grows and the contact turns ohmic. Ge pins at E_V, so Ni is rectifying on n-Ge but ohmic on p-Ge.'
  },
  {
    label: 'Model',
    text: 'E_C − E_F = kT ln(N_C/N); Φ_S = χ + (E_C − E_F). Ideal: qφ_Bn = Φ_M − χ; pinned: qφ_Bn = E_C − E_CNL (E_CNL = E_V + E_G/3 in Si, E_V in Ge); qφ_Bp = E_G − qφ_Bn; qφ_bi = Φ_M − Φ_S. x_d = √(2ε_s(φ_bi − V)/qN), ℰ_max = qNx_d/ε_s, φ(x) = qN(x_d − x)²/2ε_s. Thermionic: J = A*T²e^(−qφ_B/kT)(e^(qV/kT) − 1). Tunneling: J = qvnΘ, v = √(kT/2πm*), Θ = exp[−(4/3)√(2qm*)φ_B^(3/2)/(ħℰ_max)]. ρ_c = (kT/q)/J₀ for each path, with the two paths in parallel.'
  },
  {
    label: 'Assumptions',
    text: '300 K, 1D, uniform doping, full ionization, Boltzmann statistics, depletion approximation, A* = 120 A cm⁻² K⁻². Tunneling uses the lecture triangular barrier and acts as an ohmic resistance in parallel with the diode. No image-force lowering or series resistance. Positive V is forward bias. The animation shows tunneling at Θ^⅓ so rare events are visible; the odds printed under the plot are the real ones.'
  },
  {
    label: 'Source',
    text: 'EE 216, "261111 - metal-semiconductor contacts.pdf", pp. 2–14, and "260929 - Carriers.pdf".'
  },
  {
    label: 'Check',
    text: 'Pinned n-Si, N_D = 10¹⁶ cm⁻³, V = 0: by hand, qφ_B = 0.747 eV, qφ_bi = 0.541 eV, x_d = 264.5 nm and J_S = 3.09 × 10⁻⁶ A/cm². The demo matches. A more in-depth check is included in the README.'
  },
  {
    label: 'LLM use',
    text: 'The code, writeup, and page display were written with assistance from Claude (Claude Opus 5.5, Anthropic). Outputs were checked by hand against the EE 216 lecture equations.'
  }
];
