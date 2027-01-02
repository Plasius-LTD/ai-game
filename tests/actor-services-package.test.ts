import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,cpSync,copyFileSync,symlinkSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {expect,it} from "vitest";

it("qualifies installed ESM/CJS, strict declarations, browser and legacy consumers with released core",()=>{
  const root=process.cwd(),temporary=mkdtempSync(join(tmpdir(),"actor-service-package-")),require=createRequire(import.meta.url);
  const run=(cmd:string,args:string[],cwd:string)=>execFileSync(cmd,args,{cwd,encoding:"utf8",timeout:20000,env:{PATH:process.env.PATH,TMPDIR:process.env.TMPDIR??tmpdir(),LANG:"C"},stdio:["ignore","pipe","pipe"]});
  try{
    const stage=join(temporary,"stage");mkdirSync(stage);
    const manifest=JSON.parse(readFileSync("package.json","utf8"));
    for(const file of ["package.json","tsconfig.json","tsconfig.build.json","tsup.config.ts",...manifest.files.filter((p:string)=>!['dist','docs','legal'].includes(p))])copyFileSync(file,join(stage,file));
    for(const directory of ["src","docs","legal"])cpSync(directory,join(stage,directory),{recursive:true});
    symlinkSync(resolve("node_modules"),join(stage,"node_modules"),"dir");
    run(process.execPath,[require.resolve("tsup/dist/cli-default.js")],stage);
    const packed=JSON.parse(run("npm",["pack","--ignore-scripts","--json","--pack-destination",temporary],stage));
    const consumer=join(temporary,"consumer");mkdirSync(consumer);writeFileSync(join(consumer,"package.json"),JSON.stringify({private:true,type:"module"}));
    run("npm",["install","--ignore-scripts","--no-audit","--no-fund","--no-package-lock",join(temporary,packed[0].filename)],consumer);
    run(process.execPath,["--input-type=module","-e","import {registerHooks} from 'node:module';registerHooks({resolve(specifier,context,next){if(specifier.startsWith('@plasius/game-runtime'))throw Error('Legacy root eagerly loaded actor runtime');return next(specifier,context);}});await import('@plasius/ai-game');"],consumer);
    run(process.execPath,["-e","const m=require('node:module'),load=m._load;m._load=function(specifier,...args){if(specifier.startsWith('@plasius/game-runtime'))throw Error('Legacy root eagerly loaded actor runtime');return load.call(this,specifier,...args);};require('@plasius/ai-game');"],consumer);
    copyFileSync(join(root,"tests/fixtures/actor-services-consumer.mjs"),join(consumer,"consumer.mjs"));
    for(const format of ["esm","cjs"]){const receipt=JSON.parse(run(process.execPath,["consumer.mjs",format],consumer));expect(receipt.noActorMutation).toBe(true);expect(receipt.unambiguousWire).toBe(true);expect(receipt.remainingReceiptBudget).toBe(true);expect(receipt.checkedRecipients).toBe(true);}
    copyFileSync(join(root,"tests/fixtures/actor-activity-sweep.mjs"),join(consumer,"sweep.mjs"));
    for(const format of ["esm","cjs"]){const sweep=JSON.parse(run(process.execPath,["sweep.mjs",format],consumer));expect(sweep.samples).toHaveLength(9);expect(sweep.productionCapacityQualified).toBe(false);expect(sweep.modelCalls).toBe(0);}
    const types="import {createAiGameActorServices,createAiGameActorActivityBudget,projectAiGameActorContext,projectAiGameSystemBehaviour,type AiGameSystemBehaviourFence} from '@plasius/ai-game/actors';import {classifyAiGameTask} from '@plasius/ai-game';import {createPersistentActor} from '@plasius/game-runtime/actors';type Actor=ReturnType<typeof createPersistentActor>;type Context=ReturnType<typeof projectAiGameActorContext>;type Services=ReturnType<typeof createAiGameActorServices>;const all:[Actor,Context,Services]|undefined=undefined;void all;void classifyAiGameTask;type SystemContext=ReturnType<typeof projectAiGameSystemBehaviour>;const sourced:[SystemContext,AiGameSystemBehaviourFence]|undefined=undefined;void sourced;type Activity=ReturnType<typeof createAiGameActorActivityBudget>;const activity:Activity|undefined=undefined;void activity;\n// @ts-expect-error Services cannot execute actor commands.\ncreateAiGameActorServices({} as never,{} as never).apply;\n";
    for(const extension of ["mts","cts"])writeFileSync(join(consumer,"types."+extension),types);
    writeFileSync(join(consumer,"tsconfig.json"),JSON.stringify({compilerOptions:{strict:true,noEmit:true,module:"NodeNext",moduleResolution:"NodeNext",target:"ES2022",lib:["ES2022","DOM"],types:[],skipLibCheck:false},files:["types.mts","types.cts"]}));
    run(process.execPath,[require.resolve("typescript/lib/tsc.js"),"--project","tsconfig.json"],consumer);
    const {buildSync}=require("esbuild"),bundled=buildSync({stdin:{contents:"export * from '@plasius/ai-game/actors';",resolveDir:consumer},bundle:true,platform:"browser",format:"esm",write:false});
    expect(bundled.outputFiles[0].text).not.toMatch(/node:|OPENAI_API_KEY|@azure|api\.openai\.com/);
  }finally{rmSync(temporary,{recursive:true,force:true});}
},60000);
