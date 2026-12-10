# Fab Tool Visualizer

Open `index.html` in a browser to see how material, doping, and temperature affect the Fermi–Dirac distribution, carrier concentrations, and the Fermi level. Carrier Statistics is the main focus. It grew out of an EE 212 office-hours demonstration of carrier distributions at semiconductor process temperatures. Junction Maker lets you join two semiconductor regions and explore their band diagrams and electrostatics using the EE 216 depletion model.

## Start with silicon

1. In **Carrier Statistics**, select **Silicon** and **Uniform**. Set $N_D=10^{16}\ \mathrm{cm^{-3}}$ and $N_A=0$, then click **Apply**. Start at 300 K and move the temperature slider toward 1,000 K.
2. Watch $E_g$ decrease and $n_i$ rise. The smaller gap makes thermal excitation across the gap easier. As $n_i$ overtakes the net doping, $E_F$ moves toward the intrinsic level near midgap. The energy axis is $E-E_F$, so the Fermi–Dirac curve broadens around zero while the band edges show the shift of $E_F$ relative to the bands.
3. Try another material or select **Linear**, **Parabolic**, or **Gaussian** doping. For a graded profile, enter the peak doping, sample length, and end doping percentage, then click **Apply**. Move the position probe to compare local carrier statistics and enable **Show n and p** to see both concentrations across the sample. The spatial plot uses a log concentration axis, so a linear doping profile appears curved.
4. Use **Junction** to transfer the n-type material, doping, and profile to **Junction Maker**. Click **Right** to place it. Set $N_D=0$ and a nonzero $N_A$, then click **Left** to add the p-type region. Compare **Before contact** with the connected junction, then view charge density, electric field, and electrostatic potential. Carriers diffuse across the interface and recombine, leaving ionized dopants behind. Their electric field opposes further diffusion. Change the profiles or the bias to see how the depletion region responds.

## Equations and assumptions

### Carrier Statistics

- **Band gap and occupation.** Presets use $E_g(T)=E_g(0)-\alpha T^2/(T+\beta)$. The occupation is $f(E)=[1+\exp((E-E_F)/(k_BT))]^{-1}$ with $k_B=8.62\times10^{-5}\,\mathrm{eV/K}$. The optional Maxwell–Boltzmann curve uses $f(E)\approx\exp(-(E-E_F)/(k_BT))$ for $E-E_F\gg k_BT$.
- **Density of states and concentrations.** The 3D parabolic bands give $g_C(E)=4\pi(2m_e^*/h^2)^{3/2}\sqrt{E-E_C}$ and $g_V(E)=4\pi(2m_h^*/h^2)^{3/2}\sqrt{E_V-E}$ within their bands. The model integrates $n=\int_{E_C}^{\infty}g_Cf\,dE$ and $p=\int_{-\infty}^{E_V}g_V(1-f)\,dE$, then solves $n-p=N_D-N_A$. Intrinsic material has $n=p=n_i$. The displayed effective densities of states use $N_{C,V}=2(2\pi m_{e,h}^*k_BT/h^2)^{3/2}$.
- **Doping profiles.** Each entered concentration is multiplied by $g(u)$, where $u=x/L$ in Carrier Statistics and $u$ is distance from the interface divided by region length in Junction Maker. For end-to-peak doping ratio $r$, the four profiles are $1$, $1-(1-r)u$, $1-(1-r)u^2$, and $r^{u^2}$.
- Dopants are fully ionized. The graded sample uses local charge neutrality, which works best for slowly varying doping. The model omits freeze-out and band-gap narrowing and uses fixed density-of-states masses. The demo flags temperatures beyond a preset's gap-fit range.

### Junction Maker

Use Junction Maker to visualize qualitative trends in the bands, depletion charge, electric field, and potential. Only simple uniform-doping cases received basic numerical checks. The graded junction results have limited validation.

- The bulk work function is $\Phi=\chi+(E_C-E_F)$. Its left–right difference gives the signed built-in voltage $V_{bi}=(\Phi_L-\Phi_R)/q$. The numerical difference in eV gives $V_{bi}$ in volts. The remaining junction drop is $V_{bi}-(V_L-V_R)$.
- In the space-charge region, $\rho(x)\approx q[N_D(x)-N_A(x)]$. The model integrates $d(\epsilon\mathcal{E})/dx=\rho$ and $\mathcal{E}=-d\phi/dx$, with $q=1.6\times10^{-19}\,\mathrm{C}$ and $\epsilon=\epsilon_0\epsilon_r$, where $\epsilon_0=8.85\times10^{-14}\,\mathrm{F/cm}$. The depleted charges balance $\bigl(\int_{\mathrm{SCR}}\rho\,dx=0\bigr)$. A change in potential shifts each band edge by $-q\Delta\phi$ within a material.
- The p–n depletion approximation neglects mobile charge inside the depletion region and sets charge density and field to zero outside it. With graded doping, the connected model uses outer-edge doping to set the bulk Fermi levels. **Before contact** uses local charge neutrality in each isolated region. The connected model covers electrostatics with neutral bulk at each end and omits carrier transport.

## Sources and development

- The EE 212 office-hours demonstration inspired the interactive format. The EE 216 lectures on carrier statistics and p–n junctions supplied the notation, silicon band-gap parameters, and depletion approximation.
- Y. P. Varshni introduced the temperature-dependent gap equation used for the material presets. [Temperature dependence of the energy gap in semiconductors](https://doi.org/10.1016/0031-8914(67)90062-6)
- C. D. Thurmond supplied the germanium gap fit. M. B. Panish and H. C. Casey Jr. supplied the GaAs and GaP fits. [Thurmond](https://doi.org/10.1149/1.2134410), [Panish and Casey](https://doi.org/10.1063/1.1657024)
- The Ioffe Institute supplied supplementary III–V parameters, electron affinities, and relative permittivities. [NSM Archive](https://www.ioffe.ru/SVA/NSM/Semicond/index.html)
- **LLM use.** OpenAI Codex was used extensively to develop the numerical methods and interface, write and debug the Python and browser versions, run technical checks, and draft the documentation. The author chose the study goals and performed the hand calculation and browser comparison.

## Carrier Statistics hand check

The author checked silicon at **500 K** with a **1 µm linear n-type profile**, $N_A=0$, and $N_D$ decreasing from $10^{17}$ to $10^{16}\ \mathrm{cm^{-3}}$. The hand calculation used the nondegenerate estimates $n\approx N_D$, $E_C-E_F\approx k_BT\ln(N_C/N_D)$, and $p\approx n_i^2/N_D$.

| Quantity | Browser demo | Hand calculation |
| --- | ---: | ---: |
| $E_g$ (eV) | 1.0695 | 1.07 |
| $n_i$ (cm⁻³) | $2.616\times10^{14}$ | $2.65\times10^{14}$ |
| $E_C-E_F$ at $x=0$ (eV) | 0.2767 | 0.278 |
| $p$ at $x=0$ (cm⁻³) | $6.839\times10^{11}$ | $7.02\times10^{11}$ |
| $E_C-E_F$ at $x=1$ µm (eV) | 0.3760 | 0.378 |
| $p$ at $x=1$ µm (cm⁻³) | $6.838\times10^{12}$ | $7.02\times10^{12}$ |

Both methods show that a tenfold decrease in donor concentration increases $E_C-E_F$ by about 0.10 eV and raises $p$ by about tenfold. The band-edge separations agree within 2.1 meV. The hand calculation's $n_i$ is about 1.3% higher, which accounts for the roughly 2.6% difference in $p$ because $p$ scales approximately with $n_i^2$.
