# Long/short-channel MOSFET interactive simulation

Luke Qiao, EE 216 interactive demo extra credit. Open `index.html` to run simulation.

Math in this file is inline LaTeX (`$...$`). GitHub, VS Code preview and Obsidian render it.

## Description

An interactive NMOS for learning short-channel effects. Slide $L$, $V_{\mathrm{GS}}$, $V_{\mathrm{DS}}$, the oxide thickness $x_{\mathrm{ox}}$ and the body doping $N_A$, and a 2-D device solver redraws the transistor, its band diagram, its barrier or current against a long channel, and its I-V curves. A bar at the top names the operating region (off, triode, saturation). Six guided steps walk through it.

## The trends to look for

1. **Off, shorter $L$ leaks more.** Source and drain pull the barrier down ($V_T$ roll-off, Lecture 10, p. 11), and $V_{\mathrm{DS}}$ pulls it further (DIBL, p. 12). Leakage goes as $e^{-\Phi_B/kT}$, about 10 times per 60 mV (Long channel II, pp. 12 to 13). At 50 nm the barrier is 231 meV lower than at 1 µm. Steps 1 to 3.
2. **On, shorter $L$ falls short of $1/L$.** Once $V_{\mathrm{DS}}/L$ passes $E_c = v_{\mathrm{sat}}/\mu = 4$ V/µm, electrons hit $v_{\mathrm{sat}}$ and stop speeding up (Lecture 10, pp. 4 to 5). At 50 nm that cuts the current 77%, and the channel saturates without pinching off. Steps 5 and 6.
3. **Thinner oxide fixes it.** The gate sits closer and holds the barrier up (Lecture 10, p. 21). At 50 nm, 1.5 nm oxide instead of 3 nm ($N_A$ raised to $3 \times 10^{18}\ \mathrm{cm^{-3}}$ to keep $V_T$ near 0.4 V) cuts the leakage 512 times. Step 4.

## Model and equations

2-D Poisson over the cross-section, with Boltzmann statistics:

$$\nabla\cdot(\varepsilon\nabla\psi) = -q\,(p - n + N_D - N_A), \qquad p = n_i\,e^{-q\psi/kT}, \qquad n = n_i\,e^{q(\psi - \phi_n)/kT}$$

2-D electron continuity, $\nabla\cdot\mathbf{J}_n = 0$, with drift-diffusion $\mathbf{J}_n = q\mu_{\mathrm{eff}}\,n\,\mathbf{E} + qD_n\nabla n$, discretized with the Scharfetter-Gummel flux. Velocity saturation follows Lecture 10, p. 4, $\mu_{\mathrm{eff}} = \mu_n/(1 + E/E_c)$ with $E_c = v_{\mathrm{sat}}/\mu_n$. Poisson and continuity alternate (Gummel iteration) until they agree.

Derived quantities:

- Source barrier $\Phi_B = \max E_C$ in the channel $-\ E_C$ in the source. A fraction $e^{-\Phi_B/kT}$ of source electrons clears it (Long channel II, pp. 12 to 13).
- $V_T$ uses the course definition (MOS capacitors, p. 5), surface electrons equal to $N_A$, applied at the top of the 2-D barrier. The long-channel formula $V_T = V_{\mathrm{FB}} + 2\phi_f + \sqrt{4\varepsilon_s q N_A \phi_f}/C_{\mathrm{ox}}$ (p. 8) is shown next to it.
- $V_{\mathrm{DSsat}}$ comes from the velocity-saturated current (Lecture 10, p. 5)
  $$I_D = \mu C_{\mathrm{ox}}\frac{W}{L}\,\frac{(V_{\mathrm{OV}} - V_{\mathrm{DS}}/2)\,V_{\mathrm{DS}}}{1 + V_{\mathrm{DS}}/E_cL}.$$
  Setting $dI_D/dV_{\mathrm{DS}} = 0$ gives $V_{\mathrm{DSsat}} = E_cL\left(\sqrt{1 + 2V_{\mathrm{OV}}/E_cL} - 1\right)$.
- The long-channel reference current, gray in panels 3 and 4, is $I_D/W = \dfrac{\mu_n}{L}\displaystyle\int_0^{V_{\mathrm{DS}}} |Q_{\mathrm{inv}}(V)|\,dV$ with the exact 1-D MOS-capacitor charge (Long Channel MOSFETs, pp. 13 to 14). It has no short-channel effects and no velocity saturation.

## Assumptions

- Si at 300 K, $n_i = 10^{10}\ \mathrm{cm^{-3}}$, $\mu_n = 250\ \mathrm{cm^2/(V\cdot s)}$, $v_{\mathrm{sat}} = 10^7$ cm/s, $n^+$ poly gate.
- Abrupt $n^+$ source and drain at $10^{20}\ \mathrm{cm^{-3}}$, 20 nm deep, uniform p body. Source and body grounded.
- Electron current only. No interface traps, oxide charge, quantum effects, tunneling, series resistance or vertical-field mobility loss.

## Sources

- EE 216 lecture notes, "261117 - MOS capacitors", "261119 - Long Channel Mosfets", "261201 - Long channel II", "261203 - Short Channel" (Lecture 10).
- Y. Taur and T. H. Ning, Fundamentals of Modern VLSI Devices, Ch. 3.
- KaTeX 0.16 (MIT license, bundled in `assets/katex`) renders the math on the page offline.

## Check against a hand calculation

$N_A = 10^{18}\ \mathrm{cm^{-3}}$, $x_{\mathrm{ox}} = 3$ nm, $L = 1$ µm, so the 2-D solution should reduce to 1-D theory.

Off ($V_{\mathrm{GS}} = 0$, $V_{\mathrm{DS}} = 50$ mV), middle of the channel:

| Quantity | Hand or 1-D | 2-D demo |
|---|---|---|
| $\phi_f = 0.02585\ln(10^8)$ | 0.476 V | |
| Surface potential $\phi_s$, depletion approximation | 0.637 V | |
| $\phi_s$, exact 1-D | 0.64299 V | 0.64292 V |
| Barrier $V_{\mathrm{bi}} - \phi_s$, $V_{\mathrm{bi}} = 1.071$ V | 0.4285 eV | 0.4286 eV |
| Electrons over the barrier, $e^{-\Phi_B/kT}$ | 1 in $1.6 \times 10^7$ | 1 in $1.6 \times 10^7$ |

On ($V_{\mathrm{GS}} = 1.2$ V), velocity saturation off, against the long-channel integral:

| $V_{\mathrm{DS}}$ | Long-channel integral | 2-D demo |
|---|---|---|
| 0.05 V | 8.75 µA/µm | 8.92 µA/µm |
| 1.0 V | 53.0 µA/µm | 57.4 µA/µm |

The 2 to 8% excess is real 2-D physics. Electrons spill a few nm out of the $n^+$ regions, so the channel acts slightly shorter, and in saturation channel-length modulation adds current the 1-D integral cannot have.

$V_{\mathrm{DSsat}}$ by hand at $L = 1$ µm and $V_{\mathrm{OV}} = 0.79$ V. $E_cL = 4$ V, so $V_{\mathrm{DSsat}} = 4\left(\sqrt{1.395} - 1\right) = 0.72$ V, which matches the line the demo draws.

## LLM use

Claude (Anthropic, Claude Opus 5.5 in Claude Code) helped write the 2-D solver, the plotting code, and the HTML code. I checked the output against the 1-D solution, the long-channel integral and the hand calculations above.
