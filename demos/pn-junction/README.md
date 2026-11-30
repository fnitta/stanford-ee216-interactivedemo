# pn junction

By Frederick U. Nitta

Explore how doping and applied voltage change the depletion region of an abrupt silicon pn junction. Compare equilibrium with reverse bias, then make the two doping concentrations unequal. The lightly doped side should contain more of the depletion region. Switch between charge, electric field, and potential to connect the three views.

## Run

Open `index.html` in a web browser. All files needed to run this demo are contained in this folder. No installation or build is required.

## Model and assumptions

At 300 K, the model uses:

- `V_T = kT/q = 0.025852 V` and `n_i = 10^10 cm^-3`.
- `V_bi = V_T ln(N_A N_D / n_i^2)`.
- `W = sqrt[(2 epsilon_s/q)(1/N_A + 1/N_D)(V_bi - V)]`.
- `x_p = W N_D/(N_A + N_D)` and `x_n = W N_A/(N_A + N_D)`.
- `rho = -q N_A` on the depleted p side and `rho = +q N_D` on the depleted n side; `dE/dx = rho/epsilon_s` and `E = -d(phi)/dx`.
- `|E_max| = 2(V_bi - V)/W` and depletion capacitance per area `C' = epsilon_s/W`.

Here `q = 1.602176634e-19 C` and `epsilon_s = 11.7 × 8.8541878128e-14 F/cm`. Doping is in `cm^-3`; calculations use centimeters internally and display widths in micrometers. Positive `V` is forward bias. The p-side neutral potential is the zero reference; the n-side neutral potential is `V_bi - V`.

This one-dimensional depletion approximation assumes an abrupt junction, complete dopant ionization, nondegenerate carriers, and negligible mobile charge inside depletion. It is an electrostatic model: it does not calculate diode current, breakdown, tunneling, or strong forward injection. High doping and high fields can reduce its accuracy. The forward-bias control retains at least a 0.15 V barrier, which does not guarantee low injection.

## Source

EE 216, `261105 - ideal pn diode.pdf`, pp. 2–5. The numerical model also references `HW 5 Solutions.pdf`, pp. 1–3, and `EE 216 HW6.pdf`, pp. 2–3. These course documents are references and are not included in the public demo.

## Verified check

For `N_A = N_D = 10^16 cm^-3` and `V = 0`, substitution into the equations gives `V_bi = 0.714317 V`, `W = 0.429821 µm`, and `x_p = x_n = 0.214911 µm`. The local model returns these values; it also gives `|E_max| = 33.2379 kV/cm` and `C' = 24.1017 nF/cm^2`.

As a comparison, changing only the bias to `-2 V` increases `W` to `0.837862 µm`. For equal doping, the two depleted widths remain equal.

## LLM use

ChatGPT 6.2 generated the entire demo, including the model, code, and writeup.
