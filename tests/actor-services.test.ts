import {systemProfileFixture} from "./fixtures/system-behaviour-profile.js";
import {afterEach, describe, expect, it, vi} from "vitest";
import {createPersistentActor, replayPersistentActor} from "@plasius/game-runtime/actors";
import {createActorMemoryPage, prepareActorMemory, createActorConceptPage, prepareActorConcepts,createActorBehaviourPage,prepareActorBehaviour} from "@plasius/game-runtime/actors/knowledge";
import type {ActorPlanBinding,ActorPlanPreparationContext} from "@plasius/game-runtime/actors/plans";
import {createAiGameObservedEvent} from "../src/observed-events.js";
import type {AiGameActorContextSource} from "../src/actors.js";
import {createAiGameActorServices, projectAiGameActorContext, parseAiGameActorActivation,createAiGameActorActivityBudget} from "../src/actors.js";

const body={embodimentId:"body",contextId:"present"};
const other={embodimentId:"signal",contextId:"dream"};
const policy={serviceTimeoutMs:1000,maxActive:2,maxRequestBytes:2048,maxReplyBytes:16384,maxContextBytes:32768,maxEvents:8,maxActions:8,maxRecentActions:8,maxMemories:8,maxBeliefs:8,maxConcepts:8,maxDimensions:8,detailRecallMin:2,maxTextChars:512};
const actorOptions={actor:{actorId:"traveller",worldId:"island",rulesVersion:"v1",continuityRef:"private-continuity",authority:{providerId:"player",kind:"player" as const,epoch:1},embodiments:[{id:"body",kind:"physical" as const},{id:"signal",kind:"nonphysical" as const}],contexts:["present","dream"],bindings:[body,other],initialFocus:body,queueLimit:8},policyVersion:"fixture",completionProviderId:"completion"};
function fixture(overrides:Partial<typeof policy>={}){
  const actor=createPersistentActor(actorOptions,{authorize:(input,view)=>({allowed:true,actorId:input.actorId,worldId:input.worldId,requestId:input.id,policyVersion:"fixture",providerId:view.providerId,decisionProviderId:view.providerId,source:"player",origin:"direct-player",reference:"proof-"+input.id})});
  const identity={actorId:"traveller",worldId:"island",continuityRef:"private-continuity",pageId:"memory",journalRef:"private-journal",sourceGeneration:1};
  const memoryOptions={identity,policy:{version:"fixture",timeBasis:"world-ms",recallCap:100,weights:{witnessing:1,experiencing:2,learning:3},decayNumerator:1,decayDenominator:10,compactBelow:2,limits:{traces:8,contributions:8,beliefs:8,textChars:512,references:32,replay:32}}};
  const page=createActorMemoryPage(memoryOptions),prepared=prepareActorMemory(memoryOptions,{actorId:"traveller",worldId:"island",revision:0},page,{type:"actorMemoryInput",version:"1.0.0",id:"remember",actorId:"traveller",worldId:"island",pageId:"memory",expectedRevision:0,parentRevision:0,at:0,timeBasis:"world-ms",source:{journalRef:"private-journal",generation:1,sequence:1,eventId:"heard",originRef:"private-origin"},operation:{kind:"contribute",traceId:"arch",evidenceId:"heard-evidence",text:"The arch has already been inspected.",facets:["witnessing","experiencing","learning"],conceptRefs:["navigation"],sourceBelief:"present observation",uncertainty:0.3,origin:{contextId:"private-dream",embodimentId:"signal",controllerId:"private-controller",kind:"dream"}}});
  if(prepared.status!=="prepared")throw Error("memory fixture failed");
  const conceptOptions={identity:{...identity,pageId:"concepts"},policy:{version:"fixture",timeBasis:"world-ms",understandingCap:100,limits:{concepts:8,evidenceRefs:32,replay:32}}};
  const concept=prepareActorConcepts(conceptOptions,{actorId:"traveller",worldId:"island",revision:0},createActorConceptPage(conceptOptions),{type:"actorConceptInput",version:"1.0.0",id:"study",actorId:"traveller",worldId:"island",pageId:"concepts",expectedRevision:0,parentRevision:0,at:0,timeBasis:"world-ms",source:{journalRef:"private-journal",generation:1,sequence:1,eventId:"study",originRef:"private-study-origin"},operation:{kind:"understanding",conceptId:"navigation",expectedConceptRevision:0,previousUnderstanding:0,understanding:20,method:"study",facets:["learning"],definitionRef:"navigation-law",evidenceIds:["heard-evidence"],receiptRef:"private-study-receipt"}});
  if(concept.status!=="prepared")throw Error("concept fixture failed");
  const event=createAiGameObservedEvent({eventId:"arch-seen",occurredAtIso:"2026-01-01T00:00:00.000Z",kind:"world",source:"system-observation",subjectRef:"arch",summary:"An arch stands within reach.",significance:"routine",visibility:"private",tags:["immediate"]});
  const context={observations:[event],availableActions:[{id:"inspect",label:"Inspect an available object"},{id:"walk",label:"Walk towards a visible point"}],recentActions:[{operationId:"inspection",actionId:"inspect",outcome:"completed",evidenceIds:["arch-seen"]}],memory:{options:memoryOptions,page:prepared.page,expectedRevision:1,at:0},concepts:{options:conceptOptions,page:concept.page,expectedRevision:1}};
  let enabled=true,now=0;
  const host={isEnabled:()=>enabled,clock:()=>({id:"monotonic",nowMs:now}),readActor:()=>actor.view(),authorizeActivation:()=>true,loadContext:vi.fn<()=>Promise<AiGameActorContextSource>>(async()=>context),planContext:vi.fn<(activation:unknown,binding:ActorPlanBinding,signal:AbortSignal)=>ActorPlanPreparationContext|null>(()=>null)};
  const services=createAiGameActorServices({...policy,...overrides},host);
  const packet=(patch:Record<string,unknown>={})=>JSON.stringify({type:"actorServiceActivation",version:"1.0.0",requestId:"request",actorId:"traveller",worldId:"island",clockId:"monotonic",receivedAtMs:0,trigger:"interactive",inputMethod:"text",text:"inspect the arch",...patch});
  return {actor,host,services,context,packet,setNow:(value:number)=>{now=value;},setEnabled:(value:boolean)=>{enabled=value;}};
}
function planFixture(f:ReturnType<typeof fixture>,confidence=0.9){
  const stamp={registryRevision:"r1",catalogueRevision:"r1",templateRevision:"r1",knowledgeRevision:"r1",worldRulesRevision:"r1",observationRevision:"r1",controlRevision:"r1",revocationRevision:"r1",evidenceRevision:"r1",experienceRevision:"r1",interpreterRevision:"r1"};
  const identity={speakerId:"player",controllerId:"player",characterId:"traveller",characterExperienceId:"experience",experienceContext:{kind:"present" as const,contextId:"present",revision:"r1"}};
  const v=f.actor.view();
  const binding:ActorPlanBinding={type:"actorPlanBinding",version:"1.0.0",worldId:"island",reference:"immutable-binding",qualificationRef:"host-qualification",plan:{type:"adaptiveResolvedPlan",version:"1.0.0",planId:"plan",requestId:"request",characterId:"traveller",dependencies:stamp,roots:["occurrence"],nodes:[{kind:"action",occurrenceId:"occurrence",executorCharacterId:"traveller",intent:{intentId:"inspect",revision:"1"},action:{actionId:"inspect",revision:"1"},arguments:[]}]},lease:{type:"adaptiveDecisionLease",version:"1.0.0",decisionId:"decision",requestId:"request",requestDigest:"request-digest",planId:"plan",planDigest:"plan-digest",identity,dependencies:stamp,authorityReceiptId:"world-authority",clockId:"monotonic",hostReceivedAtMs:0,issuedAtMs:1,expiresAtMs:250},control:{requestId:"transaction",expectedRevision:v.revision,at:1,lease:{authorityEpoch:v.authorityEpoch,focusEpoch:v.focusEpoch,taskGeneration:v.taskGeneration,consentEpoch:v.consentEpoch,expiresAt:100},goalSequence:null},commands:[{occurrenceId:"occurrence",commandId:"command",targetRef:"known-arch",target:body,phases:["perform"]}]};
  const preparedContext:ActorPlanPreparationContext={enabled:true,current:{nowMs:2,clockId:"monotonic",requestDigest:"request-digest",planDigest:"plan-digest",identity,dependencies:stamp},control:v,definitions:[{type:"adaptiveCanonicalIntent",version:"1.0.0",intentId:"inspect",revision:"1",originatingCharacterId:"world-author",meaning:{effects:[{conceptId:"inspection",arguments:[]}],conditions:[],prohibitions:[]},parameters:[]}],qualification:{reference:"host-qualification",decisionId:"decision",planDigest:"plan-digest",requestDigest:"request-digest",confidence}};
  f.setNow(2);f.host.planContext.mockReturnValue(preparedContext);return {binding,preparedContext};
}
afterEach(()=>vi.useRealTimers());

describe("actor-safe service composition",()=>{
  it("composes shared activity budgets with qualified service proposals and canonical Control replay",async()=>{
    const f=fixture(),p=planFixture(f),budget=createAiGameActorActivityBudget({simulation:{maxActive:1,timeoutMs:1000},reasoning:{maxActive:1,timeoutMs:1000}},{isEnabled:()=>true,decide:(r,lane)=>({...r,lane,ready:true,tier:"background",policyRevision:"fixture",generation:0,reference:"admission"}),isCurrent:()=>true});
    const request=JSON.stringify({actorId:"traveller",worldId:"island",activityId:"inspect"}),before=f.actor.snapshot();
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:p.binding}));
    const proposed=await budget.run("reasoning",request,()=>f.services.call("analyst",f.packet()));
    if(proposed.status!=="completed"||proposed.value.status!=="proposed"||proposed.value.proposal.kind!=="plan")throw Error("no prepared plan");
    expect(f.actor.snapshot()).toEqual(before);
    const input=proposed.value.proposal.input;
    const outcome=await budget.run("simulation",request,()=>f.actor.apply(input));
    if(outcome.status!=="completed"||outcome.value.status!=="accepted")throw Error("no admitted occurrence");
    expect(f.actor.apply(input).status).toBe("duplicate");expect(f.actor.snapshot().actor.pending).toHaveLength(1);expect(replayPersistentActor(actorOptions,[outcome.value.record])).toEqual(f.actor.snapshot());
    expect(budget.metrics().simulation.completed).toBe(1);expect(budget.metrics().reasoning.completed).toBe(1);
  });
  it("requires explicit policy and bounded JSON activation without executing objects",()=>{
    const f=fixture();expect(parseAiGameActorActivation(f.packet(),policy).requestId).toBe("request");
    for(const raw of [null,{},"[]","null","{",f.packet({extra:true}),f.packet({receivedAtMs:-1}),f.packet({text:"x".repeat(513)}),f.packet({trigger:"unknown"}),f.packet({inputMethod:"microphone"}),f.packet({text:null})])expect(()=>parseAiGameActorActivation(raw,policy)).toThrow("invalid-actor-service-activation");
    expect(()=>createAiGameActorServices({...policy,maxActive:0},f.host)).toThrow();
  });
  it("projects actual core memory and understanding without protected origin or journal metadata",()=>{
    const f=fixture(),view=projectAiGameActorContext(f.actor.view(),f.context,policy);
    expect(view.memory!.memories[0]!.fragments[0]!.text).toBe("The arch has already been inspected.");
    expect(view.memory!.memories[0]!.fragments[0]!.uncertainty).toBe(0.3);
    expect(view.concepts!.concepts[0]!.understanding).toBe(20);
    expect(JSON.stringify(view)).not.toMatch(/private-|journalRef|continuityRef|receiptRef/);
    expect(JSON.stringify(view.actor)).not.toMatch(/providerId|providerKind|authorityEpoch|focusEpoch|taskGeneration|consentEpoch|revision|mode/);
    expect(view.actor.activeGoal).toBeNull();
    const alternate=structuredClone(f.context);alternate.memory.page.traces.arch!.sources[0]!.origin.controllerId="other-private-controller";
    expect(projectAiGameActorContext(f.actor.view(),alternate,policy)).toEqual(view);
  });
  it("keeps zero-recall detail outside provider context while concept understanding persists",()=>{
    const f=fixture();f.context.memory.at=100;
    const projected=projectAiGameActorContext(f.actor.view(),f.context,policy);
    expect(projected.memory!.memories).toEqual([]);expect(projected.memory!.partial).toBe(true);
    expect(projected.concepts!.concepts[0]!.understanding).toBe(20);
    expect(JSON.stringify(projected)).not.toContain("already been inspected");
  });
  it("rejects foreign pages and excess context rather than silently rewriting an action offer",()=>{
    const f=fixture(),bad=structuredClone(f.context);bad.memory.options.identity.actorId="someone-else";
    expect(()=>projectAiGameActorContext(f.actor.view(),bad,policy)).toThrow();
    expect(()=>projectAiGameActorContext(f.actor.view(),f.context,{...policy,maxActions:1})).toThrow();
    expect(()=>projectAiGameActorContext(f.actor.view(),f.context,{...policy,maxContextBytes:20})).toThrow();
  });
  it("composes optional knowledge systems and keeps human emulation distinct from NPC choices",()=>{
    const f=fixture(),empty=projectAiGameActorContext(f.actor.view(),{observations:[],availableActions:[],recentActions:[]},policy);
    expect(empty.memory).toBeNull();expect(empty.concepts).toBeNull();expect(empty.behaviour).toBeNull();
    const options={identity:{...f.context.memory.options.identity,pageId:"behaviour"},policy:{version:"fixture",methodVersion:"fixture-classifier",timeBasis:"world-ms",valueCap:100,weightCap:100,limits:{signals:8,dimensions:8,references:32,replay:32}}};
    let page=createActorBehaviourPage(options);
    for(const [index,chooser,value]of [[1,"direct-player",10],[2,"delegated-ai",90]] as const){
      const result=prepareActorBehaviour(options,{actorId:"traveller",worldId:"island",revision:index-1},page,{type:"actorBehaviourInput",version:"1.0.0",id:"tendency-"+index,actorId:"traveller",worldId:"island",pageId:"behaviour",expectedRevision:page.revision,parentRevision:index-1,at:index,timeBasis:"world-ms",source:{journalRef:"private-journal",generation:1,sequence:index,eventId:"choice-"+index,originRef:"private-choice-origin-"+index},operation:{kind:"signal",evidenceId:"choice-"+index,chooser,value,dimension:"exploration",weight:1,methodVersion:"fixture-classifier",inputRef:"private-input",outcomeRef:"private-outcome",contextRef:"private-context"}});
      if(result.status!=="prepared")throw Error("behaviour fixture failed");page=result.page;
    }
    const projected=projectAiGameActorContext(f.actor.view(),{...f.context,behaviour:{options,page,expectedRevision:2,purpose:"player-emulation"}},policy);
    expect(projected.behaviour!.dimensions[0]!.score).toBe(10);expect(projected.behaviour!.dimensions[0]!.sampleCount).toBe(1);expect(JSON.stringify(projected)).not.toMatch(/private-input|private-outcome|private-context|private-choice-origin/);
  });
  it.each([
    (s:ReturnType<typeof fixture>["context"])=>{s.availableActions=[{id:"inspect",label:"one"},{id:"inspect",label:"two"}];},
    (s:ReturnType<typeof fixture>["context"])=>{s.availableActions[0]!.id="";},
    (s:ReturnType<typeof fixture>["context"])=>{s.availableActions[0]!.label="";},
    (s:ReturnType<typeof fixture>["context"])=>{s.recentActions[0]!.outcome="unverified-new-state";},
    (s:ReturnType<typeof fixture>["context"])=>{s.recentActions[0]!.evidenceIds=["same","same"];},
  ])("rejects ambiguous or malformed context identities and outcomes",change=>{
    const f=fixture();change(f.context);expect(()=>projectAiGameActorContext(f.actor.view(),f.context,policy)).toThrow("invalid-actor-service-context");
  });
  it.each(["text","voice-transcript"])("uses the same semantic path for %s, retaining original transport in the result",async inputMethod=>{
    const f=fixture(),seen:string[]=[];f.services.attach("analyst",async input=>{seen.push(input.activation.text!);return '{"kind":"wait"}';});
    const before=f.actor.snapshot(),result=await f.services.call("analyst",f.packet({inputMethod}));
    expect(result.status).toBe("proposed");if(result.status!=="proposed")throw Error("not proposed");
    expect(result.proposal.kind).toBe("wait");expect(result.activation.inputMethod).toBe(inputMethod);expect(seen).toEqual(["inspect the arch"]);expect(f.actor.snapshot()).toEqual(before);
    expect(result.controlFence).toEqual({actorId:"traveller",worldId:"island",revision:0,authorityEpoch:1,focusEpoch:1,taskGeneration:0,consentEpoch:0});
  });
  it.each(["periodic","event","interrupt"])("allows %s assessment of previous outcomes without a player utterance",async trigger=>{
    const f=fixture();f.services.attach("analyst",async input=>{expect(input.context.recentActions[0]!.outcome).toBe("completed");return '{"kind":"wait"}';});
    expect((await f.services.call("analyst",f.packet({trigger,inputMethod:"none",text:null}))).status).toBe("proposed");
  });
  it("does no optional work while disabled or unauthorised",async()=>{
    const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');f.services.attach("analyst",provider);f.setEnabled(false);
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"disabled"});expect(f.host.loadContext).not.toHaveBeenCalled();expect(provider).not.toHaveBeenCalled();
    f.setEnabled(true);f.host.authorizeActivation=()=>false;
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unauthorised"});expect(provider).not.toHaveBeenCalled();
  });
  it("requires explicit boolean rollout and authority decisions instead of truthy configuration",async()=>{
    const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');f.services.attach("analyst",provider);
    f.host.isEnabled=()=>"disabled" as unknown as boolean;
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"disabled"});expect(provider).not.toHaveBeenCalled();
    f.host.isEnabled=()=>true;f.host.authorizeActivation=()=>"allowed" as unknown as boolean;
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unauthorised"});expect(provider).not.toHaveBeenCalled();
  });
  it("fails closed for foreign characters, invalid requests and unavailable context",async()=>{
    const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');f.services.attach("analyst",provider);
    expect(await f.services.call("analyst",f.packet({actorId:"someone-else"}))).toEqual({status:"unavailable",reason:"unauthorised"});
    expect(await f.services.call("analyst",f.packet({worldId:"another-world"}))).toEqual({status:"unavailable",reason:"unauthorised"});
    expect(await f.services.call("analyst","invalid-json")).toEqual({status:"unavailable",reason:"invalid-request"});
    expect(await f.services.call("unknown" as never,f.packet())).toEqual({status:"unavailable",reason:"invalid-request"});
    expect(await f.services.call("analyst",f.packet({receivedAtMs:1}))).toEqual({status:"unavailable",reason:"invalid-request"});expect(provider).not.toHaveBeenCalled();
    f.context.availableActions[0]!.id="";expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"invalid-context"});expect(provider).not.toHaveBeenCalled();
  });
  it("rejects unsafe clock arithmetic and invalid standalone context budgets",()=>{
    const f=fixture();expect(()=>parseAiGameActorActivation(f.packet({receivedAtMs:Number.MAX_SAFE_INTEGER}),policy)).toThrow("invalid-actor-service-activation");
    expect(()=>projectAiGameActorContext(f.actor.view(),f.context,{...policy,maxContextBytes:NaN})).toThrow("invalid-actor-service-context");
  });
  it("returns missing, failed and malformed-output reasons without provider diagnostics",async()=>{
    const f=fixture();expect(await f.services.call("chat",f.packet())).toEqual({status:"unavailable",reason:"missing"});
    f.services.attach("chat",async()=>{throw Error("private-provider-key-diagnostic");});
    expect(await f.services.call("chat",f.packet())).toEqual({status:"unavailable",reason:"failed"});
    for(const reply of ["{","null",'{"kind":"wait"}',JSON.stringify({kind:"utterance",text:"hello",evidenceIds:["private-origin"]}),JSON.stringify({kind:"utterance",text:"hello",evidenceIds:[],abilityGrant:true})]){
      f.services.attach("chat",async()=>reply);expect(await f.services.call("chat",f.packet())).toEqual({status:"unavailable",reason:"invalid-output"});
    }
  });
  it("returns evidence-linked speech and investigation proposals without world or actor writes",async()=>{
    const f=fixture(),before=f.actor.snapshot();
    f.services.attach("chat",async()=>JSON.stringify({kind:"utterance",text:"That arch is still an arch. A shocking discovery.",evidenceIds:["arch-seen"]}));
    f.services.attach("learning",async()=>JSON.stringify({kind:"investigation",hypothesis:"Study how the arch redirects light.",evidenceIds:["heard-evidence"]}));
    expect((await f.services.call("chat",f.packet())).status).toBe("proposed");expect((await f.services.call("learning",f.packet())).status).toBe("proposed");expect(f.actor.snapshot()).toEqual(before);
    expect(replayPersistentActor(actorOptions,[])).toEqual(before);
  });
  it("proposes a qualified90% action immediately even when the old keyword hint is unknown",async()=>{
    const f=fixture(),p=planFixture(f),before=f.actor.snapshot();let calls=0;
    f.services.attach("analyst",async input=>{calls++;expect(input.taskKind).toBe("unknown");return JSON.stringify({kind:"plan",binding:p.binding});});
    const result=await f.services.call("analyst",f.packet({text:"zyr quela"}));expect(result.status).toBe("proposed");
    if(result.status!=="proposed"||result.proposal.kind!=="plan")throw Error("qualified plan not proposed");
    expect(calls).toBe(1);expect(f.actor.snapshot()).toEqual(before);
    const admitted=f.actor.apply(result.proposal.input);expect(admitted.status).toBe("accepted");expect(f.actor.apply(result.proposal.input).status).toBe("duplicate");expect(f.actor.snapshot().actor.pending[0]!.command.intent).toBe("inspect");
    if(admitted.status!=="accepted")throw Error("not accepted");expect(replayPersistentActor(actorOptions,[admitted.record])).toEqual(f.actor.snapshot());expect(calls).toBe(1);
  });
  it("does not use high System profile confidence to promote sub90% action-and-target calibration",async()=>{
    const f=fixture(),p=planFixture(f,0.899),profile=systemProfileFixture("traveller","island","owner-character");profile.signal("human","exploration",100,"direct-player");
    const source=profile.source();source.assessments.dimensions[0]!.confidenceScore=1;f.host.loadContext.mockResolvedValue({...f.context,systemBehaviour:source});Object.assign(f.host,{isSystemBehaviourCurrent:()=>true});
    f.services.attach("analyst",async input=>{expect(input.context.systemBehaviour!.dimensions[0]!.confidence.confidenceScore).toBe(1);return JSON.stringify({kind:"plan",binding:p.binding});});
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unqualified"});expect(f.actor.snapshot().actor.pending).toEqual([]);
  });
  it("cannot promote sub90% host calibration using a model confidence claim",async()=>{
    const f=fixture(),p=planFixture(f,0.899);f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:p.binding}));
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unqualified"});expect(f.actor.snapshot().actor.pending).toEqual([]);
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:p.binding,confidence:1}));expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"invalid-output"});
  });
  it("allows Chat and Learning to cite recent outcome evidence without duplicate observations or memory",async()=>{
    const f=fixture(),before=f.actor.snapshot();
    const context={observations:[],availableActions:[],recentActions:[{operationId:"experiment",actionId:"inspect",outcome:"completed",evidenceIds:["unique-outcome"]}]};
    f.host.loadContext.mockImplementation(async()=>context);
    f.services.attach("chat",async()=>JSON.stringify({kind:"utterance",text:"The experiment completed.",evidenceIds:["unique-outcome"]}));
    f.services.attach("learning",async()=>JSON.stringify({kind:"investigation",hypothesis:"Test whether this outcome repeats.",evidenceIds:["unique-outcome"]}));
    for(const purpose of ["chat","learning"] as const){const result=await f.services.call(purpose,f.packet());expect(result.status).toBe("proposed");}
    f.services.attach("learning",async()=>JSON.stringify({kind:"investigation",hypothesis:"Unsupported",evidenceIds:["fabricated-outcome"]}));
    expect(await f.services.call("learning",f.packet())).toEqual({status:"unavailable",reason:"invalid-output"});expect(f.actor.snapshot()).toEqual(before);
  });
  it("supplies the actual immutable returned binding to host qualification instead of relying on an out-of-band latest result",async()=>{
    const f=fixture(),p=planFixture(f);f.host.planContext.mockImplementation((_activation,binding,signal)=>{
      expect(Object.isFrozen(binding)).toBe(true);expect(signal).toBeInstanceOf(AbortSignal);
      const node=binding.plan.nodes[0];return node?.kind==="action"&&node.action.actionId==="inspect"?p.preparedContext:null;
    });
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:p.binding}));expect((await f.services.call("analyst",f.packet())).status).toBe("proposed");
    const other=structuredClone(p.binding);other.plan={...other.plan,nodes:other.plan.nodes.map(n=>n.kind==="action"?{...n,action:{...n.action,actionId:"walk"}}:n)};
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:other}));expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unqualified"});expect(f.actor.snapshot().actor.pending).toEqual([]);
  });
  it("rejects duplicate raw activation members, including escape-equivalent names",async()=>{
    const f=fixture(),adapter=vi.fn(async()=>'{"kind":"wait"}');f.services.attach("analyst",adapter);
    const valid=f.packet({text:'I saw a string containing {"actorId":"one","actorId":"two"} and [{},{}].'});
    expect((await f.services.call("analyst",valid)).status).toBe("proposed");expect(adapter).toHaveBeenCalledTimes(1);
    const escaped=valid.replace('"requestId":','"request\\u0049d":');
    expect((await f.services.call("analyst",escaped)).status).toBe("proposed");expect(adapter).toHaveBeenCalledTimes(2);
    const rejected:unknown[]=[];
    for(const raw of [
      valid.replace('"actorId":"traveller"','"actorId":"someone-else","actorId":"traveller"'),
      valid.replace('"requestId":"request"','"requestId":"request","request\\u0049d":"request"'),
    ]){
      rejected.push(await f.services.call("analyst",raw));
    }
    expect(rejected).toEqual(Array.from({length:2},()=>({status:"unavailable",reason:"invalid-request"})));
    expect(adapter).toHaveBeenCalledTimes(2);
  });
  it("rejects duplicate proposal members before host target qualification and retains valid escaped keys",async()=>{
    const f=fixture(),p=planFixture(f),before=f.actor.snapshot();
    const valid=JSON.stringify({kind:"plan",binding:p.binding});
    const escaped=valid.replace('"targetRef":','"target\\u0052ef":');
    expect(JSON.parse(escaped)).toEqual(JSON.parse(valid));
    f.services.attach("analyst",async()=>escaped);
    const positive=await f.services.call("analyst",f.packet());expect(positive.status).toBe("proposed");
    if(positive.status!=="proposed"||positive.proposal.kind!=="plan")throw Error("expected valid typed binding");
    expect(positive.proposal.binding.commands[0]!.targetRef).toBe("known-arch");
    f.host.planContext.mockClear();
    const rejected:unknown[]=[];
    for(const raw of [
      valid.replace('"kind":"plan"','"kind":"wait","kind":"plan"'),
      valid.replace('"targetRef":"known-arch"','"targetRef":"hidden-cave","targetRef":"known-arch"'),
      valid.replace('"targetRef":"known-arch"','"targetRef":"known-arch","target\\u0052ef":"known-arch"'),
      valid.replace('"embodimentId":"body"','"embodimentId":"signal","embodimentId":"body"'),
      valid.replace('"requestDigest":"request-digest"','"requestDigest":"foreign-digest","requestDigest":"request-digest"'),
    ]){
      expect(JSON.parse(raw)).toEqual(JSON.parse(valid));
      f.services.attach("analyst",async()=>raw);
      rejected.push(await f.services.call("analyst",f.packet()));
    }
    expect(rejected).toEqual(Array.from({length:5},()=>({status:"unavailable",reason:"invalid-output"})));
    expect(f.host.planContext).not.toHaveBeenCalled();expect(f.actor.snapshot()).toEqual(before);
  });
  it("rejects renewed receipt times, foreign requests and unavailable actions without dispatch",async()=>{
    const f=fixture(),p=planFixture(f),before=f.actor.snapshot();
    for(const change of [(b:ActorPlanBinding)=>{b.lease={...b.lease,hostReceivedAtMs:1,expiresAtMs:251};},(b:ActorPlanBinding)=>{b.plan={...b.plan,requestId:"other"};b.lease={...b.lease,requestId:"other"};}]){
      const bad=structuredClone(p.binding);change(bad);f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:bad}));expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"invalid-output"});
    }
    const unavailable=structuredClone(p.binding);unavailable.plan={...unavailable.plan,nodes:unavailable.plan.nodes.map(node=>node.kind==="action"?{...node,action:{...node.action,actionId:"fly"}}:node)};
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:unavailable}));expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unqualified"});expect(f.actor.snapshot()).toEqual(before);
  });
  it("rejects missing host calibration, malformed bindings, stale dependencies and unsupported cross-character plans",async()=>{
    const f=fixture(),p=planFixture(f),before=f.actor.snapshot();f.host.planContext.mockReturnValue(null);
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:p.binding}));expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unqualified"});
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:{...p.binding,extra:true}}));expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"invalid-output"});
    f.host.planContext.mockReturnValue({...p.preparedContext,current:{...p.preparedContext.current,dependencies:{...p.preparedContext.current.dependencies,worldRulesRevision:"r2"}}});
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:p.binding}));expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"stale-context"});
    const unsupported=structuredClone(p.binding);unsupported.plan={...unsupported.plan,roots:["delegate"],nodes:[{kind:"delegate",occurrenceId:"delegate",executorCharacterId:"traveller",delegateCharacterId:"another-character",children:[...unsupported.plan.roots],consent:"granted",consentReceiptId:"unverified-consent"},...unsupported.plan.nodes.map(node=>({...node,executorCharacterId:"another-character"}))]};
    f.host.planContext.mockReturnValue(p.preparedContext);f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:unsupported}));expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unqualified"});expect(f.actor.snapshot()).toEqual(before);
  });
  it("does not extend a shorter decision lease or ignore disabled native plan admission",async()=>{
    const f=fixture(),p=planFixture(f);p.binding.lease={...p.binding.lease,issuedAtMs:0,expiresAtMs:1};f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:p.binding}));
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"stale-context"});
    p.binding.lease={...p.binding.lease,issuedAtMs:1,expiresAtMs:250};f.host.planContext.mockReturnValue({...p.preparedContext,enabled:false});expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"disabled"});
  });
  it("cannot expand current action or evidence permissions by editing its detached prompt",async()=>{
    const f=fixture(),p=planFixture(f);p.binding.plan={...p.binding.plan,nodes:p.binding.plan.nodes.map(node=>node.kind==="action"?{...node,action:{...node.action,actionId:"fly"}}:node)};
    f.services.attach("analyst",async input=>{try{(input.context.availableActions as {id:string;label:string}[]).push({id:"fly",label:"Invented permission"});}catch{/* A frozen prompt still must not authorize the returned action. */}return JSON.stringify({kind:"plan",binding:p.binding});});
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unqualified"});
    f.services.attach("chat",async input=>{try{(input.context.observations as unknown as {eventId:string}[]).push({eventId:"fabricated-evidence"});}catch{/* Rejection must also use the original evidence snapshot. */}return JSON.stringify({kind:"utterance",text:"An unsupported claim",evidenceIds:["fabricated-evidence"]});});
    expect(await f.services.call("chat",f.packet())).toEqual({status:"unavailable",reason:"invalid-output"});expect(f.actor.snapshot().actor.pending).toEqual([]);
  });
  it("does not load context or call a model when synchronous authorization exhausts the original deadline",async()=>{
    const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');f.services.attach("analyst",provider);
    const authorize=vi.fn(()=>{f.setNow(250);return true;});f.host.authorizeActivation=authorize;
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"deadline"});
    expect(authorize).toHaveBeenCalledOnce();expect(f.host.loadContext).not.toHaveBeenCalled();expect(provider).not.toHaveBeenCalled();
    f.setNow(0);f.host.authorizeActivation=()=>{f.setNow(251);return false;};
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"unauthorised"});
    expect(f.host.loadContext).not.toHaveBeenCalled();
  });
  it("arms the original remaining deadline after synchronous authority checks rather than restarting a full timer",async()=>{
    vi.useFakeTimers();const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');let finish!:()=>void;
    f.host.authorizeActivation=()=>{f.setNow(225);return true;};
    f.host.loadContext.mockImplementation(()=>new Promise(resolve=>{finish=()=>resolve(f.context);}));
    f.services.attach("analyst",provider);
    const settled=vi.fn();const pending=f.services.call("analyst",f.packet()).then(settled);
    await vi.advanceTimersByTimeAsync(24);expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    try{expect(settled).toHaveBeenCalledWith({status:"unavailable",reason:"deadline"});}
    finally{finish();await vi.runAllTimersAsync();await pending;}
    expect(provider).not.toHaveBeenCalled();
  });
  it.each([{id:"foreign",nowMs:225},{id:"monotonic",nowMs:NaN},{id:"monotonic",nowMs:99}])("fails closed if the post-authorisation clock changes or reverses (%j)",async clock=>{
    const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');f.setNow(100);
    f.host.authorizeActivation=()=>{f.host.clock=()=>clock;return true;};f.services.attach("analyst",provider);
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"invalid-request"});
    expect(f.host.loadContext).not.toHaveBeenCalled();expect(provider).not.toHaveBeenCalled();
  });
  it("rechecks the host fence before context, including time spent checking it",async()=>{
    const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');f.services.attach("analyst",provider);
    let reads=0;f.host.readActor=()=>{if(++reads===2)f.setNow(250);return f.actor.view();};
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"deadline"});
    expect(f.host.loadContext).not.toHaveBeenCalled();expect(provider).not.toHaveBeenCalled();
  });
  it("preserves an on-time authorised proposal with no extended deadline",async()=>{
    const f=fixture(),provider=vi.fn(async()=>{f.setNow(249);return '{"kind":"wait"}';});
    f.host.authorizeActivation=()=>{f.setNow(225);return true;};f.services.attach("analyst",provider);
    expect(await f.services.call("analyst",f.packet())).toMatchObject({status:"proposed",proposal:{kind:"wait"}});
    expect(f.host.loadContext).toHaveBeenCalledOnce();expect(provider).toHaveBeenCalledOnce();
  });
  it("includes slow context acquisition within the original250ms Analyst deadline",async()=>{
    vi.useFakeTimers();const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');let finish!:()=>void;
    f.host.loadContext.mockImplementation(()=>new Promise(resolve=>{finish=()=>resolve(f.context);}));f.services.attach("analyst",provider);
    const pending=f.services.call("analyst",f.packet());await vi.advanceTimersByTimeAsync(250);
    expect(await pending).toEqual({status:"unavailable",reason:"deadline"});expect(provider).not.toHaveBeenCalled();finish();await vi.runAllTimersAsync();
  });
  it("rejects expired or wrong-clock activations before a provider call and a late synchronous result afterwards",async()=>{
    const f=fixture(),provider=vi.fn(async()=>'{"kind":"wait"}');f.services.attach("analyst",provider);f.setNow(250);
    expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"deadline"});expect(provider).not.toHaveBeenCalled();
    f.setNow(0);expect(await f.services.call("analyst",f.packet({clockId:"foreign"}))).toEqual({status:"unavailable",reason:"invalid-request"});
    f.services.attach("analyst",async()=>{f.setNow(251);return '{"kind":"wait"}';});expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"deadline"});
  });
  it("preserves high-resolution monotonic receipts and the exact250ms boundary without rounding",async()=>{
    const f=fixture(),p=planFixture(f);p.binding.lease={...p.binding.lease,hostReceivedAtMs:0.25,issuedAtMs:1.25,expiresAtMs:250.25};f.setNow(250.2499);
    f.services.attach("analyst",async()=>JSON.stringify({kind:"plan",binding:p.binding}));
    expect((await f.services.call("analyst",f.packet({receivedAtMs:0.25}))).status).toBe("proposed");
    f.setNow(250.25);expect(await f.services.call("analyst",f.packet({receivedAtMs:0.25}))).toEqual({status:"unavailable",reason:"deadline"});
  });
  it("rejects an old result after focus moves away and returns to the same body",async()=>{
    const f=fixture();let finish!:(value:string)=>void;f.services.attach("analyst",()=>new Promise(resolve=>{finish=resolve;}));
    const pending=f.services.call("analyst",f.packet());await Promise.resolve();await Promise.resolve();
    for(const [id,target]of [["away",other],["back",body]] as const){const v=f.actor.view();expect(f.actor.apply({type:"actorControlInput",version:"1.0.0",id,actorId:v.actorId,worldId:v.worldId,expectedRevision:v.revision,at:f.actor.snapshot().at+1,lease:{authorityEpoch:v.authorityEpoch,focusEpoch:v.focusEpoch,taskGeneration:v.taskGeneration,consentEpoch:v.consentEpoch,expiresAt:100},operation:{kind:"focus",target}}).status).toBe("accepted");}
    finish('{"kind":"wait"}');expect(await pending).toEqual({status:"unavailable",reason:"stale-context"});
  });
  it("retains noncooperative outstanding work against capacity after timing out",async()=>{
    vi.useFakeTimers();const f=fixture({maxActive:1,serviceTimeoutMs:10});let finish!:(value:string)=>void;
    f.services.attach("chat",()=>new Promise(resolve=>{finish=resolve;}));const first=f.services.call("chat",f.packet());await vi.advanceTimersByTimeAsync(10);
    expect(await first).toEqual({status:"unavailable",reason:"timed-out"});expect(await f.services.call("chat",f.packet({requestId:"next"}))).toEqual({status:"unavailable",reason:"busy"});
    finish(JSON.stringify({kind:"utterance",text:"Hello",evidenceIds:[]}));await vi.runAllTimersAsync();
    f.services.attach("chat",async()=>JSON.stringify({kind:"utterance",text:"Hello",evidenceIds:[]}));expect((await f.services.call("chat",f.packet({requestId:"fresh"}))).status).toBe("proposed");
  });
  it("fences replacement, caller cancellation and rollback without deleting continuity",async()=>{
    const f=fixture(),before=f.actor.snapshot();let release!:(value:string)=>void;
    f.services.attach("chat",()=>new Promise(resolve=>{release=resolve;}));const pending=f.services.call("chat",f.packet());await Promise.resolve();await Promise.resolve();
    f.services.attach("chat",async()=>JSON.stringify({kind:"utterance",text:"new",evidenceIds:[]}));expect(await pending).toEqual({status:"unavailable",reason:"replaced"});release(JSON.stringify({kind:"utterance",text:"old",evidenceIds:[]}));
    const cancelled=new AbortController();cancelled.abort();expect(await f.services.call("chat",f.packet(),cancelled.signal)).toEqual({status:"unavailable",reason:"cancelled"});
    f.setEnabled(false);f.services.detachAll();expect(await f.services.call("chat",f.packet())).toEqual({status:"unavailable",reason:"disabled"});expect(f.actor.snapshot()).toEqual(before);
  });
  it("cancels active adapters and supports explicit detach without actor changes",async()=>{
    const f=fixture(),before=f.actor.snapshot();let release!:(value:string)=>void,adapterSignal:AbortSignal|undefined;
    f.services.attach("chat",(_input,signal)=>{adapterSignal=signal;return new Promise(resolve=>{release=resolve;});});const controller=new AbortController(),pending=f.services.call("chat",f.packet(),controller.signal);await Promise.resolve();await Promise.resolve();controller.abort();
    expect(await pending).toEqual({status:"unavailable",reason:"cancelled"});expect(adapterSignal!.aborted).toBe(true);release('{"kind":"utterance","text":"late","evidenceIds":[]}');
    f.services.detach("chat");expect(await f.services.call("chat",f.packet())).toEqual({status:"unavailable",reason:"missing"});expect(f.actor.snapshot()).toEqual(before);
    expect(()=>f.services.attach("unknown" as never,async()=>"{}")).toThrow("invalid-actor-service-adapter");expect(()=>f.services.attach("chat",null as never)).toThrow("invalid-actor-service-adapter");expect(()=>f.services.detach("unknown" as never)).toThrow("invalid-actor-service-adapter");
  });
  it("discards provider output when rollout changes, the clock changes or host dependencies fail",async()=>{
    const f=fixture();f.services.attach("analyst",async()=>{f.setEnabled(false);return '{"kind":"wait"}';});expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"disabled"});
    f.setEnabled(true);f.services.attach("analyst",async()=>{f.host.clock=()=>({id:"foreign",nowMs:2});return '{"kind":"wait"}';});expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"invalid-request"});
    f.host.clock=()=>{throw Error("private-clock-diagnostic");};expect(await f.services.call("analyst",f.packet())).toEqual({status:"unavailable",reason:"failed"});
  });
});
