import {createActorPorts} from "@plasius/game-runtime/actors";

/** Independent shared resource lanes; these names confer no execution authority. */
export type AiGameActorActivityLane="simulation"|"reasoning";
/** Caps are per shared host/shard instance; zero disables a lane. */
export interface AiGameActorActivityPolicy {
  simulation:{maxActive:number;timeoutMs:number};
  reasoning:{maxActive:number;timeoutMs:number};
}
/** Transport metadata only. The game authenticates its actual owner and activity. */
export interface AiGameActorActivityRequest {readonly actorId:string;readonly worldId:string;readonly activityId:string;}
/** A private host fence, not consent, world authority or a model confidence score. */
export interface AiGameActorActivityDecision extends AiGameActorActivityRequest {
  readonly ready:true;readonly lane:AiGameActorActivityLane;
  readonly tier:"detailed"|"background"|"dormant";
  readonly policyRevision:string;readonly generation:number;readonly reference:string;
}
/** Synchronous, bounded trusted reads; native effects require their own admission. */
export interface AiGameActorActivityHost {
  isEnabled():boolean;
  decide(request:AiGameActorActivityRequest,lane:AiGameActorActivityLane):AiGameActorActivityDecision|null;
  isCurrent(decision:AiGameActorActivityDecision):boolean;
}
/** Safe aggregate counters; no owner, policy references or history are retained. */
export interface AiGameActorActivityMetrics {
  readonly inFlight:number;readonly peak:number;readonly started:number;
  readonly completed:number;readonly deferred:number;readonly unavailable:number;
}
type Failure="invalid-request"|"disabled"|"paused"|"unauthorised"|"stale-policy"|"failed"|"cancelled"|"replaced"|"timed-out"|"missing";
/** Completion is a returned callback value, never proof of a world commit. */
export type AiGameActorActivityResult<T>={status:"completed";value:T}
  |{status:"deferred";reason:"busy"|"dormant"}|{status:"unavailable";reason:Failure};
const object=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:readonly string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const id=(v:unknown):v is string=>typeof v==="string"&&v.length<=64&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(v);
const integer=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
function policy(raw:AiGameActorActivityPolicy):AiGameActorActivityPolicy {
  if(!object(raw)||!exact(raw,["simulation","reasoning"]))throw new TypeError("invalid-actor-activity-policy");
  const check=(v:unknown)=>object(v)&&exact(v,["maxActive","timeoutMs"])&&integer(v.maxActive)&&v.maxActive<=256&&integer(v.timeoutMs)&&v.timeoutMs>=1&&v.timeoutMs<=300000;
  if(!check(raw.simulation)||!check(raw.reasoning))throw new TypeError("invalid-actor-activity-policy");
  return {simulation:{...raw.simulation},reasoning:{...raw.reasoning}};
}
function request(raw:unknown):AiGameActorActivityRequest {
  if(typeof raw!=="string"||raw.length>1024||new TextEncoder().encode(raw).byteLength>1024)throw new TypeError();
  const v:unknown=JSON.parse(raw);
  if(!object(v)||!exact(v,["actorId","worldId","activityId"])||![v.actorId,v.worldId,v.activityId].every(id))throw new TypeError();
  return Object.freeze(v) as unknown as AiGameActorActivityRequest;
}
function decision(raw:unknown,r:AiGameActorActivityRequest,lane:AiGameActorActivityLane):AiGameActorActivityDecision|null {
  if(!object(raw))return null;
  // Admission comes from the trusted host; copy data descriptors without running accessors.
  const descriptors=Object.getOwnPropertyDescriptors(raw),keys=["actorId","worldId","activityId","lane","ready","tier","policyRevision","generation","reference"];
  if(!exact(raw,keys)||keys.some(k=>!Object.hasOwn(descriptors[k]!,"value")))return null;
  const d=Object.fromEntries(keys.map(k=>[k,descriptors[k]!.value]));
  if(d.ready!==true||d.actorId!==r.actorId||d.worldId!==r.worldId||d.activityId!==r.activityId||d.lane!==lane
    ||!["detailed","background","dormant"].includes(d.tier)||!id(d.policyRevision)||!id(d.reference)||!integer(d.generation))return null;
  return Object.freeze(d) as unknown as AiGameActorActivityDecision;
}
const metrics=()=>({inFlight:0,peak:0,started:0,completed:0,deferred:0,unavailable:0});
const increment=(m:ReturnType<typeof metrics>,key:"started"|"completed"|"deferred"|"unavailable")=>{m[key]=Math.min(Number.MAX_SAFE_INTEGER,m[key]+1);};
/**
 * Share one instance across the intended actor group. Reuses the released core
 * ports for cancellation/timeout and actual-settlement capacity. No work queue,
 * world clock, actor mutation, retry, model client or persisted roster is owned.
 */
export function createAiGameActorActivityBudget(rawPolicy:AiGameActorActivityPolicy,host:AiGameActorActivityHost) {
  const limits=policy(rawPolicy);
  const lane=(name:AiGameActorActivityLane)=>{
    const p=limits[name],ports=createActorPorts<true>({maxActive:Math.max(1,p.maxActive),timeoutMs:p.timeoutMs});
    const key=name==="simulation"?"control":"analyst";
    return {p,ports,key,counts:metrics()} as const;
  };
  const lanes={simulation:lane("simulation"),reasoning:lane("reasoning")};
  let paused=false,lifetime={};
  const attach=()=>{lanes.simulation.ports.attach("control",true);lanes.reasoning.ports.attach("analyst",true);};
  attach();
  return {
    /** Rollback cancels optional work; native protection/reconciliation remains external. */
    pause(){if(paused)return;paused=true;lifetime={};lanes.simulation.ports.detach("control");lanes.reasoning.ports.detach("analyst");},
    /** Reuses existing pools: late callbacks cannot manufacture replacement capacity. */
    resume(){if(!paused)return;paused=false;attach();},
    /** Snapshot counts real callbacks, not persistent population or queued reservations. */
    metrics():Readonly<Record<AiGameActorActivityLane,AiGameActorActivityMetrics>> {
      return Object.freeze({simulation:Object.freeze({...lanes.simulation.counts}),reasoning:Object.freeze({...lanes.reasoning.counts})});
    },
    /** No waiting queue. A deferred request must be reassessed by the host's policy. */
    async run<T>(name:AiGameActorActivityLane,raw:unknown,work:(decision:AiGameActorActivityDecision,signal:AbortSignal)=>T|Promise<T>,signal?:AbortSignal):Promise<AiGameActorActivityResult<T>> {
      if(name!=="simulation"&&name!=="reasoning")return {status:"unavailable",reason:"invalid-request"};
      const entry=lanes[name],unavailable=(reason:Failure):AiGameActorActivityResult<T>=>{increment(entry.counts,"unavailable");return {status:"unavailable",reason};};
      const defer=(reason:"busy"|"dormant"):AiGameActorActivityResult<T>=>{increment(entry.counts,"deferred");return {status:"deferred",reason};};
      try{
        const capturedLifetime=lifetime;
        let r:AiGameActorActivityRequest;try{r=request(raw);}catch{return unavailable("invalid-request");}
        if(typeof work!=="function")return unavailable("invalid-request");
        if(signal?.aborted)return unavailable("cancelled");if(paused)return unavailable("paused");if(host.isEnabled()!==true)return unavailable("disabled");
        const d=decision(host.decide(r,name),r,name);if(!d)return unavailable("unauthorised");
        const local=():Failure|null=>signal?.aborted?"cancelled":paused?"paused":capturedLifetime!==lifetime?"replaced":host.isEnabled()!==true?"disabled":null;
        const validity=():Failure|null=>{const before=local();if(before)return before;if(host.isCurrent(d)!==true)return "stale-policy";return local();};
        const first=validity();if(first)return unavailable(first);
        if(d.tier==="dormant")return defer("dormant");if(entry.p.maxActive===0)return defer("busy");
        const result=await entry.ports.call(entry.key,async(_port,portSignal)=>{
          const before=validity();if(before)return {status:"unavailable" as const,reason:before};
          entry.counts.inFlight++;increment(entry.counts,"started");entry.counts.peak=Math.max(entry.counts.peak,entry.counts.inFlight);
          try{
            const value=await work(d,portSignal);
            const after=validity();return after?{status:"unavailable" as const,reason:after}:{status:"completed" as const,value};
          }finally{entry.counts.inFlight--;}
        },signal);
        if(result.status==="unavailable")return result.reason==="busy"?defer("busy"):unavailable(result.reason);
        const final=validity();if(final)return unavailable(final);
        if(result.value.status==="unavailable")return unavailable(result.value.reason);
        increment(entry.counts,"completed");return result.value;
      }catch{return unavailable("failed");}
    },
  };
}
