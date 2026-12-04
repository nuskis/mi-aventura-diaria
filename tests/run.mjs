import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const suites=["planner","scheduling","domestic","finance","persistence"];
let failed=0;
for(const suite of suites){
 console.log('\n=== '+suite+' ===');
 const result=spawnSync(process.execPath,[fileURLToPath(new URL('./'+suite+'.test.mjs',import.meta.url))],{stdio:'inherit'});
 if(result.status!==0){failed++;if(result.error)console.error(result.error);}
}
console.log('\nSuites passed: '+(suites.length-failed)+'/'+suites.length);
process.exitCode=failed?1:0;
