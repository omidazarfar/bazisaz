// Only E/F/M3A milestone report/evidence updates may reuse a previously tested implementation.
// On synchronize compare the push's BEFORE/AFTER, not the cumulative PR-vs-main diff.
import {readFileSync,appendFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
// These historical records are also executable regression inputs, not evidence-only updates.
const regressionInputs=new Set(['docs/milestones/evidence/m3a/pulse-harbor-baseline.json','docs/milestones/evidence/f/pilot/bazisaz-author-lab-recording.json']);
export const evidenceOnly=files=>files.length>0&&files.every(p=>!regressionInputs.has(p)&&(p.startsWith('docs/milestones/evidence/e/')||p.startsWith('docs/milestones/evidence/f/')||p.startsWith('docs/milestones/evidence/m3a/')||p.startsWith('docs/milestones/evidence/m3d/')||['REPORT-FOR-CODEX-M3D.md','REPORT-FOR-CODEX-M2E.md','docs/milestones/e-touch-collision-playtest-report.md','REPORT-FOR-CODEX-M2F.md','docs/milestones/f-diagnostics-performance-authoring-report.md','REPORT-FOR-CODEX-M3A.md','docs/milestones/m3a-visual-asset-intelligence.md'].includes(p)));
if(process.argv.includes('--self-test')){
 for(const files of [['docs/milestones/evidence/m3d/STATUS.md','REPORT-FOR-CODEX-M3D.md'],['docs/milestones/evidence/m3a/STATUS.md','REPORT-FOR-CODEX-M3A.md'],['docs/milestones/m3a-visual-asset-intelligence.md'],['docs/milestones/evidence/f/STATUS.md'],['REPORT-FOR-CODEX-M2F.md','docs/milestones/f-diagnostics-performance-authoring-report.md'],['docs/milestones/evidence/f/pilot/PROTOCOL.md','docs/milestones/evidence/e/STATUS.md'],['docs/milestones/evidence/e/STATUS.md'],['REPORT-FOR-CODEX-M3D.md','REPORT-FOR-CODEX-M2E.md','docs/milestones/e-touch-collision-playtest-report.md'],['docs/milestones/evidence/e/a.json','docs/milestones/evidence/e/b.png']])assert.equal(evidenceOnly(files),true);
 for(const files of [['docs/agents/exploration.md'],['scripts/exploration.mjs'],['docs/milestones/evidence/m3d-other/x.json'],['docs/milestones/evidence/m3a/pulse-harbor-baseline.json'],['docs/milestones/evidence/f/pilot/bazisaz-author-lab-recording.json'],['docs/milestones/evidence/m3a-other/a.json'],['docs/milestones/milestone-3-agent-intelligence.md'],['docs/milestones/evidence/m3a/a.json','scripts/m3-assets.smoke.mjs'],[],['PROJECT-STATE.md'],['HANDOFF.md'],['docs/milestones/evidence/f-other/a.json'],['docs/milestones/evidence/f/a.json','scripts/f-layout.smoke.mjs'],['src/runtime/Game.ts'],['docs/agents/input.md'],['scripts/e/ci-scope.mjs'],['.github/workflows/test.yml'],['package.json'],['docs/milestones/evidence/elsewhere/a.json'],['docs/milestones/evidence/e-other/a.json'],['docs/milestones/evidence/e/a.json','src/removed.ts']])assert.equal(evidenceOnly(files),false);
 console.log('PASS evidence-only scope: source, tests, workflow, author guides, deletion/rename source and near-prefix paths require full CI.');
}
if(process.argv.includes('--event')){
 const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));let full=true,reason='source/default event';
 if(process.env.GITHUB_EVENT_NAME==='pull_request'&&event.action==='synchronize'){
  const before=event.before,after=event.pull_request?.head?.sha;
  if(/^[a-f0-9]{40}$/.test(before??'')&&/^[a-f0-9]{40}$/.test(after??'')){
   try{const files=execFileSync('git',['diff','--name-only','--no-renames','-z',before,after,'--'],{encoding:'utf8'}).split('\0').filter(Boolean);full=!evidenceOnly(files);reason=full?'implementation/authoring change':'E/F/M3A evidence/report-only push; reuse exact source CI';}
   catch{reason='comparison unavailable; conservatively run full CI';}
  }else reason='push SHAs unavailable; conservatively run full CI';
 }
 console.log(JSON.stringify({full,reason}));appendFileSync(process.env.GITHUB_OUTPUT,`full=${full}\n`);
}
