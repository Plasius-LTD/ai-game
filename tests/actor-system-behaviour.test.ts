import {describe,expect,it,vi} from "vitest";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {projectAiGameSystemBehaviour} from "../src/actor-system-behaviour.js";
import {createAiGameActorServices} from "../src/actors.js";
import {systemProfileFixture} from "./fixtures/system-behaviour-profile.js";

const limits={maxDimensions:8,maxContextBytes:32768};
const servicePolicy={serviceTimeoutMs:1000,maxActive:2,maxRequestBytes:2048,maxReplyBytes:16384,maxContextBytes:32768,maxEvents:8,maxActions:8,maxRecentActions:8,maxMemories:8,maxBeliefs:8,maxConcepts:8,maxDimensions:8,detailRecallMin:2,maxTextChars:512};
const packet=(actorId="system")=>JSON.stringify({type:"actorServiceActivation",version:"1.0.0",requestId:"request",actorId,worldId:"island",clockId:"monotonic",receivedAtMs:0,trigger:"interactive",inputMethod:"text",text:"What should we try?"});
function fixture(){const f=systemProfileFixture();f.signal("human","style",20,"direct-player");f.signal("approved","style",40,"approved-proposal");f.signal("clone","style",-60,"delegated-ai");return f;}
function services(f:ReturnType<typeof fixture>){
  const source=f.source();let current=true;
  const host={isEnabled:()=>true,clock:()=>({id:"monotonic",nowMs:2}),readActor:()=>f.actor.view(),authorizeActivation:()=>true,loadContext:async()=>({observations:[],availableActions:[{id:"inspect",label:"Inspect known surroundings"}],recentActions:[],systemBehaviour:source}),planContext:()=>null,isSystemBehaviourCurrent:vi.fn((fence:{characterId:string;worldId:string;systemActorId:string;admissionRef:string;admissionRevision:number;root:unknown;assessmentRef:string;assessmentRevision:number})=>current&&source.owner.ready===true&&fence.characterId===source.owner.characterId&&fence.worldId===source.owner.worldId&&fence.systemActorId===source.owner.systemActorId&&fence.admissionRef===source.owner.admissionRef&&fence.admissionRevision===source.owner.admissionRevision&&JSON.stringify(fence.root)===JSON.stringify(source.root)&&fence.assessmentRef===source.assessments.reference&&fence.assessmentRevision===source.assessments.revision)};
  return {host,ports:createAiGameActorServices(servicePolicy,host),source,setCurrent:(v:boolean)=>{current=v;}};
}
describe("sourced System behaviour bridge",()=>{
  it("projects its admitted owner's released profile while retaining separate human approvals and profile confidence",()=>{
    const f=fixture(),before=f.actor.snapshot(),result=projectAiGameSystemBehaviour(f.actor.view(),f.source(),limits);
    expect(result.context.characterId).toBe("traveller");expect(result.context.dimensions[0]).toMatchObject({id:"style",score:30,sampleCount:2,byChooser:{"direct-player":1,"approved-proposal":1},kind:null,confidence:{confidenceScore:0.96,confidenceBand:"high",sampleCount:2}});
    expect(result.fence.root).toEqual(f.root());expect(result.fence.characterId).toBe("traveller");expect(Object.isFrozen(result.fence)).toBe(true);
    expect(JSON.stringify(result.context)).not.toMatch(/private-|inputRef|outcomeRef|journalRef|admissionRef|calibrationRef/);expect(f.actor.snapshot()).toEqual(before);
  });
  it("never learns delegated, NPC, scripted, reflex or simulation choices as human preferences",()=>{
    const f=fixture();for(const chooser of ["npc","script","reflex","simulation"] as const)f.signal(chooser,"style",100,chooser);
    const human=projectAiGameSystemBehaviour(f.actor.view(),f.source(),limits).context;
    expect(human.dimensions[0]!.score).toBe(30);expect(human.dimensions[0]!.sampleCount).toBe(2);
    const character=projectAiGameSystemBehaviour(f.actor.view(),f.source("character"),limits).context;
    expect(character.dimensions[0]!.sampleCount).toBe(7);expect(character.dimensions[0]!.byChooser).toEqual({"direct-player":1,"approved-proposal":1,"delegated-ai":1,npc:1,script:1,reflex:1,simulation:1});
  });
  it("uses canonical withdrawal/correction and rejects assessments of missing, AI-only or superseded evidence",()=>{
    const f=fixture(),old=f.source();f.update({kind:"withdraw",evidenceIds:["human"]});f.signal("corrected","style",-10,"direct-player");
    const source=f.source(),projected=projectAiGameSystemBehaviour(f.actor.view(),source,limits);expect(projected.context.dimensions[0]!.score).toBe(15);
    for(const ids of [["human","approved"],["clone","approved"],["approved"],["corrected","approved","fabricated"]]){const bad=structuredClone(source);bad.assessments.dimensions[0]!.evidenceIds=ids;expect(()=>projectAiGameSystemBehaviour(f.actor.view(),bad,limits)).toThrow("invalid-system-behaviour-context");}
    const mismatched=structuredClone(old);mismatched.page=source.page;mismatched.root=source.root;expect(()=>projectAiGameSystemBehaviour(f.actor.view(),mismatched,limits)).toThrow();
  });
  it("rejects wrong characters/worlds/System owners, unready admissions and stale root/policy/generation/cursor or classifier bindings",()=>{
    const f=fixture();const mutate:((s:ReturnType<typeof f.source>)=>void)[]=[s=>{s.owner.characterId="foreign";},s=>{s.owner.worldId="foreign";},s=>{s.owner.systemActorId="foreign";},s=>{s.owner.ready=false;},s=>{s.root.revision++;},s=>{s.root.sourceGeneration++;},s=>{s.root.sourceCursor++;},s=>{s.root.policyVersion="other";},s=>{s.assessments.methodVersion="other";}];
    for(const change of mutate){const bad=f.source();change(bad);expect(()=>projectAiGameSystemBehaviour(f.actor.view(),bad,limits)).toThrow("invalid-system-behaviour-context");}
  });
  it("bounds context and preserves generic dimensions, explicit preference mappings and honest partial projections",()=>{
    const f=fixture();f.signal("second","z-new-style",10,"direct-player");const source=f.source();source.assessments.dimensions[0]!.kind="exploration";
    const full=projectAiGameSystemBehaviour(f.actor.view(),source,limits);expect(full.context.dimensions[0]!.kind).toBe("exploration");
    expect(()=>projectAiGameSystemBehaviour(f.actor.view(),source,{...limits,maxContextBytes:1})).toThrow();
    source.assessments.dimensions=source.assessments.dimensions.slice(0,1);const bounded=projectAiGameSystemBehaviour(f.actor.view(),source,{...limits,maxDimensions:1});expect(bounded.context.partial).toBe(true);expect(bounded.context.dimensions).toHaveLength(1);
    source.assessments.dimensions[0]!.confidenceScore=1.01;expect(()=>projectAiGameSystemBehaviour(f.actor.view(),source,limits)).toThrow();
  });
  it("validates malformed source/admission/root/assessment fields and finite bounded limits",()=>{
    const f=fixture(),s=f.source();const bad:unknown[]=[null,{}, {...s,extra:true},{...s,owner:null},{...s,owner:{...s.owner,extra:true}},{...s,owner:{...s.owner,ready:"true"}},{...s,owner:{...s.owner,admissionRevision:-1}},{...s,owner:{...s.owner,admissionRef:""}},
      {...s,root:null},{...s,root:{...s.root,extra:true}},{...s,root:{...s.root,schemaVersion:"9"}},{...s,root:{...s.root,reference:""}},{...s,options:null},
      {...s,assessments:null},{...s,assessments:{...s.assessments,dimensions:null}},{...s,assessments:{...s.assessments,reference:""}},{...s,assessments:{...s.assessments,revision:-1}},{...s,assessments:{...s.assessments,assessedAtIso:"invalid"}},{...s,assessments:{...s.assessments,assessedAtIso:"x".repeat(65)}},
      {...s,purpose:"other"},{...s,assessments:{...s.assessments,dimensions:[]}},{...s,assessments:{...s.assessments,dimensions:[...s.assessments.dimensions,...s.assessments.dimensions]}}];
    const a=s.assessments.dimensions[0]!;for(const patch of [{id:""},{id:"other"},{kind:"other"},{confidenceScore:NaN},{confidenceScore:-1},{calibrationRef:""},{evidenceIds:null},{evidenceIds:["human","human"]},{evidenceIds:["x".repeat(201)]}])bad.push({...s,assessments:{...s.assessments,dimensions:[{...a,...patch}]}});
    for(const raw of bad)expect(()=>projectAiGameSystemBehaviour(f.actor.view(),raw as never,limits)).toThrow("invalid-system-behaviour-context");
    for(const raw of [null,{}, {...limits,extra:true},{...limits,maxDimensions:0},{...limits,maxContextBytes:0},{...limits,maxContextBytes:NaN}])expect(()=>projectAiGameSystemBehaviour(f.actor.view(),s,raw as never)).toThrow();
    const empty=systemProfileFixture();expect(projectAiGameSystemBehaviour(empty.actor.view(),empty.source(),limits).context.dimensions).toEqual([]);
  });
  it("qualifies independent deterministic bridge hold-outs without treating them as linguistic/model accuracy",()=>{
    const bytes=readFileSync(new URL("./fixtures/system-behaviour-heldout.json",import.meta.url));expect(createHash("sha256").update(bytes).digest("hex")).toBe("120c2a638c7774dfd980b839ccdcaefe53e5f25effda0b7718ddf79ee6391304");
    const rows=JSON.parse(bytes.toString()) as {dimension:string;character:string;values:number[];purpose:"character"|"player-emulation";withdraw:boolean;score:number;samples:number}[];
    for(const row of rows){const f=systemProfileFixture("system","island",row.character);f.signal("a",row.dimension,row.values[0]!,"direct-player");f.signal("b",row.dimension,row.values[1]!,"approved-proposal");f.signal("c",row.dimension,row.values[2]!,"delegated-ai");if(row.withdraw)f.update({kind:"withdraw",evidenceIds:["a"]});const result=projectAiGameSystemBehaviour(f.actor.view(),f.source(row.purpose),limits);expect(result.context.dimensions[0]).toMatchObject({id:row.dimension,score:row.score,sampleCount:row.samples});}
  });
  it("delivers only known profile context and a private freshness fence without expanding actions or mutating an actor",async()=>{
    const f=fixture(),s=services(f),before=f.actor.snapshot();s.ports.attach("chat",async input=>{expect(input.context.systemBehaviour!.dimensions[0]!.score).toBe(30);expect(input.context.availableActions.map(a=>a.id)).toEqual(["inspect"]);expect(JSON.stringify(input)).not.toContain("private-");return JSON.stringify({kind:"utterance",text:"We can inspect the surroundings.",evidenceIds:[]});});
    const result=await s.ports.call("chat",packet());expect(result.status).toBe("proposed");if(result.status!=="proposed")throw Error("not proposed");expect(result.systemBehaviourFence!.root).toEqual(f.root());expect(s.host.isSystemBehaviourCurrent).toHaveBeenCalled();expect(f.actor.snapshot()).toEqual(before);
  });
  it("discards owner-only profile/selection/availability changes during a call even without a System control revision change",async()=>{
    const f=fixture(),s=services(f),before=f.actor.snapshot();let finish!:(value:string)=>void,started!:()=>void;const ready=new Promise<void>(r=>{started=r;});s.ports.attach("chat",async()=>{started();return new Promise(resolve=>{finish=resolve;});});
    const pending=s.ports.call("chat",packet());await ready;s.setCurrent(false);finish(JSON.stringify({kind:"utterance",text:"Old preference",evidenceIds:[]}));expect(await pending).toEqual({status:"unavailable",reason:"stale-context"});expect(f.actor.snapshot()).toEqual(before);
  });
  it("rejects each changed owner/root/assessment binding at delivery without changing the System actor",async()=>{
    const changes:((s:ReturnType<typeof services>["source"])=>void)[]=[s=>{s.owner.admissionRevision++;},s=>{s.owner.characterId="other-character";},s=>{s.owner.ready=false;},s=>{s.root.reference="private-replaced-root";},s=>{s.assessments.revision++;},s=>{s.assessments.reference="private-replaced-assessment";}];
    for(const change of changes){const f=fixture(),s=services(f),before=f.actor.snapshot();s.ports.attach("chat",async()=>{change(s.source);return JSON.stringify({kind:"utterance",text:"Stale preference",evidenceIds:[]});});expect(await s.ports.call("chat",packet())).toEqual({status:"unavailable",reason:"stale-context"});expect(f.actor.snapshot()).toEqual(before);}
  });
  it("includes host profile freshness work in the original deadline and avoids starting a late model call",async()=>{
    const f=fixture(),s=services(f);let now=2;s.host.clock=()=>({id:"monotonic",nowMs:now});s.host.isSystemBehaviourCurrent.mockImplementation(()=>{now=250;return true;});const adapter=vi.fn(async()=>'{"kind":"wait"}');s.ports.attach("analyst",adapter);expect(await s.ports.call("analyst",packet())).toEqual({status:"unavailable",reason:"deadline"});expect(adapter).not.toHaveBeenCalled();
  });
  it("does not treat malformed configured profile sources as absent optional context",async()=>{
    const f=fixture(),s=services(f);s.host.loadContext=async()=>({observations:[],availableActions:[],recentActions:[],systemBehaviour:null as never});const adapter=vi.fn(async()=>'{"kind":"wait"}');s.ports.attach("analyst",adapter);expect(await s.ports.call("analyst",packet())).toEqual({status:"unavailable",reason:"invalid-context"});expect(adapter).not.toHaveBeenCalled();
  });
  it("requires literal current host source approval and never calls a model for unavailable evidence",async()=>{
    const f=fixture(),s=services(f),adapter=vi.fn(async()=>'{"kind":"wait"}');s.ports.attach("analyst",adapter);s.setCurrent(false);expect(await s.ports.call("analyst",packet())).toEqual({status:"unavailable",reason:"stale-context"});expect(adapter).not.toHaveBeenCalled();
    s.host.isSystemBehaviourCurrent=undefined as never;expect(await s.ports.call("analyst",packet())).toEqual({status:"unavailable",reason:"stale-context"});expect(adapter).not.toHaveBeenCalled();
  });
});
