import {spawnSync} from 'node:child_process';
const commands=[
 ['npx',['skills','add','https://github.com/anthropics/skills','--skill','frontend-design']],
 ['npx',['skills','add','https://github.com/nextlevelbuilder/ui-ux-pro-max-skill']],
 ['npx',['skills','add','https://github.com/addyosmani/agent-skills']],
 ['npx',['skills','add','https://github.com/aiwithremy/claude-skills-llm-council']]
];
let failed=0;
for(const [cmd,args] of commands){console.log(`\n> ${cmd} ${args.join(' ')}`);const r=spawnSync(cmd,args,{stdio:'inherit',shell:process.platform==='win32'});if(r.status!==0){failed++;console.warn(`Install did not complete: ${cmd} ${args.join(' ')}`)}}
console.log('\nHeadroom is a local context-compression runtime, not a normal SKILL.md pack. Install separately if needed: pip install headroom-ai');
if(failed)process.exitCode=1;
