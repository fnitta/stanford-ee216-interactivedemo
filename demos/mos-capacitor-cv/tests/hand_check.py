"""Independent hand calculation (no shared code with model.js) for the README check."""
import math
q=1.602176634e-19; e0=8.8541878128e-14; es=11.7*e0; eox=3.9*e0
Vt=0.025852; ni=1e10; chi=4.05; Eg=1.12
NA=1e17; xox=10e-7; phiM=4.05
Cox=eox/xox
phiF=Vt*math.log(NA/ni)
PhiS=chi+Eg/2+phiF
VFB=phiM-PhiS
xdmax=math.sqrt(4*es*phiF/(q*NA))
Qd=q*NA*xdmax
VT=VFB+2*phiF+Qd/Cox
LD=math.sqrt(es*Vt/(q*NA))
CFB=1/(1/Cox+LD/es)
Cmin=1/(1/Cox+xdmax/es)
print(f"Cox = {Cox*1e9:.2f} nF/cm2\nphiF = {phiF:.5f} V\nPhiS = {PhiS:.4f} eV\nVFB = {VFB:.4f} V")
print(f"xdmax = {xdmax*1e7:.2f} nm\nQd/Cox = {Qd/Cox:.4f} V\nVT = {VT:.4f} V")
print(f"LD = {LD*1e7:.3f} nm\nCFB/Cox = {CFB/Cox:.4f}\nCmin(DA)/Cox = {Cmin/Cox:.4f}")
print(f"dVFB(Nf=5e11) = {-q*5e11/Cox:.4f} V")
