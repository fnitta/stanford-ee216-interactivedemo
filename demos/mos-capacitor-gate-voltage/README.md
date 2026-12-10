# MOS capacitor: where does the gate voltage go?

**Author:** Zara Jahan · EE 216 extra-credit interactive demo

## How to run
Unzip the folder and open `index.html` in any modern browser. It needs no server, internet connection or API key. The page loads `mosphysics.js` (the physics) and `app.js` (the drawing) by relative path.

## Description
A MOS capacitor is a metal–semiconductor contact with an insulator in between. This demo shows how the gate voltage beyond the work-function offset, V − Φ_MS/q, divides into a drop across the dielectric (φ_ox) and band bending in the silicon (φ_s), and why that split changes from accumulation through depletion to inversion.

**Inputs (with units):**
- substrate doping N_A (cm⁻³, log scale)
- gate dielectric: SiO₂, Al₂O₃ or HfO₂
- dielectric thickness x_ox (nm)
- gate work function Φ_M (eV)
- fixed interface charge Q_f/q (10¹¹ cm⁻²)
- gate voltage V_G (V)
- a switch that removes the dielectric, turning the structure into a Schottky contact

**Outputs:**
- metric cards: regime, V_FB, V_T, x_d, φ_s, ℰ_ox / ℰ_s, sheet charge, C_HF / C_LF
- a voltage-split bar
- a device cross-section showing the charges and the field lines between them
- five plot tabs on a shared depth axis: charge, field, potential, energy bands, and C–V
- a "Look for / Why" box that explains the current trend
- eight preset cases
- a CSV download of whatever is plotted

## Model (p-type Si, 300 K)
- φ_f = (kT/q) ln(N_A/n_i)
- Φ_S = χ_Si + E_G/2 + qφ_f
- Φ_MS = Φ_M − Φ_S
- C_ox = κε₀/x_ox
- V_FB = Φ_MS/q − Q_f/C_ox
- Voltage split: V − Φ_MS/q = φ_ox + φ_s, where φ_ox = Q_G/C_ox.
- Gauss's law at the interface: ε_s ℰ_s − ε_ox ℰ_ox = Q_f (positive Q_f makes the field step up into the Si).
- **Accumulation** (V < V_FB): Q_acc = C_ox(V_FB − V), φ_s ≈ 0.
- **Depletion** (V_FB < V < V_T):
  - x_d = (ε_s/C_ox)[√(1 + 2C_ox²(V − V_FB)/(qN_Aε_s)) − 1]
  - φ_s = qN_A x_d²/(2ε_s)
  - φ(x) = qN_A(x_d − x)²/(2ε_s)
- **Inversion** (V > V_T):
  - φ_s = 2φ_f
  - x_d,max = √(4ε_sφ_f/(qN_A))
  - V_T = V_FB + 2φ_f + qN_A x_d,max/C_ox
  - Q_inv = C_ox(V − V_T)
- **C–V:**
  - accumulation: C = C_ox
  - depletion: 1/C = 1/C_ox + x_d/ε_s
  - flat band: C_FB = series combination of C_ox and ε_s/L_D, with L_D = √(ε_s kT/(q²N_A))
  - inversion, high frequency: C_min uses x_d,max
  - inversion, low frequency: C returns to C_ox
- **No dielectric (Schottky):** φ_s = V − Φ_MS/q, x_d = √(2ε_sφ_s/(qN_A)), C = ε_s/x_d.

## Assumptions
- One-dimensional structure; uniform N_A; full ionization; nondegenerate statistics.
- Constants: n_i = 10¹⁰ cm⁻³, ε_s = 11.7ε₀, χ_Si = 4.05 eV, E_G = 1.12 eV, E_i at midgap.
- Depletion approximation, with a sharp switch to inversion at φ_s = 2φ_f.
- Mobile charges are treated as zero-thickness sheets.
- The dielectric is ideal: no current, so E_F stays flat in the silicon.
- Q_f is a sheet at the interface. Oxide bulk charge, mobile ions and interface traps are ignored.
- The flat-band C_FB is shown only as a marker. The plotted curves use the depletion approximation, so they jump from C_ox at V_FB.
- Values of χ, κ and E_G for the dielectrics are typical textbook values.
- The Schottky mode covers only the depleted (reverse-bias) case.

## Sources
- EE 216 original lecture notes by Prof. Dan Congreve, "MOS capacitors": pp. 3–9 (electrostatics, regimes, V_FB, V_T), pp. 10–13 (C–V), pp. 14–15 (oxide and fixed charge).
- EE 216 original lecture notes by Prof. Dan Congreve, "Metal–semiconductor contacts": pp. 5–7 (Schottky depletion and capacitance).
- R. F. Pierret, *Semiconductor Device Fundamentals*, chapters 16–18 (MOS fundamentals and C–V).

## Check against a hand calculation
Inputs: N_A = 10¹⁷ cm⁻³, 10 nm SiO₂, Φ_M = 4.10 eV, Q_f = 0.

| Quantity | Hand calculation | Demo shows |
|---|---|---|
| φ_f | 0.02585·ln(10⁷) = 0.417 V | 0.417 V |
| Φ_S | 4.05 + 0.56 + 0.417 = 5.027 eV | — |
| V_FB | 4.10 − 5.027 = −0.927 V | −0.93 V |
| C_ox | 3.9·8.854×10⁻¹⁴ / 10⁻⁶ = 3.45×10⁻⁷ F/cm² | 345 nF/cm² |
| x_d,max | √(4·1.035×10⁻¹²·0.417 / (1.602×10⁻¹⁹·10¹⁷)) = 1.04×10⁻⁵ cm | 104 nm |
| qN_A x_d,max/C_ox | 1.66×10⁻⁷ / 3.45×10⁻⁷ = 0.482 V | 0.48 V |
| V_T | −0.927 + 0.833 + 0.482 = 0.388 V | 0.39 V |
| ℰ_ox/ℰ_s | ε_s/ε_ox = 11.7/3.9 | 3.0 |

Fixed charge: Q_f/q = 5×10¹¹ cm⁻² gives ΔV_FB = −qQ_f/C_ox = −(1.602×10⁻¹⁹·5×10¹¹)/3.45×10⁻⁷ = −0.232 V. The demo moves V_FB from −0.93 V to −1.16 V. This matches the oxide-charge example on p. 15 of Prof. Congreve's MOS capacitors notes (ΔV_FB ≈ −0.2 V).

The code also checks itself: φ_ox + φ_s equals V − Φ_MS/q at every bias. This was tested in Node at 601 biases with no mismatch.

## LLM use
I used Claude (Anthropic, Claude Opus 5.5) throughout:
- It explained MOS electrostatics while I studied the course notes; this topic was the one I found most confusing, which is why I chose it.
- It wrote the JavaScript physics module and the interactive page.
- It drafted this README and the in-page description.

I chose the concept and the features. I checked the equations against Prof. Congreve's MOS capacitors notes and checked the numbers against the hand calculation above.
