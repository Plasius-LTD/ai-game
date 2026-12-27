import type {ActorContinuityReference} from "@plasius/game-runtime/actors";
import type {AiGameSystemBehaviourSource} from "../../src/actor-system-behaviour.js";
import {createPersistentActor} from "@plasius/game-runtime/actors";
import {createActorBehaviourPage,prepareActorBehaviour} from "@plasius/game-runtime/actors/knowledge";
import type {ActorBehaviourInput,ActorBehaviourOptions,ActorBehaviourPage,ActorBehaviourRecord} from "@plasius/game-runtime/actors/knowledge";

type Operation=ActorBehaviourInput["operation"];
type Prepared=Extract<ReturnType<typeof prepareActorBehaviour>,{status:"prepared"}>;
interface ProfileFixture {
  actor:ReturnType<typeof createPersistentActor>;options:ActorBehaviourOptions;
  signal(id:string,dimension:string,value:number,chooser:Extract<Operation,{kind:"signal"}>["chooser"]):Prepared;
  update(operation:Operation):Prepared;root(page?:ActorBehaviourPage):ActorContinuityReference;
  source(purpose?:"character"|"player-emulation"):AiGameSystemBehaviourSource&{page:ActorBehaviourPage};
  page():ActorBehaviourPage;records:ActorBehaviourRecord[];
}
export function systemProfileFixture(systemActorId="system",worldId="island",characterId="traveller"):ProfileFixture{
  const options:ActorBehaviourOptions={identity:{actorId:characterId,worldId,continuityRef:"private-owner-continuity",pageId:"profile",journalRef:"private-gameplay-journal",sourceGeneration:1},policy:{version:"fixture-policy",methodVersion:"fixture-classifier",timeBasis:"world-ms",valueCap:100,weightCap:100,limits:{signals:32,dimensions:8,references:64,replay:64}}};
  let page=createActorBehaviourPage(options);const records:ActorBehaviourRecord[]=[];let sequence=0;
  const update=(operation:ActorBehaviourInput["operation"])=>{
    const n=++sequence,result=prepareActorBehaviour(options,{actorId:characterId,worldId,revision:n},page,{type:"actorBehaviourInput",version:"1.0.0",id:"input-"+n,actorId:characterId,worldId,pageId:"profile",expectedRevision:page.revision,parentRevision:n,at:n,timeBasis:"world-ms",source:{journalRef:"private-gameplay-journal",generation:1,sequence:n,eventId:"event-"+n,originRef:"private-origin-"+n},operation});
    if(result.status!=="prepared")throw Error("Profile fixture failed: "+result.status);page=result.page;records.push(result.record);return result;
  };
  const signal=(id:string,dimension:string,value:number,chooser:Extract<ActorBehaviourInput["operation"],{kind:"signal"}>["chooser"])=>update({kind:"signal",evidenceId:id,dimension,value,weight:1,chooser,methodVersion:"fixture-classifier",inputRef:"private-human-or-ai-input-"+id,outcomeRef:"private-outcome-"+id,contextRef:"private-context-"+id});
  const root=(p:ActorBehaviourPage=page)=>({reference:"private-profile-root-"+p.revision,revision:p.revision,schemaVersion:"1.0.0",policyVersion:"fixture-policy",sourceGeneration:1,sourceCursor:p.sourceCursor});
  const actor=createPersistentActor({actor:{actorId:systemActorId,worldId,rulesVersion:"v1",continuityRef:"private-system-continuity",authority:{providerId:"npc-system",kind:"npc",epoch:1},embodiments:[{id:"voice",kind:"nonphysical"}],contexts:["present"],bindings:[{embodimentId:"voice",contextId:"present"}],initialFocus:null,queueLimit:8},policyVersion:"fixture",completionProviderId:"completion"});
  const source=(purpose:"character"|"player-emulation"="player-emulation")=>{
    const selected=Object.values(page.signals).filter(s=>purpose==="character"||s.chooser==="direct-player"||s.chooser==="approved-proposal");
    const dimensions=[...new Set(selected.map(s=>s.dimension))].sort().map(id=>({id,kind:null,confidenceScore:0.96,calibrationRef:"private-independent-calibration",evidenceIds:selected.filter(s=>s.dimension===id).map(s=>s.id)}));
    return {owner:{systemActorId,characterId,worldId,admissionRef:"private-ready-character",admissionRevision:1,ready:true},options,page:structuredClone(page),root:root(),purpose,assessments:{reference:"private-profile-assessment",revision:1,methodVersion:"fixture-classifier",assessedAtIso:"2026-01-01T00:00:00.000Z",dimensions}};
  };
  return {actor,options,signal,update,root,source,page:()=>page,records};
}
