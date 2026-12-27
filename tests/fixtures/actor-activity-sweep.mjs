import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const cjs=process.argv[2]==='cjs',require=createRequire(import.meta.url);
const {createAiGameActorActivityBudget}=cjs?require('@plasius/ai-game/actors'):await import('@plasius/ai-game/actors');
const samples=[];
for(const population of [29,257,1000])for(const [simulationCap,reasoningCap]of [[1,0],[3,1],[16,4]]){
 let finish;const pending=new Promise(resolve=>{finish=resolve;});
 const budget=createAiGameActorActivityBudget({simulation:{maxActive:simulationCap,timeoutMs:5000},reasoning:{maxActive:reasoningCap,timeoutMs:5000}},{isEnabled:()=>true,decide:(r,lane)=>({...r,lane,ready:true,tier:'background',policyRevision:'synthetic-policy',generation:1,reference:'synthetic-admission'}),isCurrent:()=>true});
 const requests={simulation:[],reasoning:[]};
 for(const lane of ['simulation','reasoning'])for(let i=0;i<population;i++)requests[lane].push(budget.run(lane,JSON.stringify({actorId:'actor'+i,worldId:'synthetic-world',activityId:'activity'}),()=>pending));
 await Promise.resolve();
 assert.equal(budget.metrics().simulation.inFlight,simulationCap);assert.equal(budget.metrics().reasoning.inFlight,reasoningCap);finish('synthetic-outcome');
 const results={};
 for(const [lane,cap]of [['simulation',simulationCap],['reasoning',reasoningCap]]){
  const outcomes=await Promise.all(requests[lane]);results[lane]={completed:outcomes.filter(r=>r.status==='completed').length,deferred:outcomes.filter(r=>r.status==='deferred').length,metrics:budget.metrics()[lane]};
  assert.equal(results[lane].completed,cap);assert.equal(results[lane].deferred,population-cap);assert.equal(results[lane].metrics.peak,cap);assert.equal(results[lane].metrics.inFlight,0);
 }
 budget.pause();samples.push({population,simulationCap,reasoningCap,...results});
}
console.log(JSON.stringify({format:cjs?'cjs':'esm',samples,source:'synthetic callback/policy sweep',modelCalls:0,productionCapacityQualified:false}));
