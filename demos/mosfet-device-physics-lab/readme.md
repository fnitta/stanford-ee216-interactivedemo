# MOSFET Device Physics Simulator 

An interactive web app for visualizing how an $n$-channel enhancement-mode MOSFET operates at room temperature ($T = 300\text{ K}$). You can adjust terminal voltages ($V_{GS}$, $V_{DS}$, $V_{BS}$) and device parameters ($N_A$, $x_{\text{ox}}$, $L$, $W$, $V_{FB}$, $\mu_e$) to see how they affect the 2D channel cross-section, vertical energy band diagram, $I$–$V$ curves, and spatial profiles along the channel in real time.

## Model Equations

The simulator uses standard $n$-channel MOSFET equations ($V_S = 0\text{ V}$, $V_{SB} = -V_{BS} \ge 0$) with silicon parameters at $300\text{ K}$ ($k_B T / q = 0.02585\text{ V}$, $n_i = 1.0 \times 10^{10}\text{ cm}^{-3}$, $\varepsilon_s = 11.7\varepsilon_0$, $\varepsilon_{\text{ox}} = 3.9\varepsilon_0$), following del Alamo's *Integrated Microelectronic Devices*:

### Electrostatics & Threshold Voltage
* **Oxide capacitance** (del Alamo Eq. 8.8):
  $$C_{\text{ox}} = \frac{\varepsilon_{\text{ox}}}{x_{\text{ox}}}$$
* **Bulk Fermi potential & threshold surface potential** (del Alamo Eqs. 8.15, 8.25):
  $$\phi_F = \frac{k_B T}{q} \ln\left(\frac{N_A}{n_i}\right), \qquad \phi_{sT} = 2\phi_F$$
* **Threshold voltage & body effect** (del Alamo Eqs. 8.28, 9.65):
  $$V_T = V_{FB} + 2\phi_F + \gamma\sqrt{2\phi_F - V_{BS}}, \qquad \gamma = \frac{\sqrt{2 q \varepsilon_s N_A}}{C_{\text{ox}}}$$
* **Depletion width** (del Alamo Eq. 8.26):
  $$x_d = \sqrt{\frac{2 \varepsilon_s \phi_s}{q N_A}}, \qquad x_{d\max} = \sqrt{\frac{2 \varepsilon_s (2\phi_F - V_{BS})}{q N_A}}$$

### Inversion Charge & Channel Potential
* **Inversion sheet-charge density** (del Alamo Eq. 9.11):
  $$Q_i(y) = -C_{\text{ox}}\left[V_{GS} - V_T - V(y)\right] \quad \text{for } V_{GS} > V_T,\; 0 \le y \le L_{\text{eff}}$$
* **Channel potential profile** (del Alamo Eq. 9.21):
  $$V(y) = (V_{GS} - V_T) - \sqrt{(V_{GS} - V_T)^2 - \left[2(V_{GS} - V_T)V_{DS,\text{eff}} - V_{DS,\text{eff}}^2\right]\frac{y}{L_{\text{eff}}}}$$

### Drain Current ($I_D$)
* **Accumulation** ($V_{GB} = V_{GS} - V_{BS} < V_{FB}$):
  $$I_D = 0$$
* **Subthreshold / weak inversion** ($V_{FB} \le V_{GB}$ and $V_{GS} \le V_T$, del Alamo Eq. 9.48):
  $$I_D = I_{D0} \exp\left(\frac{V_{GS} - V_T}{m k_B T / q}\right)\left(1 - e^{-q V_{DS} / k_B T}\right)$$
  where $m = 1 + \frac{C_{\text{dep}}}{C_{\text{ox}}}$ and $I_{D0} = \mu_e C_{\text{ox}} \frac{W}{L}(m - 1)\left(\frac{k_B T}{q}\right)^2$.
* **Linear / triode** ($V_{GS} > V_T$ and $V_{DS} < V_{DS\text{sat}}$, del Alamo Eq. 9.22):
  $$I_D = \mu_e C_{\text{ox}} \frac{W}{L}\left[(V_{GS} - V_T)V_{DS} - \frac{1}{2}V_{DS}^2\right]$$
  When velocity saturation is enabled ($v_{\text{sat}} = 10^7\text{ cm/s}$, $\mathcal{E}_{\text{crit}} = 2v_{\text{sat}}/\mu_e$, del Alamo Eq. 10.11), this is divided by $1 + \frac{V_{DS}}{\mathcal{E}_{\text{crit}} L}$.
* **Saturation** ($V_{GS} > V_T$ and $V_{DS} \ge V_{DS\text{sat}}$, del Alamo Eqs. 9.26, 9.75):
  $$I_{D\text{sat}} = \frac{1}{2}\mu_e C_{\text{ox}} \frac{W}{L}(V_{GS} - V_T)^2\left[1 + \lambda (V_{DS} - V_{DS\text{sat}})\right]$$
  With velocity saturation enabled (del Alamo Eqs. 10.14–10.15), $V_{DS\text{sat}} = \frac{(V_{GS}-V_T)\mathcal{E}_{\text{crit}}L}{(V_{GS}-V_T) + \mathcal{E}_{\text{crit}}L}$ and:
  $$I_{D\text{sat}} = W C_{\text{ox}}\left(V_{GS} - V_T - V_{DS\text{sat}}\right)v_{\text{sat}}\left[1 + \lambda (V_{DS} - V_{DS\text{sat}})\right]$$

### Small-Signal Parameters
* **Transconductance & output conductance** (del Alamo Eqs. 9.57, 9.59):
  $$g_m = \left.\frac{\partial I_D}{\partial V_{GS}}\right|_{V_{DS}, V_{BS}}, \qquad g_o = \left.\frac{\partial I_D}{\partial V_{DS}}\right|_{V_{GS}, V_{BS}}$$

## Assumptions

* **Gradual-channel approximation (GCA):** Lateral field variations along the channel are small compared to the vertical gate field up to the pinch-off point $y = L_{\text{eff}}$.
* **Sheet-charge approximation:** The inversion layer is treated as an infinitesimally thin sheet at the $\text{Si}/\text{SiO}_2$ interface.
* **Ideal MOS electrostatics:** Uniform substrate doping $N_A$, no oxide trapped charge, and Boltzmann carrier statistics at $300\text{ K}$.
* **Pure drift above $V_T$, pure diffusion below $V_T$:** Strong inversion is modeled with drift current, while subthreshold conduction is modeled purely by diffusion.
* **No parasitic series resistance or $V_T$ roll-off:** Source/drain contact resistance and 2D short-channel $V_T$ shifts (DIBL/charge sharing) are omitted.

## Hand Calculation Check

Using the saturation preset ($N_A = 1.0 \times 10^{17}\text{ cm}^{-3}$, $x_{\text{ox}} = 4.0\text{ nm}$, $L = 1.00\;\mu\text{m}$, $W = 5.0\;\mu\text{m}$, $V_{FB} = -0.80\text{ V}$, $\mu_e = 400\text{ cm}^2/\text{V}\cdot\text{s}$, $V_{GS} = 1.50\text{ V}$, $V_{DS} = 2.10\text{ V}$, $V_{BS} = 0.00\text{ V}$, CLM $\lambda = 0.045\text{ V}^{-1}$, velocity saturation off):

1. **Oxide capacitance & Fermi potential:**
   $$C_{\text{ox}} = \frac{3.9 \times 8.854 \times 10^{-14}}{4.0 \times 10^{-7}} = 8.633 \times 10^{-7}\text{ F/cm}^2, \qquad \phi_F = 0.025852 \ln\left(\frac{10^{17}}{10^{10}}\right) = 0.4167\text{ V}$$
2. **Threshold & saturation voltage:**
   $$\gamma = \frac{\sqrt{2(1.602 \times 10^{-19})(11.7 \times 8.854 \times 10^{-14})(10^{17})}}{8.633 \times 10^{-7}} = 0.2111\text{ V}^{1/2}$$
   $$V_T = -0.80 + 0.8334 + 0.2111\sqrt{0.8334} = 0.226\text{ V}, \qquad V_{DS\text{sat}} = 1.50 - 0.226 = 1.274\text{ V}$$
3. **Drain current & transconductance:**
   $$I_D = \frac{1}{2}(400)(8.633 \times 10^{-7})\left(\frac{5.0}{1.0}\right)(1.274)^2\left[1 + 0.045(2.10 - 1.274)\right] = 1.453\text{ mA}$$
   $$g_m = (400)(8.633 \times 10^{-7})(5.0)(1.274)(1.0372) = 2.28\text{ mS}$$

These values match the readouts in the app.

## LLM Usage

I used Google Gemini to build the single-file HTML with real-time JavaScript physics solver.