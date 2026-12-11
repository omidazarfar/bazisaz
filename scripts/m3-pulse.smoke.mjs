// Final CI runs the same bounded official comparison; fixtures are tracked and no local checkout paths are required.
import{execFileSync}from'node:child_process';
execFileSync(process.execPath,['scripts/m3a/compare-pulse.mjs','docs/milestones/evidence/m3a/pulse-harbor-baseline.json','examples/m3a-pulse-harbor.json','test-output/m3a-ci-comparison'],{stdio:'inherit'});
