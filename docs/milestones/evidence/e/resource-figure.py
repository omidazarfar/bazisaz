"""Render the saved E3 measurements only; no new browser experiment."""
import os, tempfile
os.environ.setdefault('MPLCONFIGDIR',str(__import__('pathlib').Path(tempfile.gettempdir())/'bazisaz-e-mpl'))
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
root=Path(__file__).resolve().parent
r=json.loads((root/'e3-lab-benchmark.json').read_text())
fig,axes=plt.subplots(1,2,figsize=(10,4.2),layout='constrained')
rows=r['observations'];x=range(len(rows));colors=['#d99322','#197f87','#315b93']
axes[0].bar(x,[v['meanMs'] for v in rows],color=colors,width=.55,label='Mean')
axes[0].scatter(x,[v['p95Ms'] for v in rows],color='#17283b',marker='D',s=28,label='Empirical p95')
axes[0].set_yscale('log');axes[0].set_ylim(1,1000);axes[0].set_ylabel('Tool wall time (ms, log scale)')
axes[0].set_xticks(list(x),[f"{v['name'].title()}\nn={v['count']}" for v in rows]);axes[0].set_title('Observation overhead')
for i,v in enumerate(rows):axes[0].text(i,v['meanMs']*.58,f"{v['meanMs']:.2f}",ha='center',fontsize=9)
axes[0].legend(frameon=False,fontsize=8,loc='upper right')
s=r['resource'];axes[1].plot([v['simulatedFrames'] for v in s],[v['postGcHeapBytes']/1e6 for v in s],'-o',color='#197f87')
axes[1].set_ylim(0,8);axes[1].set_xlabel('Acknowledged manual frames');axes[1].set_ylabel('Post-GC JS heap (MB)');axes[1].set_title('Short resource probe')
axes[1].text(.04,.12,'32 objects · 5,760 casts\n6.69 → 6.79 MB',transform=axes[1].transAxes,fontsize=10)
for a in axes:a.spines[['top','right']].set_visible(False);a.grid(axis='y',alpha=.18);a.set_axisbelow(True)
fig.suptitle('E Playtest Lab — saved local headless measurements',fontsize=13)
fig.supxlabel('Small samples; no phone/FPS, universal leak-free or monetary-cost claim. Exact source/build hashes in e3-lab-benchmark.json.',fontsize=8)
fig.savefig(root/'resource-summary.png',dpi=180);fig.savefig(root/'resource-summary.svg')

svg=root/'resource-summary.svg'
svg.write_text('\n'.join(line.rstrip() for line in svg.read_text().splitlines())+'\n')
