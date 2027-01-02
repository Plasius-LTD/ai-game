export {createAiGameActorActivityBudget} from "./actor-activity.js";
export type {AiGameActorActivityLane,AiGameActorActivityPolicy,AiGameActorActivityRequest,AiGameActorActivityDecision,AiGameActorActivityHost,AiGameActorActivityMetrics,AiGameActorActivityResult} from "./actor-activity.js";
import {projectAiGameSystemBehaviour} from "./actor-system-behaviour.js";
import type {AiGameSystemBehaviourSource,AiGameSystemBehaviourFence,AiGameSystemBehaviourContext} from "./actor-system-behaviour.js";
export {projectAiGameSystemBehaviour} from "./actor-system-behaviour.js";
export type {AiGameSystemBehaviourOwner,AiGameSystemBehaviourSource,AiGameSystemBehaviourAssessment,AiGameSystemBehaviourFence,AiGameSystemBehaviourContext,AiGameSystemBehaviourProjection} from "./actor-system-behaviour.js";
import {createActorPorts} from "@plasius/game-runtime/actors";
import type {ActorControlView} from "@plasius/game-runtime/actors";
import {projectActorMemory,projectActorConcepts,projectActorBehaviour} from "@plasius/game-runtime/actors/knowledge";
import type {ActorMemoryOptions,ActorConceptOptions,ActorBehaviourOptions} from "@plasius/game-runtime/actors/knowledge";
import {parseActorPlanBinding,prepareActorPlanBinding} from "@plasius/game-runtime/actors/plans";
import type {ActorPlanBinding,ActorPlanPreparation,ActorPlanPreparationContext} from "@plasius/game-runtime/actors/plans";
import {classifyAiGameTask} from "./index.js";
import type {AiGameTaskKind} from "./index.js";
import {createAiGameObservedEvent} from "./observed-events.js";
import type {AiGameObservedEvent} from "./observed-events.js";
import {parseActorWireObject} from "./actor-wire.js";
export {parseAiGameActorRecipientProposal} from "./actor-wire.js";
export type {AiGameActorRecipientOffer,AiGameActorRecipientProposal} from "./actor-wire.js";

/** The action deadline is measured from the original trusted host receipt. */
export const AI_GAME_ACTOR_ANALYST_DEADLINE_MS=250;
/** The core plan preparer enforces this authenticated calibration threshold. */
export const AI_GAME_ACTOR_MIN_ACTION_CONFIDENCE=0.9;
/** Evaluated by the host's stored control plane, never a production env toggle. */
export const AI_GAME_ACTOR_SERVICES_FEATURE_FLAG_ID="harmony.actor.services.enabled";
export type AiGameActorService="analyst"|"chat"|"learning";
export interface AiGameActorServicePolicy {
  serviceTimeoutMs:number;maxActive:number;maxRequestBytes:number;maxReplyBytes:number;maxContextBytes:number;
  maxEvents:number;maxActions:number;maxRecentActions:number;maxMemories:number;maxBeliefs:number;maxConcepts:number;maxDimensions:number;
  detailRecallMin:number;maxTextChars:number;
}
/** Host-authenticated transport metadata. It grants no actor/world permission. */
export interface AiGameActorActivation {
  type:"actorServiceActivation";version:"1.0.0";requestId:string;actorId:string;worldId:string;clockId:string;receivedAtMs:number;
  trigger:"interactive"|"periodic"|"event"|"interrupt";inputMethod:"text"|"voice-transcript"|"none";text:string|null;
}
/** Host sources must already be authenticated against their exact committed manifests. */
export interface AiGameActorContextSource {
  observations:readonly AiGameObservedEvent[];
  availableActions:readonly {id:string;label:string}[];
  recentActions:readonly {operationId:string;actionId:string;outcome:string;evidenceIds:readonly string[]}[];
  memory?:{options:ActorMemoryOptions;page:unknown;expectedRevision:number;at:number};
  concepts?:{options:ActorConceptOptions;page:unknown;expectedRevision:number};
  systemBehaviour?:AiGameSystemBehaviourSource;
  behaviour?:{options:ActorBehaviourOptions;page:unknown;expectedRevision:number;purpose:"character"|"player-emulation"};
}
/** Existing public core return types keep private implementation types out of our declarations. */
export interface AiGameActorServiceContext {
  systemBehaviour?:AiGameSystemBehaviourContext;
  actor:Pick<ActorControlView,"actorId"|"worldId"|"focus"|"activeGoal">;
  observations:readonly AiGameObservedEvent[];
  availableActions:readonly {id:string;label:string}[];
  recentActions:readonly {operationId:string;actionId:string;outcome:string;evidenceIds:readonly string[]}[];
  memory:ReturnType<typeof projectActorMemory>|null;
  concepts:ReturnType<typeof projectActorConcepts>|null;
  behaviour:ReturnType<typeof projectActorBehaviour>|null;
}
/** Only detached character-visible context reaches an adapter. Return a JSON proposal. */
export type AiGameActorServiceAdapter=(input:{activation:AiGameActorActivation;context:AiGameActorServiceContext;taskKind:AiGameTaskKind},signal:AbortSignal)=>string|Promise<string>;
export interface AiGameActorServiceHost {
  isEnabled():boolean;
  clock():{id:string;nowMs:number};
  readActor():ActorControlView;
  authorizeActivation(activation:AiGameActorActivation,actor:ActorControlView):boolean;
  loadContext(actor:ActorControlView,signal:AbortSignal):AiGameActorContextSource|Promise<AiGameActorContextSource>;
  isSystemBehaviourCurrent?(fence:AiGameSystemBehaviourFence):boolean;
  planContext(activation:AiGameActorActivation,binding:ActorPlanBinding,signal:AbortSignal):ActorPlanPreparationContext|null|Promise<ActorPlanPreparationContext|null>;
}
type Plan=Extract<ActorPlanPreparation,{status:"prepared"}>;
export type AiGameActorServiceProposal={kind:"wait"}|{kind:"plan";binding:Plan["binding"];input:Plan["input"]}
  |{kind:"utterance";text:string;evidenceIds:readonly string[]}|{kind:"investigation";hypothesis:string;evidenceIds:readonly string[]};
type Failure="disabled"|"invalid-request"|"unauthorised"|"missing"|"failed"|"timed-out"|"cancelled"|"replaced"|"busy"|"deadline"|"stale-context"|"invalid-context"|"invalid-output"|"unqualified";
/** Host delivery metadata, not a permission proof or part of cognitive context. */
export type AiGameActorServiceFence=Pick<ActorControlView,"actorId"|"worldId"|"revision"|"authorityEpoch"|"focusEpoch"|"taskGeneration"|"consentEpoch">;
export type AiGameActorServiceResult={status:"proposed";activation:AiGameActorActivation;purpose:AiGameActorService;proposal:AiGameActorServiceProposal;controlFence:AiGameActorServiceFence;systemBehaviourFence?:AiGameSystemBehaviourFence}
  |{status:"unavailable";reason:Failure};
const services=["analyst","chat","learning"] as const;
const unavailable=(reason:Failure):AiGameActorServiceResult=>({status:"unavailable",reason});
const object=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:readonly string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const count=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const timestamp=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER;
const id=(v:unknown,max=64):v is string=>typeof v==="string"&&v.length<=max&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(v);
const text=(v:unknown,max:number):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const byteLength=(value:string)=>new TextEncoder().encode(value).byteLength;
const refs=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(x=>id(x,200))&&new Set(v).size===v.length;
function policy(raw:AiGameActorServicePolicy):AiGameActorServicePolicy {
  const keys=["serviceTimeoutMs","maxActive","maxRequestBytes","maxReplyBytes","maxContextBytes","maxEvents","maxActions","maxRecentActions","maxMemories","maxBeliefs","maxConcepts","maxDimensions","detailRecallMin","maxTextChars"];
  if(!object(raw)||!exact(raw,keys)||!Object.entries(raw).every(([k,v])=>count(v)&&(k==="detailRecallMin"||v>0)))throw new TypeError("invalid-actor-service-policy");
  return {...raw};
}
/** Wire-only parsing avoids invoking getters, proxies or serialization hooks. */
const wire=parseActorWireObject;
/** Parse one bounded activation; source authentication remains a trusted host check. */
export function parseAiGameActorActivation(raw:unknown,limits:AiGameActorServicePolicy):AiGameActorActivation {
  try {
    policy(limits);
    const v=wire(raw,limits.maxRequestBytes);
    if(!exact(v,["type","version","requestId","actorId","worldId","clockId","receivedAtMs","trigger","inputMethod","text"])
      ||v.type!=="actorServiceActivation"||v.version!=="1.0.0"||![v.requestId,v.actorId,v.worldId,v.clockId].every(x=>id(x))||!timestamp(v.receivedAtMs)||!timestamp(v.receivedAtMs+AI_GAME_ACTOR_ANALYST_DEADLINE_MS)
      ||!["interactive","periodic","event","interrupt"].includes(v.trigger as string)||!["text","voice-transcript","none"].includes(v.inputMethod as string)
      ||(v.inputMethod==="none"?v.text!==null||v.trigger==="interactive":!text(v.text,limits.maxTextChars)))throw new TypeError();
    return Object.freeze(v) as unknown as AiGameActorActivation;
  }catch{throw new TypeError("invalid-actor-service-activation");}
}
function bounded<T>(rows:readonly T[],max:number):readonly T[] {if(!Array.isArray(rows)||rows.length>max)throw new TypeError();return rows;}
/** Project existing core pages; retained source history is never a provider prompt. */
export function projectAiGameActorContext(actor:ActorControlView,source:AiGameActorContextSource,limits:AiGameActorServicePolicy):AiGameActorServiceContext {
  return projectContext(actor,source,limits).context;
}
function projectContext(actor:ActorControlView,source:AiGameActorContextSource,limits:AiGameActorServicePolicy):{context:AiGameActorServiceContext;systemBehaviourFence?:AiGameSystemBehaviourFence} {
  try {
    policy(limits);
    const owner={actorId:actor.actorId,worldId:actor.worldId};
    const observations=bounded(source.observations,limits.maxEvents).map(createAiGameObservedEvent);
    const availableActions=bounded(source.availableActions,limits.maxActions).map(action=>{
      if(!id(action.id,128)||!text(action.label,limits.maxTextChars))throw new TypeError();return {id:action.id,label:action.label};
    });
    if(new Set(availableActions.map(a=>a.id)).size!==availableActions.length)throw new TypeError();
    const recentActions=bounded(source.recentActions,limits.maxRecentActions).map(action=>{
      if(!id(action.operationId)||!id(action.actionId,128)||!["started","completed","failed","not-started","uncertain","cancelled"].includes(action.outcome)||!refs(action.evidenceIds))throw new TypeError();
      return {operationId:action.operationId,actionId:action.actionId,outcome:action.outcome,evidenceIds:[...action.evidenceIds]};
    });
    let memory:ReturnType<typeof projectActorMemory>|null=null;
    if(source.memory){
      const m=source.memory;memory=projectActorMemory(m.options,m.page,{...owner,at:m.at,timeBasis:m.options.policy.timeBasis,expectedRevision:m.expectedRevision,maxTraces:limits.maxMemories,maxBeliefs:limits.maxBeliefs});
      const recalled=memory.memories.filter(m=>m.recall>0&&m.recall>=limits.detailRecallMin);
      memory={...memory,memories:recalled,partial:memory.partial||recalled.length!==memory.memories.length};
    }
    const concepts=source.concepts?projectActorConcepts(source.concepts.options,source.concepts.page,{...owner,expectedRevision:source.concepts.expectedRevision,maxConcepts:limits.maxConcepts}):null;
    const behaviour=source.behaviour?projectActorBehaviour(source.behaviour.options,source.behaviour.page,{...owner,expectedRevision:source.behaviour.expectedRevision,maxDimensions:limits.maxDimensions,purpose:source.behaviour.purpose}):null;
    const system=source.systemBehaviour!==undefined?projectAiGameSystemBehaviour(actor,source.systemBehaviour,{maxDimensions:limits.maxDimensions,maxContextBytes:limits.maxContextBytes}):undefined;
    const result={...(system?{systemBehaviour:system.context}:{}),actor:{...owner,activeGoal:actor.activeGoal,focus:actor.focus?{embodimentId:actor.focus.embodimentId,contextId:actor.focus.contextId}:null},observations,availableActions,recentActions,memory,concepts,behaviour};
    if(byteLength(JSON.stringify(result))>limits.maxContextBytes)throw new TypeError();return {context:result,...(system?{systemBehaviourFence:system.fence}:{})};
  }catch{throw new TypeError("invalid-actor-service-context");}
}
function fence(v:AiGameActorServiceFence):string {return JSON.stringify([v.actorId,v.worldId,v.revision,v.authorityEpoch,v.focusEpoch,v.taskGeneration,v.consentEpoch]);}
function knownEvidence(context:AiGameActorServiceContext):Set<string> {
  return new Set([...context.observations.map(o=>o.eventId),...context.recentActions.flatMap(a=>a.evidenceIds),...(context.memory?.memories.flatMap(m=>m.fragments.map(f=>f.id))??[]),...(context.concepts?.concepts.flatMap(c=>c.evidenceIds)??[])]);
}
// This is a newly projected, bounded plain DTO, never a host page or live actor.
function freezeContext<T>(value:T):T {
  if(value!==null&&typeof value==="object"){Object.values(value).forEach(freezeContext);Object.freeze(value);}return value;
}
/** Compose external proposal adapters; this object has no actor/world write methods. */
export function createAiGameActorServices(rawPolicy:AiGameActorServicePolicy,host:AiGameActorServiceHost) {
  const limits=policy(rawPolicy),ports=createActorPorts<AiGameActorServiceAdapter>({timeoutMs:limits.serviceTimeoutMs,maxActive:limits.maxActive});
  const supported=(name:unknown):name is AiGameActorService=>(services as readonly unknown[]).includes(name);
  async function proposal(purpose:AiGameActorService,raw:unknown,activation:AiGameActorActivation,permissions:{actions:ReadonlySet<string>;evidence:ReadonlySet<string>},signal:AbortSignal):Promise<AiGameActorServiceProposal|Failure> {
    let v:Record<string,unknown>;
    try{v=wire(raw,limits.maxReplyBytes);}catch{return "invalid-output";}
    if(purpose==="analyst"){
      if(v.kind==="wait"&&exact(v,["kind"]))return {kind:"wait"};
      if(v.kind!=="plan"||!exact(v,["kind","binding"]))return "invalid-output";
      let binding:ReturnType<typeof parseActorPlanBinding>;
      try{binding=parseActorPlanBinding(v.binding);}catch{return "invalid-output";}
      if(binding.worldId!==activation.worldId||binding.plan.characterId!==activation.actorId||binding.plan.requestId!==activation.requestId
        ||binding.lease.clockId!==activation.clockId||binding.lease.hostReceivedAtMs!==activation.receivedAtMs||binding.lease.expiresAtMs>activation.receivedAtMs+AI_GAME_ACTOR_ANALYST_DEADLINE_MS)return "invalid-output";
      if(binding.plan.nodes.some(n=>n.kind==="action"&&!permissions.actions.has(n.action.actionId)))return "unqualified";
      const current=await host.planContext(activation,binding,signal);if(!current)return "unqualified";
      const now=host.clock();if(now.id!==activation.clockId||fence(current.control)!==fence(host.readActor()))return "stale-context";
      const result=prepareActorPlanBinding(binding,{...current,current:{...current.current,nowMs:now.nowMs}});
      if(result.status==="prepared")return {kind:"plan",binding:result.binding,input:result.input};
      return result.status==="disabled"?"disabled":result.status==="stale"?"stale-context":result.status==="invalid-binding"?"invalid-output":"unqualified";
    }
    const kind=purpose==="chat"?"utterance":"investigation",field=purpose==="chat"?"text":"hypothesis";
    if(v.kind!==kind||!exact(v,["kind",field,"evidenceIds"])||!text(v[field],limits.maxTextChars)||!refs(v.evidenceIds)||(purpose==="learning"&&v.evidenceIds.length===0))return "invalid-output";
    if(!v.evidenceIds.every(id=>permissions.evidence.has(id)))return "invalid-output";
    return purpose==="chat"?{kind:"utterance",text:v.text as string,evidenceIds:[...v.evidenceIds]}:{kind:"investigation",hypothesis:v.hypothesis as string,evidenceIds:[...v.evidenceIds]};
  }
  return {
    attach(name:AiGameActorService,adapter:AiGameActorServiceAdapter){if(!supported(name)||typeof adapter!=="function")throw new TypeError("invalid-actor-service-adapter");ports.attach(name,adapter);},
    detach(name:AiGameActorService){if(!supported(name))throw new TypeError("invalid-actor-service-adapter");ports.detach(name);},
    detachAll(){services.forEach(name=>ports.detach(name));},
    async call(purpose:AiGameActorService,raw:unknown,signal?:AbortSignal):Promise<AiGameActorServiceResult>{
      try{
        if(host.isEnabled()!==true)return unavailable("disabled");if(!supported(purpose))return unavailable("invalid-request");
        let activation:AiGameActorActivation;try{activation=parseAiGameActorActivation(raw,limits);}catch{return unavailable("invalid-request");}
        const start=host.clock();if(!timestamp(start.nowMs)||start.id!==activation.clockId||start.nowMs<activation.receivedAtMs)return unavailable("invalid-request");
        const actor=host.readActor(),stamp=fence(actor);
        const controlFence=Object.freeze({actorId:actor.actorId,worldId:actor.worldId,revision:actor.revision,authorityEpoch:actor.authorityEpoch,focusEpoch:actor.focusEpoch,taskGeneration:actor.taskGeneration,consentEpoch:actor.consentEpoch});
        if(actor.actorId!==activation.actorId||actor.worldId!==activation.worldId||host.authorizeActivation(activation,actor)!==true)return unavailable("unauthorised");
        const deadline=activation.receivedAtMs+AI_GAME_ACTOR_ANALYST_DEADLINE_MS;
        // Authorization and actor reads are part of the original receipt budget.
        const admittedAt=purpose==="analyst"?host.clock():start;
        if(admittedAt.id!==activation.clockId||!timestamp(admittedAt.nowMs)||admittedAt.nowMs<start.nowMs)return unavailable("invalid-request");
        if(purpose==="analyst"&&admittedAt.nowMs>=deadline)return unavailable("deadline");
        const controller=new AbortController();let elapsed=false;
        const cancel=()=>controller.abort();signal?.addEventListener("abort",cancel,{once:true});if(signal?.aborted)controller.abort();
        const timer=purpose==="analyst"?setTimeout(()=>{elapsed=true;controller.abort();},deadline-admittedAt.nowMs):undefined;
        let systemBehaviourFence:AiGameSystemBehaviourFence|undefined;
        const clockValidity=():Failure|null=>{
          const now=host.clock();
          if(now.id!==activation.clockId||!timestamp(now.nowMs)||now.nowMs<admittedAt.nowMs)return "invalid-request";
          return purpose==="analyst"&&(elapsed||now.nowMs>=deadline)?"deadline":null;
        };
        const validity=():Failure|null=>{
          if(host.isEnabled()!==true)return "disabled";const timed=clockValidity();if(timed)return timed;
          if(systemBehaviourFence&&host.isSystemBehaviourCurrent?.(systemBehaviourFence)!==true)return "stale-context";
          if(fence(host.readActor())!==stamp)return "stale-context";
          return clockValidity();
        };
        try{
          const result=await ports.call(purpose,async(adapter,portSignal):Promise<AiGameActorServiceResult>=>{
            if(purpose==="analyst"){const ready=validity();if(ready)return unavailable(ready);}
            const source=await host.loadContext(actor,portSignal);if(portSignal.aborted)return unavailable("cancelled");
            let context:AiGameActorServiceContext;try{const projected=projectContext(actor,source,limits);context=projected.context;systemBehaviourFence=projected.systemBehaviourFence;}catch{return unavailable("invalid-context");}
            const permissions={actions:new Set(context.availableActions.map(a=>a.id)),evidence:knownEvidence(context)};freezeContext(context);
            const before=validity();if(before)return unavailable(before);
            const output=await adapter({activation,context,taskKind:classifyAiGameTask(activation.text??"")},portSignal);
            if(portSignal.aborted)return unavailable("cancelled");const after=validity();if(after)return unavailable(after);
            const prepared=await proposal(purpose,output,activation,permissions,portSignal),final=validity();
            if(final)return unavailable(final);if(typeof prepared==="string")return unavailable(prepared);
            return {status:"proposed",purpose,activation,proposal:prepared,controlFence,...(systemBehaviourFence?{systemBehaviourFence}:{})};
          },controller.signal);
          if(result.status==="unavailable")return unavailable(elapsed?"deadline":result.reason);
          const final=validity();if(final)return unavailable(final);
          return signal?.aborted?unavailable("cancelled"):result.value;
        }finally{if(timer!==undefined)clearTimeout(timer);signal?.removeEventListener("abort",cancel);}
      }catch{return unavailable("failed");}
    },
  };
}
