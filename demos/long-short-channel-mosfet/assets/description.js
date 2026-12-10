// What to notice in each panel. These are the three trends of the demo, placed where you see them.
const panelKeys = {
  device: 'Shorter L lets the source and drain depletion take over the channel, so the gate loses control. A thinner oxide gives it back. At 50 nm, 1.5 nm oxide instead of 3 nm cuts the leakage 512 times (step 4).',
  bands: 'Off, leakage is electrons hopping this hump, about 10 times more for every 60 mV it drops. Shorter L pulls it down (roll-off), and V_{DS} pulls it further (DIBL). At 50 nm it is 231 meV lower than at 1 µm (steps 1 to 3).',
  budgetOff: 'Barrier lost = roll-off (taken by the junctions, even at 50 mV) + DIBL (taken by the drain voltage). Step 3 separates the two. Turn it on (steps 5 and 6) and this panel shows the on current instead, where velocity saturation cuts the 50 nm current 77%.',
  budgetOn: 'On, shorter L falls short of 1/L. Once V_{DS}/L passes E_{c} = 4 V/µm, electrons hit v_{sat} and stop speeding up. At 50 nm that cuts the current 77%, and the channel saturates without pinching off (steps 5 and 6).',
};

// Text between $...$ is LaTeX, rendered by the bundled KaTeX.
const demoDescription = [
  {
    label: 'What it is',
    text: String.raw`An interactive n-channel MOSFET for learning short-channel effects. Move $L$, $V_{\mathrm{GS}}$, $V_{\mathrm{DS}}$, $x_{\mathrm{ox}}$ and $N_A$, and a 2-D device solver redraws the transistor (panel 1), its band diagram (panel 2), its barrier or current against a long channel (panel 3), and its I-V curves (panel 4). The bar at the top says whether it is off, in triode or in saturation, and why. Click steps 1 to 6 for a guided tour.`
  },
  {
    label: 'Model',
    text: String.raw`2-D Poisson with Boltzmann statistics, $\nabla\cdot(\varepsilon\nabla\psi) = -q\,(p - n + N_D - N_A)$, solved together with 2-D electron drift-diffusion, $\nabla\cdot\mathbf{J}_n = 0$ with $\mathbf{J}_n = q\mu_{\text{eff}}\,n\,\mathbf{E} + qD_n\nabla n$. Velocity saturation enters as $\mu_{\text{eff}} = \mu_n/(1 + E/E_c)$ (Lecture 10, p. 4). The barrier $\Phi_B$ is the top of $E_C$ along the surface minus $E_C$ in the source. The gray long-channel reference is $I_D/W = \frac{\mu_n}{L}\int_0^{V_{\mathrm{DS}}} |Q_{\text{inv}}(V)|\,dV$ with the exact 1-D MOS-capacitor charge.`
  },
  {
    label: 'Assumptions',
    text: String.raw`Si at 300 K, $\mu_n = 250\ \text{cm}^2/(\text{V}\cdot\text{s})$, $v_{\mathrm{sat}} = 10^7\ \text{cm/s}$, $n^+$ poly gate, abrupt $10^{20}\ \text{cm}^{-3}$ source and drain, uniform p body, source and body grounded. Electron current only. No traps, oxide charge, quantum effects, tunneling, series resistance or vertical-field mobility loss.`
  },
  {
    label: 'Sources',
    text: 'EE 216 lecture notes, MOS capacitors, Long Channel MOSFETs, Long channel II and Short Channel (Lecture 10). Taur and Ning, Fundamentals of Modern VLSI Devices, Ch. 3.'
  },
  {
    label: 'Check',
    text: String.raw`At $L = 1\ \mu\text{m}$ the 2-D solver has to match 1-D theory. Off ($N_A = 10^{18}\ \text{cm}^{-3}$, $x_{\mathrm{ox}} = 3$ nm, $V_{\mathrm{GS}} = 0$), the barrier is 0.4286 eV against 0.4285 eV from the exact 1-D solution. On, with velocity saturation off, the current at $V_{\mathrm{DS}} = 50$ mV is 8.92 against 8.75 µA/µm from the long-channel integral.`
  },
  {
    label: 'LLM use',
    text: 'Claude (Anthropic, Claude Opus 5.5 in Claude Code) wrote the solver, the page and this writeup. The output was checked against 1-D theory and hand calculations.'
  },
];
