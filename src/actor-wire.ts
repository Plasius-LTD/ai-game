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
