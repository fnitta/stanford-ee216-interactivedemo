"""Independent EE 216 lattice audit. Requires Python/NumPy and Node."""
from pathlib import Path
import subprocess,json,math,hashlib
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
NODE=r"""
const m=require(process.argv[1]),pi=Math.PI,rows=[];
for(const [ma,mb] of [[28,56],[56,28],[28,28],[10,120],[120,10]])
for(const spring of [10,40,100])for(let j=-20;j<=20;j++)
for(const branch of ['acoustic','optical']){
 const p=j*pi/20;
 rows.push({ma,mb,spring,p,branch,...m.mode(p,branch,ma,mb,spring)});
}
const defaults=[0,.1,1].flatMap(q=>['acoustic','optical'].map(branch=>{
 const v=m.mode(q*pi,branch,28,56,40);
 return {q,branch,frequency_THz:v.omega/(2*pi*1e12),energy_meV:m.HBAR*v.omega/m.EV*1e3};
}));
console.log(JSON.stringify({rows,defaults,U:m.U,HBAR:m.HBAR,EV:m.EV}));
"""
raw=subprocess.run(['node','-e',NODE,str(ROOT/'model.js')],check=True,capture_output=True,text=True)
data=json.loads(raw.stdout)
errors=dict(eigenvalue_scaled=0.,eigenvector_scaled=0.)
for row in data['rows']:
 ma,mb=row['ma']*data['U'],row['mb']*data['U']
 kap,p=row['spring'],row['p']
 D=np.array([[2*kap/ma,-2*kap*math.cos(p/2)/math.sqrt(ma*mb)],
             [-2*kap*math.cos(p/2)/math.sqrt(ma*mb),2*kap/mb]])
 reference=np.linalg.eigvalsh(D)[0 if row['branch']=='acoustic' else 1]
 scale=np.linalg.norm(D,2)
 errors['eigenvalue_scaled']=max(errors['eigenvalue_scaled'],abs(row['omega']**2-reference)/scale)
 e=np.array([row['ea'],row['eb']])
 errors['eigenvector_scaled']=max(errors['eigenvector_scaled'],
   np.linalg.norm(D@e-row['omega']**2*e)/scale,abs(e@e-1))
assert errors['eigenvalue_scaled']<2e-14
assert errors['eigenvector_scaled']<2e-14
energy_per_THz=data['HBAR']*2*math.pi*1e12/data['EV']*1e3
assert abs(energy_per_THz-4.135667694389856)<1e-10
result=dict(status='PASS',scope='EE 216 lattice normal modes and phonon-energy units',
 model_sha256=hashlib.sha256((ROOT/'model.js').read_bytes()).hexdigest(),
 eigenmode_cases=len(data['rows']),
 error_definitions={'eigenvalue_scaled':'abs(delta omega^2)/spectral_norm(D)',
                    'eigenvector_scaled':'norm(D e - omega^2 e)/spectral_norm(D)'},
 max_errors=errors,energy_meV_per_THz=energy_per_THz,defaults=data['defaults'])
(ROOT/'validation'/'audit-results.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
