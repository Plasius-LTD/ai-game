/**
 * Parse one byte-bounded actor wire object without collapsing ambiguous member
 * names. Syntax and string decoding remain native JSON semantics. The second
 * pass only scans valid JSON, so nesting and escapes need no recursive parser.
 * Work and retained member identities are proportional to the bounded input.
 */
export function parseActorWireObject(raw:unknown,maxBytes:number):Record<string,unknown> {
  if(typeof raw!=="string"||raw.length>maxBytes||new TextEncoder().encode(raw).byteLength>maxBytes)throw new TypeError();
  const parsed:unknown=JSON.parse(raw);
  if(parsed===null||typeof parsed!=="object"||Array.isArray(parsed))throw new TypeError();
  const objects:(Set<string>|null)[]=[];
  for(let i=0;i<raw.length;i++){
    const token=raw[i];
    if(token==="{"){objects.push(new Set<string>());continue;}
    if(token==="["){objects.push(null);continue;}
    if(token==="}"||token==="]"){objects.pop();continue;}
    if(token!=='"')continue;
    const start=i;
    // JSON.parse already validated syntax and termination. Skip escaped code
    // units so quotes, braces or colons inside strings never act as tokens.
    while(raw[++i]!=='"'){if(raw[i]==="\\")i++;}
    let next=i+1;
    while(raw[next]===" "||raw[next]==="\n"||raw[next]==="\r"||raw[next]==="\t")next++;
    if(raw[next]!==":")continue; // a value string, not a member name
    const members=objects.at(-1);
    const key:unknown=JSON.parse(raw.slice(start,i+1));
    if(!members||typeof key!=="string"||members.has(key))throw new TypeError();
    members.add(key);
  }
  return parsed as Record<string,unknown>;
}

/** Current host-offered scope; no provider or wire response may add to it. */
export interface AiGameActorRecipientOffer {
  readonly recipientIds:readonly string[];
  readonly topicIds:readonly string[];
  readonly maxReplyBytes:number;
}
export interface AiGameActorRecipientProposal {
  readonly respondents:readonly string[];
  readonly topic:string;
}
function offeredIds(input:readonly string[],maximum:number):Set<string>|null {
  if(!Array.isArray(input)||input.length>maximum)return null;
  const result=new Set<string>();
  for(const value of input){
    if(typeof value!=="string"||!value||value.length>256||value.trim()!==value||result.has(value))return null;
    result.add(value);
  }
  return result;
}
/** Parse one checked conversational proposal without resolving ambiguous wire
 * members or expanding the supplied host earshot/topic scope. An empty valid
 * selection is explicitly no recipient, not permission to choose a default.
 * The host still authenticates the current scope and final TTS/admission.
 */
export function parseAiGameActorRecipientProposal(raw:unknown,offer:AiGameActorRecipientOffer):AiGameActorRecipientProposal|null {
  if(!offer||typeof offer!=="object"||!Number.isSafeInteger(offer.maxReplyBytes)||offer.maxReplyBytes<1||offer.maxReplyBytes>4096)return null;
  const recipients=offeredIds(offer.recipientIds,128),topics=offeredIds(offer.topicIds,32);
  if(!recipients||!topics?.size)return null;
  try{
    const parsed=parseActorWireObject(raw,offer.maxReplyBytes);
    if(Object.keys(parsed).length!==2||typeof parsed.topic!=="string"||!topics.has(parsed.topic)||!Array.isArray(parsed.respondents)||parsed.respondents.length>2)return null;
    const selected:string[]=[];
    for(const respondent of parsed.respondents){
      if(typeof respondent!=="string"||!recipients.has(respondent)||selected.includes(respondent))return null;
      selected.push(respondent);
    }
    return Object.freeze({respondents:Object.freeze(selected),topic:parsed.topic});
  }catch{return null;}
}
