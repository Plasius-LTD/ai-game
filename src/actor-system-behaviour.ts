import type {ActorContinuityReference,ActorControlView} from "@plasius/game-runtime/actors";
import {projectActorBehaviour,restoreActorBehaviourPage} from "@plasius/game-runtime/actors/knowledge";
import type {ActorBehaviourOptions} from "@plasius/game-runtime/actors/knowledge";
import {createAiGamePlayerSystemPreferenceConfidenceState,isAiGamePlayerSystemPreferenceKind} from "./player-system.js";
import type {AiGamePlayerSystemPreferenceConfidenceState,AiGamePlayerSystemPreferenceKind} from "./player-system.js";

/** Host authenticates durable character admission; these fields are not a permission proof. */
export interface AiGameSystemBehaviourOwner {
  systemActorId:string;characterId:string;worldId:string;
  admissionRef:string;admissionRevision:number;ready:boolean;
}
/** Confidence comes from the host's qualified method, not from a trait score. */
export interface AiGameSystemBehaviourAssessment {
  id:string;kind:AiGamePlayerSystemPreferenceKind|null;confidenceScore:number;
  calibrationRef:string;evidenceIds:readonly string[];
}
/** Only authenticated committed pages and current owner bindings may enter this host seam. */
export interface AiGameSystemBehaviourSource {
  owner:AiGameSystemBehaviourOwner;options:ActorBehaviourOptions;page:unknown;
  root:ActorContinuityReference;purpose:"character"|"player-emulation";
  assessments:{reference:string;revision:number;methodVersion:string;assessedAtIso:string;dimensions:readonly AiGameSystemBehaviourAssessment[]};
}
/** Private delivery metadata. Native host rechecks admission, exact root and source availability. */
export interface AiGameSystemBehaviourFence {
  systemActorId:string;characterId:string;worldId:string;admissionRef:string;admissionRevision:number;
  root:ActorContinuityReference;assessmentRef:string;assessmentRevision:number;methodVersion:string;
}
type Dimension=ReturnType<typeof projectActorBehaviour>["dimensions"][number];
/** No source addresses, raw history, privileged knowledge, abilities or action authority. */
export interface AiGameSystemBehaviourContext {
  characterId:string;worldId:string;purpose:"character"|"player-emulation";
  dimensions:readonly (Dimension&{kind:AiGamePlayerSystemPreferenceKind|null;confidence:AiGamePlayerSystemPreferenceConfidenceState})[];
  partial:boolean;
}
export interface AiGameSystemBehaviourProjection {
  context:AiGameSystemBehaviourContext;fence:AiGameSystemBehaviourFence;
}
const object=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:readonly string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const count=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const id=(v:unknown,max=200):v is string=>typeof v==="string"&&v.length<=max&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(v);
function freeze<T>(v:T):T {if(v!==null&&typeof v==="object"){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
/** Pure structural projection; host storage/ownership authentication and freshness are mandatory outside it. */
export function projectAiGameSystemBehaviour(actor:ActorControlView,source:AiGameSystemBehaviourSource,limits:{maxDimensions:number;maxContextBytes:number}):AiGameSystemBehaviourProjection {
  try{
    if(!object(source)||!exact(source,["owner","options","page","root","purpose","assessments"])||!object(limits)||!exact(limits,["maxDimensions","maxContextBytes"])
      ||!count(limits.maxDimensions)||limits.maxDimensions===0||!count(limits.maxContextBytes)||limits.maxContextBytes===0)throw new TypeError();
    const owner=source.owner,root=source.root,assessment=source.assessments;
    if(!object(owner)||!exact(owner,["systemActorId","characterId","worldId","admissionRef","admissionRevision","ready"])||owner.ready!==true
      ||![owner.systemActorId,owner.characterId,owner.worldId].every(v=>id(v,64))||!id(owner.admissionRef)||!count(owner.admissionRevision)
      ||owner.systemActorId!==actor.actorId||owner.worldId!==actor.worldId)throw new TypeError();
    const page=restoreActorBehaviourPage(source.options,source.page);
    if(owner.characterId!==page.identity.actorId||owner.worldId!==page.identity.worldId||!object(root)
      ||!exact(root,["reference","revision","schemaVersion","policyVersion","sourceGeneration","sourceCursor"])||!id(root.reference)||root.schemaVersion!=="1.0.0"
      ||root.revision!==page.revision||root.policyVersion!==source.options.policy.version||root.sourceGeneration!==page.identity.sourceGeneration||root.sourceCursor!==page.sourceCursor)throw new TypeError();
    if(!object(assessment)||!exact(assessment,["reference","revision","methodVersion","assessedAtIso","dimensions"])||!id(assessment.reference)||!count(assessment.revision)
      ||typeof assessment.assessedAtIso!=="string"||assessment.assessedAtIso.length>64||Number.isNaN(Date.parse(assessment.assessedAtIso))||assessment.methodVersion!==source.options.policy.methodVersion
      ||!Array.isArray(assessment.dimensions)||assessment.dimensions.length>source.options.policy.limits.dimensions)throw new TypeError();
    const projected=projectActorBehaviour(source.options,page,{actorId:owner.characterId,worldId:owner.worldId,expectedRevision:root.revision,maxDimensions:limits.maxDimensions,purpose:source.purpose});
    const assessed=new Map<string,AiGameSystemBehaviourAssessment>();
    for(const a of assessment.dimensions){
      if(!object(a)||!exact(a,["id","kind","confidenceScore","calibrationRef","evidenceIds"])||!id(a.id)||assessed.has(a.id)||!id(a.calibrationRef)
        ||(a.kind!==null&&(typeof a.kind!=="string"||!isAiGamePlayerSystemPreferenceKind(a.kind)))
        ||typeof a.confidenceScore!=="number"||!Number.isFinite(a.confidenceScore)||a.confidenceScore<0||a.confidenceScore>1||!Array.isArray(a.evidenceIds)||a.evidenceIds.length>source.options.policy.limits.references
        ||!a.evidenceIds.every(v=>id(v))||new Set(a.evidenceIds).size!==a.evidenceIds.length)throw new TypeError();
      assessed.set(a.id,{id:a.id,kind:a.kind,confidenceScore:a.confidenceScore,calibrationRef:a.calibrationRef,evidenceIds:[...a.evidenceIds]});
    }
    if(assessed.size!==projected.dimensions.length)throw new TypeError();
    const dimensions=projected.dimensions.map(d=>{
      const a=assessed.get(d.id);if(!a)throw new TypeError();
      // The core chooses eligible chooser populations. This verifies provenance only, never re-aggregates scores.
      const eligible=Object.values(page.signals).filter(s=>s.dimension===d.id&&Object.hasOwn(d.byChooser,s.chooser)).map(s=>s.id);
      if(a.evidenceIds.length!==eligible.length||!eligible.every(ref=>a.evidenceIds.includes(ref)))throw new TypeError();
      return {...d,kind:a.kind,confidence:createAiGamePlayerSystemPreferenceConfidenceState({confidenceScore:a.confidenceScore,sampleCount:d.sampleCount,lastUpdatedAtIso:assessment.assessedAtIso})};
    });
    const context:AiGameSystemBehaviourContext={characterId:owner.characterId,worldId:owner.worldId,purpose:source.purpose,dimensions,partial:projected.partial};
    if(new TextEncoder().encode(JSON.stringify(context)).byteLength>limits.maxContextBytes)throw new TypeError();
    const fence:AiGameSystemBehaviourFence={systemActorId:owner.systemActorId,characterId:owner.characterId,worldId:owner.worldId,admissionRef:owner.admissionRef,admissionRevision:owner.admissionRevision,root:{...root},assessmentRef:assessment.reference,assessmentRevision:assessment.revision,methodVersion:assessment.methodVersion};
    return freeze({context,fence});
  }catch{throw new TypeError("invalid-system-behaviour-context");}
}
