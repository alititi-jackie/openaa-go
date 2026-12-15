#!/usr/bin/env node
// Local preflight: run everything CI checks, before pushing.
// Syntax-checks tools, builds the site, builds the recorded baseline and
// runs the snapshot comparison (screenshots skipped; CI still does those).
// Usage: node tools/preflight.mjs [baseline-branch]
import {execFileSync as run} from 'node:child_process';
import fs from 'node:fs';
const baseline=process.argv[2]||'audit/baseline-20261215';
const step=(name,fn)=>{console.log('\n== '+name);fn()};
step('syntax check',()=>{
 for(const f of fs.readdirSync('tools').filter(f=>f.endsWith('.mjs')))
  run(process.execPath,['--check','tools/'+f],{stdio:'inherit'});
});
step('build candidate',()=>run(process.execPath,['tools/build.mjs'],{stdio:'inherit'}));
step('build baseline '+baseline,()=>{
 run('git',['fetch','--quiet','origin',baseline],{stdio:'inherit'});
 fs.rmSync('/tmp/go-baseline-preflight',{recursive:true,force:true});
 run('git',['worktree','add','--detach','-f','/tmp/go-baseline-preflight','FETCH_HEAD'],{stdio:'inherit'});
 if(!fs.existsSync('/tmp/go-baseline-preflight/node_modules'))
  fs.symlinkSync(process.cwd()+'/node_modules','/tmp/go-baseline-preflight/node_modules');
 run(process.execPath,['tools/build.mjs'],{cwd:'/tmp/go-baseline-preflight',stdio:'inherit',env:{...process.env,OA_PREVIEW:'1'}});
});
step('snapshot comparison',()=>run(process.execPath,
 ['tools/check-astro-pilot.mjs','/tmp/go-baseline-preflight/dist'],
 {stdio:'inherit',env:{...process.env,OA_SKIP_SCREENSHOTS:'1'}}));
console.log('\nPreflight passed. CI will still run browser tests and screenshots.');
