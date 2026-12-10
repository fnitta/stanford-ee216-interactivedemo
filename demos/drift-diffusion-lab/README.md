# Drift–Diffusion Lab

## Description

**Overview.** Compare drift and diffusion by varying electric field, concentration gradient, temperature, and mobility. Watch electrons and holes move even when their net flux vanishes, and use the energy-band diagram to connect zero carrier current to a flat quasi-Fermi level. In the transient experiment, drift translates an injected pulse, diffusion broadens it, and recombination reduces its population.

**Model and assumptions.** The Einstein relation is D = μk_BT/q. Electron and hole current densities are J_n = qμ_n nE + qD_n dn/dx and J_p = qμ_p pE − qD_p dp/dx, with J_total = J_n + J_p. For exponential profiles n(x) = n₀ exp(g_n x) and p(x) = p₀ exp(g_p x), the individual balance fields are E_n = −(k_BT/q)g_n and E_p = +(k_BT/q)g_p. Band energies obey dE_C/dx = qE (in joules); E_Fn = E_C + k_BT ln(n/N_C) and E_Fp = E_V − k_BT ln(p/N_V). Particles follow Δx = vΔt + √(2DΔt)Z, where Z is standard normal, v_n = −μ_nE, and v_p = μ_pE. The Gaussian pulse has center vt, width σ = √(σ₀² + 2Dt), and integrated population proportional to exp(−t/τ). The model assumes one-dimensional, nondegenerate silicon, uniform field and temperature, constant mobility, reflecting particle boundaries, and an unbounded transient domain with first-order recombination. Profiles and fields are prescribed, not self-consistently solved; crossing counts are statistical. Velocity saturation is neglected.

**Source.** EE 216, “261013 - Drift.pdf”, pp. 2–6; “261020 - Diffusion.pdf”, pp. 1–3; “261022 - Diffusion 2.pdf”, pp. 2–4; “261001 - Recombination.pdf”, pp. 2–3. The stochastic and Gaussian models follow from the constant-coefficient drift-diffusion equation.

**Check.** At T = 300 K, μ_n = 1000 cm²/(V·s), L = 1 μm, and n(L)/n(0) = 10 with n(0) = 10¹⁵ cm⁻³, both the equations and the demo give D_n = 25.852 cm²/s and E_n = −595.264 V/cm. At the midpoint, J_drift = −301.59 A/cm² and J_diff = +301.59 A/cm², yielding J_n = 0 and a flat electron quasi-Fermi level.

**LLM use.** OpenAI ChatGPT (GPT-6.2) assisted with research on transient carrier pulse injection, implementation, debugging, testing, and the README.
