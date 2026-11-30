const demoDescription = [
  {
    label: 'Overview',
    text: 'Hold lifetime fixed and compare unpassivated, passivated, and ideal surfaces. Lower surface recombination velocity preserves more excess holes near the surface. Change the lifetime and watch the depth axis rescale to five diffusion lengths.'
  },
  {
    label: 'Model and assumptions',
    text: 'For excess holes Δp = p − p₀, DΔp″ − Δp/τ + G = 0 with DΔp′(0) = SΔp(0) and Δp → Gτ in the bulk. Thus L = √(Dτ), α = Sτ/L, and Δp/(Gτ) = 1 − [α/(1 + α)]exp(−x/L). The diffusivity is 12.4 cm²/s, S is in cm/s, and the model converts lifetime from microseconds to seconds. The model assumes steady state, low injection, uniform generation, constant D and τ, negligible drift, a planar surface, and semi-infinite n-type material. Surface retention is the normalized excess hole concentration at x = 0.'
  },
  {
    label: 'Source',
    text: 'EE 216, “261022 - Diffusion 2.pdf”, pp. 4–5, for the surface boundary condition and steady carrier profile.'
  },
  {
    label: 'Check',
    text: 'With D = 12.4 cm²/s, τ = 1 µs, and S = 10⁴ cm/s, equation substitution and the local model give L = 35.2136 µm and Δp(0)/(Gτ) = 0.260430 (26.0430%). At the same lifetime, S = 200,000 cm/s gives 1.73022% and S = 50 cm/s gives 98.6000%. For S = 0, the normalized profile is 1 everywhere.'
  },
  {
    label: 'LLM use',
    text: 'ChatGPT 6.2 generated the entire demo, including the model, code, and writeup.'
  }
];
