"""
Interactive MOS capacitor band-diagram explorer
-----------------------------------------------
Requirements:
    pip install numpy matplotlib scipy

Run:
    python mos_band_diagram.py

The model is an ideal, 1-D MOS capacitor with a p-type silicon substrate.
It solves the MOS electrostatic relation self-consistently using the
Poisson-Boltzmann semiconductor charge relation. The plotted spatial band
profile uses a depletion-approximation shape (and a Debye-length profile
for accumulation), so it is intended for physical intuition rather than
process/device TCAD.
"""

import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider, TextBox, Button
from scipy.optimize import brentq

# ---------------------------- Physical constants ----------------------------
q = 1.602176634e-19          # C
k_B = 1.380649e-23           # J/K
eps0 = 8.8541878128e-12      # F/m
eps_si = 11.7 * eps0
eps_ox = 3.9 * eps0

# ------------------------------ Default inputs ------------------------------
T = 300.0                    # K
Eg = 1.12                    # Si bandgap, eV at 300 K
chi_si = 4.05                # Si electron affinity, eV
Nc_cm3 = 2.8e19              # cm^-3
Nv_cm3 = 1.04e19             # cm^-3
ni_cm3 = 1.0e10              # cm^-3
NA_cm3 = 1.0e16              # p-type substrate doping, cm^-3
tox_nm = 5.0                # SiO2 thickness, nm
phi_m_default = 4.0          # metal work function, eV

# ------------------------------ MOS calculations ----------------------------
def semiconductor_work_function(NA):
    """Approximate p-Si work function in eV, using nondegenerate statistics."""
    # EF - Ev = kT ln(Nv/NA); energies in eV
    ef_minus_ev = (k_B * T / q) * np.log(Nv_cm3 / NA)
    ec_minus_ef = Eg - ef_minus_ev
    return chi_si + ec_minus_ef


def semiconductor_charge(psi_s, NA):
    """
    Exact Boltzmann-statistics MOS charge per unit area (C/m^2)
    for a uniformly doped p-type substrate.

    Positive psi_s gives negative semiconductor charge (depletion/inversion).
    Negative psi_s gives positive charge (hole accumulation).
    """
    NA_m3 = NA * 1e6
    ni_m3 = ni_cm3 * 1e6
    Vt = k_B * T / q
    u = np.clip(psi_s / Vt, -100.0, 100.0)
    ratio2 = (ni_m3 / NA_m3) ** 2

    # Dimensionless Poisson-Boltzmann integral.
    f = np.exp(-u) + u - 1.0 + ratio2 * (np.exp(u) - u - 1.0)
    f = max(float(f), 0.0)
    magnitude = np.sqrt(2.0 * eps_si * k_B * T * NA_m3 * f)
    if abs(psi_s) < 1e-12:
        return 0.0
    return -np.sign(psi_s) * magnitude


def solve_surface_potential(Vg, phi_m, NA):
    """Solve Vg = Vfb + psi_s - Qs/Cox for surface potential psi_s."""
    tox = tox_nm * 1e-9
    Cox = eps_ox / tox
    phi_s = semiconductor_work_function(NA)
    Vfb = phi_m - phi_s

    def residual(psi):
        return Vfb + psi - semiconductor_charge(psi, NA) / Cox - Vg

    # Expand the bracket if unusually large input values are used.
    lo, hi = -5.0, 5.0
    while residual(lo) > 0:
        lo *= 2
    while residual(hi) < 0:
        hi *= 2
    psi_s = brentq(residual, lo, hi, xtol=1e-12)
    return psi_s, Vfb, Cox


def silicon_potential_profile(x_m, psi_s, NA):
    """
    Approximate electrostatic potential in Si, measured from the bulk.
    x_m starts at the Si/SiO2 interface and increases into the substrate.
    """
    NA_m3 = NA * 1e6
    Vt = k_B * T / q
    if abs(psi_s) < 1e-10:
        return np.zeros_like(x_m)

    if psi_s > 0:
        # Depletion approximation. Clamp depletion width near strong inversion.
        phi_f = Vt * np.log(NA / ni_cm3)
        psi_for_width = min(psi_s, max(2.0 * phi_f, 0.05))
        W = np.sqrt(2.0 * eps_si * psi_for_width / (q * NA_m3))
        return psi_s * np.maximum(1.0 - x_m / W, 0.0) ** 2

    # Accumulation: an approximate Debye-screened profile.
    Ld = np.sqrt(eps_si * k_B * T / (q**2 * NA_m3))
    return psi_s * np.exp(-x_m / Ld)


# ----------------------------------- Plot ------------------------------------
plt.rcParams.update({"font.size": 10})
fig, ax = plt.subplots(figsize=(11, 6.8))
fig.subplots_adjust(left=0.10, right=0.97, top=0.88, bottom=0.29)

# Controls
ax_v = fig.add_axes([0.14, 0.17, 0.58, 0.035])
voltage_slider = Slider(ax_v, "Gate voltage Vg (V)", -3.0, 3.0,
                        valinit=0.0, valstep=0.01)

ax_phi = fig.add_axes([0.79, 0.155, 0.13, 0.06])
phi_box = TextBox(ax_phi, "Metal WF (eV)", initial=f"{phi_m_default:.2f}")

ax_reset = fig.add_axes([0.79, 0.065, 0.13, 0.045])
reset_button = Button(ax_reset, "Reset voltage")

# Geometry in nm: metal (-15 to 0), oxide (0 to 10), silicon (10 onward)
x_si_nm = np.linspace(0, 250, 900)
x_si_m = x_si_nm * 1e-9
x_ox_nm = np.linspace(-tox_nm, 0, 100)

def draw(Vg, phi_m):
    ax.clear()
    psi_s, Vfb, Cox = solve_surface_potential(Vg, phi_m, NA_cm3)

    # Bulk silicon band edges, with bulk EF defined as 0 eV.
    ef_minus_ev = (k_B * T / q) * np.log(Nv_cm3 / NA_cm3)
    Ev_bulk = -ef_minus_ev
    Ec_bulk = Ev_bulk + Eg
    Ei_bulk = (Ec_bulk + Ev_bulk) / 2.0

    psi_x = silicon_potential_profile(x_si_m, psi_s, NA_cm3)
    Ec_si = Ec_bulk - psi_x
    Ev_si = Ev_bulk - psi_x
    Ei_si = Ei_bulk - psi_x

    # Illustrative oxide band edges. The Si/SiO2 offsets are approximate.
    # The oxide electrostatic potential is interpolated across the oxide.
    # The interface-to-gate potential drop follows the MOS voltage balance.
    V_ox = -semiconductor_charge(psi_s, NA_cm3) / Cox
    psi_ox = psi_s - (x_ox_nm / tox_nm) * V_ox
    Ec_ox = Ec_bulk - psi_ox + 3.1
    Ev_ox = Ev_bulk - psi_ox - 4.5

    # Metal region: show the metal Fermi level, shifted by applied bias.
    x_metal = np.linspace(-15, -tox_nm, 80)
    Ef_metal = np.full_like(x_metal, -Vg)

    # Draw bands
    ax.plot(x_metal, Ef_metal, color="black", lw=2.2, label="Metal Fermi level")
    ax.plot(x_ox_nm, Ec_ox, color="tab:orange", lw=2.0, label="Oxide band edges")
    ax.plot(x_ox_nm, Ev_ox, color="tab:orange", lw=2.0)
    ax.plot(x_si_nm, Ec_si, color="tab:blue", lw=2.2, label=r"Si $E_C$")
    ax.plot(x_si_nm, Ev_si, color="tab:red", lw=2.2, label=r"Si $E_V$")
    ax.plot(x_si_nm, Ei_si, color="tab:green", lw=1.5, ls="--", label=r"Si $E_i$")
    ax.axhline(0, color="black", lw=1, ls=":", alpha=0.7,
               label="Bulk Si Fermi level (reference)")

    # Region backgrounds and interfaces
    ax.axvspan(-15, -tox_nm, color="0.85", alpha=0.55)
    ax.axvspan(-tox_nm, 0, color="gold", alpha=0.13)
    ax.axvline(-tox_nm, color="0.35", lw=1)
    ax.axvline(0, color="0.35", lw=1)
    ax.text(-12.5, 0.97, "Metal", transform=ax.get_xaxis_transform(),
            ha="center", va="top", weight="bold")
    ax.text(-tox_nm / 2, 0.97, "SiO₂", transform=ax.get_xaxis_transform(),
            ha="center", va="top", weight="bold")
    ax.text(115, 0.97, "p-type Si", transform=ax.get_xaxis_transform(),
            ha="center", va="top", weight="bold")

    ax.set_xlim(-15, 250)
    ax.set_ylim(-5.2, 5.2)
    ax.set_xlabel("Position across MOS structure (nm); interface at x = 0")
    ax.set_ylabel("Electron energy relative to bulk Si Fermi level (eV)")
    ax.set_title("MOS capacitor band diagram")
    ax.grid(True, alpha=0.22)
    ax.legend(loc="lower right", ncol=2, fontsize=8)

    # Regime label based on surface potential for p-type substrate.
    phi_f = (k_B * T / q) * np.log(NA_cm3 / ni_cm3)
    if psi_s < -0.05:
        regime = "Accumulation"
    elif psi_s < 0.05:
        regime = "Near flat band"
    elif psi_s < 2 * phi_f:
        regime = "Depletion"
    else:
        regime = "Strong inversion"

    ax.text(0.015, 0.03,
            f"Vg = {Vg:+.2f} V    Vfb = {Vfb:+.2f} V    "
            f"Surface potential = {psi_s:+.3f} V    Regime: {regime}",
            transform=ax.transAxes, fontsize=9,
            bbox=dict(boxstyle="round,pad=0.35", facecolor="white", alpha=0.9))

    fig.canvas.draw_idle()


def update_voltage(_):
    try:
        phi_m = float(phi_box.text)
        if not np.isfinite(phi_m):
            raise ValueError
        draw(voltage_slider.val, phi_m)
    except ValueError:
        # Keep the last valid diagram while the user is editing the text box.
        pass


def update_work_function(_):
    update_voltage(None)


def reset_voltage(_):
    voltage_slider.reset()


voltage_slider.on_changed(update_voltage)
phi_box.on_submit(update_work_function)
reset_button.on_clicked(reset_voltage)

draw(0.0, phi_m_default)
plt.show()
