# PN Junction

EE 216 Interactive Demo, Hannah Hong

## Description

This demo shows the energy band diagram of a silicon pn junction and how electrons and holes move across it in equilibrium, forward bias, and reverse bias. You can change the applied voltage V (−2 V to forward bias), the doping on each side (N_a, N_d), and the temperature T.

Electrons (blue dots) move along E_C and holes (red circles) move along E_V:

- **Orange = diffusion.** Majority carriers with enough energy climb over the barrier.
- **Green = drift.** Minority carriers reach the edge of the depletion region and get swept down the barrier by the field.
- **Grey = carriers that don't have enough energy and roll back.**

The band diagram, the depletion width, the diffusion and drift current bars, and the net current J all update as you change the inputs.

## What to look for

- **Equilibrium:** diffusion and drift are equal and opposite, so J = 0 even though carriers keep crossing.
- **Forward bias:** the barrier drops to q(V₀ − V), so diffusion grows as e^(V/V_T) while drift stays the same. The current gets large, about ×10 for every 60 mV at 300 K.
- **Reverse bias:** the barrier grows to q(V₀ + |V|), so diffusion shuts off. Only drift is left, and it is limited by the number of minority carriers, so J levels off at −J_s.
- **Doping:** the lightly doped side has most of the depletion width, and when the two dopings are very different it also supplies most of J_s.

## Equations

| Quantity | Equation |
|---|---|
| Thermal voltage | V_T = kT/q |
| Intrinsic density | n_i(T) = 10¹⁰ (T/300)^(3/2) exp[−(E_G/2k)(1/T − 1/300)] cm⁻³ |
| Built-in voltage | V₀ = V_T ln(N_a N_d / n_i²) |
| Depletion width | W = √[ (2ε(V₀ − V)/q)(1/N_a + 1/N_d) ] |
| Width on each side | x_n = W N_a/(N_a + N_d), x_p = W N_d/(N_a + N_d) |
| Peak field | E_max = q N_d x_n / ε |
| Saturation current | J_s = q n_i² [ D_n/(L_n N_a) + D_p/(L_p N_d) ], with L = √(Dτ) |
| Diffusion and drift | J_diff = J_s e^(V/V_T), J_drift = J_s |
| Net current | J = J_s (e^(V/V_T) − 1) |

## Assumptions

- Silicon: ε = 11.7 ε₀, E_G = 1.12 eV (kept constant with T), n_i(300 K) = 10¹⁰ cm⁻³.
- Step junction, uniform doping, 1-D, depletion approximation.
- Ideal (Shockley) long diode with low-level injection.
- D_n = 35 cm²/s, D_p = 12 cm²/s, τ = 1 µs, all fixed.
- Ignored: generation and recombination in the depletion region, series resistance, and breakdown.
- Forward bias is limited (0.65 V for the default doping) so the depletion approximation and low-level injection still hold.
- The animation is qualitative. Crossing rates follow the real electron and hole currents, but the diffusion rate is capped in forward bias so the screen doesn't flood. The numbers shown are the real values.

## Example Hand Calculation

Default case: N_a = 10¹⁷ cm⁻³, N_d = 10¹⁶ cm⁻³, T = 300 K, V_T = 0.02585 V.

| Quantity | Hand calculation | Demo |
|---|---|---|
| V₀ | 0.02585 × ln(10³³/10²⁰) = 0.774 V | 0.774 V |
| W at 0 V | √[2(1.036×10⁻¹²)(0.774)/(1.602×10⁻¹⁹) × 1.1×10⁻¹⁶] = 0.332 µm | 0.332 µm |
| W at −1 V | 0.332 × √(1.774/0.774) = 0.502 µm | 0.502 µm |
| J_s | L_n = 59 µm, L_p = 35 µm → 6.5×10⁻¹² A/cm² | 6.5×10⁻¹² A/cm² |
| J at +0.6 V | 6.5×10⁻¹² × e^(0.6/0.02585) = 0.078 A/cm² | 0.0781 A/cm² |

Known result: the current should rise about ×10 per 60 mV. In the demo, 0.54 V → 0.60 V takes J from 7.7×10⁻³ to 0.0781 A/cm², a factor of 10.2.

## LLM use

I used Claude (Anthropic) to help write the HTML/JavaScript.

## How to run

Open `index.html` in a browser. No installation or server needed.
