const demoDescription = [
  {
    label: 'Overview',
    text: 'Compare equilibrium, reverse bias, and unequal doping to see how depletion width, fixed charge, electric field, and potential change. The depletion region extends farther into the lightly doped side.'
  },
  {
    label: 'Model and assumptions',
    text: 'For an abrupt silicon junction at 300 K, V_bi = V_T ln(N_A N_D/n_i²) and W = √[(2ε_s/q)(1/N_A + 1/N_D)(V_bi − V)]. The p-side width is x_p = W N_D/(N_A + N_D), and the n-side width is x_n = W N_A/(N_A + N_D). Here V_T = 0.025852 V, n_i = 10¹⁰ cm⁻³, and ε_s = 11.7ε₀. Charge, field, and potential obey dE/dx = ρ/ε_s and E = −dφ/dx. The capacitance per area is C′ = ε_s/W. Positive bias is forward bias. The model assumes complete ionization, nondegenerate carriers, and the depletion approximation. It excludes diode current, breakdown, tunneling, and strong forward injection. High doping or fields can limit accuracy.'
  },
  {
    label: 'Source',
    text: 'EE 216, “261105 - ideal pn diode.pdf”, pp. 2–5. The numerical model also references “HW 5 Solutions.pdf”, pp. 1–3, and “EE 216 HW6.pdf”, pp. 2–3.'
  },
  {
    label: 'Check',
    text: 'For N_A = N_D = 10¹⁶ cm⁻³ and V = 0, both the equations and the demo give V_bi = 0.714317 V, W = 0.429821 µm, x_p = x_n = 0.214911 µm, and |E_max| = 33.2379 kV/cm. Changing only V to −2 V increases W to 0.837862 µm.'
  },
  {
    label: 'LLM use',
    text: 'ChatGPT 6.2 generated the entire demo, including the model, code, and writeup.'
  }
];
