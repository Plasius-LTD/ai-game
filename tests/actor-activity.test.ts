import {afterEach,describe,expect,it,vi} from "vitest";
import {createAiGameActorActivityBudget} from "../src/actors.js";
import type {AiGameActorActivityDecision,AiGameActorActivityRequest} from "../src/actors.js";

const limits={simulation:{maxActive:2,timeoutMs:100},reasoning:{maxActive:1,timeoutMs:50}};
const packet=(actorId="traveller",activityId="inspect")=>JSON.stringify({actorId,worldId:"island",activityId});
const deferred=<T>()=>{let resolve!:(v:T)=>void, reject!:(e:Error)=>void;const promise=new Promise<T>((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function fixture(){
  let enabled=true,current=true,tier:AiGameActorActivityDecision["tier"]="detailed";
  const host={isEnabled:vi.fn(()=>enabled),decide:vi.fn((request:AiGameActorActivityRequest,lane:"simulation"|"reasoning")=>({...request,lane,ready:true as const,tier,policyRevision:"policy1",generation:1,reference:"admission1"})),isCurrent:vi.fn(()=>current)};
  const budget=createAiGameActorActivityBudget(limits,host);
  return {budget,host,enable:(v:boolean)=>enabled=v,change:()=>current=false,tier:(v:typeof tier)=>tier=v};
}
afterEach(()=>vi.useRealTimers());
describe("independent actor activity budgets",()=>{
  it("requires complete explicit bounded policies without coercions or defaults",()=>{
    const f=fixture();
    for(const policy of [null,{}, {...limits,extra:1},{...limits,simulation:{maxActive:257,timeoutMs:10}},{...limits,reasoning:{maxActive:-1,timeoutMs:10}},{...limits,reasoning:{maxActive:1.5,timeoutMs:10}},{...limits,reasoning:{maxActive:1,timeoutMs:0}},{...limits,reasoning:{maxActive:1,timeoutMs:300001}},{...limits,reasoning:{maxActive:1,timeoutMs:NaN}},{...limits,reasoning:{maxActive:"1",timeoutMs:10}}])expect(()=>createAiGameActorActivityBudget(policy as never,f.host)).toThrow("invalid-actor-activity-policy");
    expect(()=>createAiGameActorActivityBudget({simulation:{maxActive:256,timeoutMs:300000},reasoning:{maxActive:0,timeoutMs:1}},f.host)).not.toThrow();
  });
  it("accepts only bounded wire metadata; never executes caller serialization hooks",async()=>{
    const f=fixture(),work=vi.fn(()=>1),serialize=vi.fn();
    for(const input of [null,{toJSON:serialize},"null","[]","{",JSON.stringify({actorId:"a",worldId:"w",activityId:"x",extra:1}),packet("bad id"),packet("a".repeat(65)),packet("")," ".repeat(1025),"é".repeat(800)])expect(await f.budget.run("reasoning",input,work)).toEqual({status:"unavailable",reason:"invalid-request"});
    expect(serialize).not.toHaveBeenCalled();expect(work).not.toHaveBeenCalled();expect(f.host.decide).not.toHaveBeenCalled();
    expect(await f.budget.run("wrong" as never,packet(),work)).toEqual({status:"unavailable",reason:"invalid-request"});
  });
  it("requires enabled and exact authenticated owner/activity/lane-bound current decisions",async()=>{
    const f=fixture(),work=vi.fn(()=>1),original=f.host.decide.getMockImplementation()!;
    f.enable(false);expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"disabled"});f.enable(true);
    const valid=original({actorId:"traveller",worldId:"island",activityId:"inspect"},"reasoning");
    for(const decision of [null,{}, {...valid,actorId:"other"},{...valid,worldId:"other"},{...valid,activityId:"other"},{...valid,lane:"simulation"},{...valid,ready:1},{...valid,tier:"sometimes"},{...valid,generation:-1},{...valid,generation:Number.MAX_SAFE_INTEGER+1},{...valid,policyRevision:""},{...valid,reference:"bad ref"},{...valid,extra:true}]){
      f.host.decide.mockReturnValue(decision as never);expect((await f.budget.run("reasoning",packet(),work)).status).toBe("unavailable");
    }
    f.host.decide.mockImplementation(original);f.change();expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"stale-policy"});expect(work).not.toHaveBeenCalled();
  });
  it("shares each lane across actors while keeping simulation independent from reasoning",async()=>{
    const f=fixture(),sim1=deferred<number>(),sim2=deferred<number>(),think=deferred<string>();
    const a=f.budget.run("simulation",packet("a"),()=>sim1.promise),b=f.budget.run("simulation",packet("b"),()=>sim2.promise),c=f.budget.run("reasoning",packet("c"),()=>think.promise);
    await vi.waitFor(()=>expect(f.budget.metrics().simulation.inFlight).toBe(2), {interval:1});
    const work=vi.fn();expect(await f.budget.run("simulation",packet("d"),work)).toEqual({status:"deferred",reason:"busy"});expect(await f.budget.run("reasoning",packet("d"),work)).toEqual({status:"deferred",reason:"busy"});expect(work).not.toHaveBeenCalled();
    sim1.resolve(1);sim2.resolve(2);think.resolve("plan");expect(await Promise.all([a,b,c])).toEqual([{status:"completed",value:1},{status:"completed",value:2},{status:"completed",value:"plan"}]);
    expect(f.budget.metrics().simulation.peak).toBe(2);expect(f.budget.metrics().reasoning.peak).toBe(1);
  });
  it("keeps game-defined detailed/background/dormant policy independent per activity",async()=>{
    const f=fixture(),work=vi.fn((decision:AiGameActorActivityDecision)=>decision.tier);
    expect(await f.budget.run("simulation",packet(),work)).toEqual({status:"completed",value:"detailed"});
    f.tier("background");expect(await f.budget.run("reasoning",packet("a","study"),work)).toEqual({status:"completed",value:"background"});
    f.tier("dormant");expect(await f.budget.run("simulation",packet(),work)).toEqual({status:"deferred",reason:"dormant"});expect(work).toHaveBeenCalledTimes(2);
    const disabled=createAiGameActorActivityBudget({...limits,reasoning:{maxActive:0,timeoutMs:1}},f.host);f.tier("detailed");expect(await disabled.run("reasoning",packet(),work)).toEqual({status:"deferred",reason:"busy"});
  });
  it("does not coalesce or queue identical requests and exposes only frozen aggregate metrics",async()=>{
    const f=fixture(),work=vi.fn(()=>7);
    expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"completed",value:7});expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"completed",value:7});expect(work).toHaveBeenCalledTimes(2);
    const metrics=f.budget.metrics();expect(metrics.reasoning).toMatchObject({inFlight:0,started:2,completed:2,peak:1,deferred:0,unavailable:0});expect(Object.isFrozen(metrics)).toBe(true);expect(Object.isFrozen(metrics.reasoning)).toBe(true);expect(JSON.stringify(metrics)).not.toMatch(/traveller|island|inspect|policy1|admission1/);
  });
  it("retains timed-out callbacks through pause/resume until real resolution",async()=>{
    vi.useFakeTimers();const f=fixture(),pending=deferred<number>();let observed:AbortSignal|undefined;
    const first=f.budget.run("reasoning",packet(),(_decision,signal)=>{observed=signal;return pending.promise;});await vi.advanceTimersByTimeAsync(50);
    expect(await first).toEqual({status:"unavailable",reason:"timed-out"});expect(observed?.aborted).toBe(true);expect(f.budget.metrics().reasoning.inFlight).toBe(1);
    f.budget.pause();expect(await f.budget.run("simulation",packet(),()=>0)).toEqual({status:"unavailable",reason:"paused"});f.budget.resume();expect(await f.budget.run("reasoning",packet(),()=>0)).toEqual({status:"deferred",reason:"busy"});
    pending.resolve(8);await vi.advanceTimersByTimeAsync(0);expect(f.budget.metrics().reasoning.inFlight).toBe(0);expect(await f.budget.run("reasoning",packet(),()=>9)).toEqual({status:"completed",value:9});expect(f.budget.metrics().reasoning.completed).toBe(1);
  });
  it("retains aborted and detached invocations until late rejection without an unhandled rejection",async()=>{
    const f=fixture(),pending=deferred<number>(),abort=new AbortController();
    const first=f.budget.run("reasoning",packet(),()=>pending.promise,abort.signal);await vi.waitFor(()=>expect(f.budget.metrics().reasoning.inFlight).toBe(1), {interval:1});abort.abort();expect(await first).toEqual({status:"unavailable",reason:"cancelled"});
    f.budget.pause();f.budget.resume();expect(await f.budget.run("reasoning",packet(),()=>1)).toEqual({status:"deferred",reason:"busy"});pending.reject(new Error("private details"));await vi.waitFor(()=>expect(f.budget.metrics().reasoning.inFlight).toBe(0), {interval:1});expect(await f.budget.run("reasoning",packet(),()=>2)).toEqual({status:"completed",value:2});
  });
  it("pauses active work and forbids revival after resume",async()=>{
    const f=fixture(),pending=deferred<number>();const first=f.budget.run("reasoning",packet(),()=>pending.promise);await vi.waitFor(()=>expect(f.budget.metrics().reasoning.inFlight).toBe(1), {interval:1});f.budget.pause();f.budget.pause();expect(await first).toEqual({status:"unavailable",reason:"replaced"});f.budget.resume();f.budget.resume();pending.resolve(1);await vi.waitFor(()=>expect(f.budget.metrics().reasoning.inFlight).toBe(0), {interval:1});expect(f.budget.metrics().reasoning.completed).toBe(0);
  });
  it("fences policy/flag changes during work and isolates failures and caller cancellation",async()=>{
    const f=fixture(),pending=deferred<number>(),work=vi.fn(()=>1),abort=new AbortController();abort.abort();expect(await f.budget.run("reasoning",packet(),work,abort.signal)).toEqual({status:"unavailable",reason:"cancelled"});
    expect(await f.budget.run("reasoning",packet(),()=>{throw Error("private-message");})).toEqual({status:"unavailable",reason:"failed"});
    const run=f.budget.run("reasoning",packet(),()=>pending.promise);await vi.waitFor(()=>expect(f.budget.metrics().reasoning.inFlight).toBe(1), {interval:1});f.change();pending.resolve(1);expect(await run).toEqual({status:"unavailable",reason:"stale-policy"});
    const g=fixture();expect(await g.budget.run("simulation",packet(),()=>{g.enable(false);return 1;})).toEqual({status:"unavailable",reason:"disabled"});expect(work).not.toHaveBeenCalled();
  });
  it("freezes detached decisions and refuses reentrant policy changes before invocation",async()=>{
    const f=fixture(),work=vi.fn(),original=f.host.decide.getMockImplementation()!;
    f.host.decide.mockImplementation((r,l)=>{const d=original(r,l);f.enable(false);return d;});expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"disabled"});expect(work).not.toHaveBeenCalled();
    const g=fixture();expect(await g.budget.run("reasoning",packet(),decision=>Object.isFrozen(decision))).toEqual({status:"completed",value:true});
    g.host.isCurrent.mockImplementation(()=>{throw Error("private");});expect(await g.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"failed"});
  });
  it("bounds synthetic population sweeps without retaining actor rosters or queued callbacks",async()=>{
    for(const population of [29,257])for(const cap of [1,3]){
      const f=fixture(),pool=createAiGameActorActivityBudget({simulation:{maxActive:cap,timeoutMs:1000},reasoning:{maxActive:1,timeoutMs:1000}},f.host),pending=deferred<number>();
      const requests=Array.from({length:population},(_,i)=>pool.run("simulation",packet("actor"+i),()=>pending.promise));
      await vi.waitFor(()=>expect(pool.metrics().simulation.inFlight).toBe(cap), {interval:1});pending.resolve(1);const results=await Promise.all(requests);
      expect(results.filter(r=>r.status==="completed")).toHaveLength(cap);expect(results.filter(r=>r.status==="deferred")).toHaveLength(population-cap);expect(pool.metrics().simulation.peak).toBe(cap);expect(pool.metrics().reasoning.started).toBe(0);
    }
  });
  it("rejects a pause/resume epoch crossed inside host admission before the port starts",async()=>{
    const f=fixture(),original=f.host.decide.getMockImplementation()!,work=vi.fn(()=>1);
    f.host.decide.mockImplementation((r,l)=>{const d=original(r,l);f.budget.pause();f.budget.resume();return d;});
    expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"replaced"});expect(work).not.toHaveBeenCalled();
  });
  it("rechecks rollout after a freshness read and does not start disabled work",async()=>{
    const f=fixture(),work=vi.fn(()=>1);
    f.host.isCurrent.mockImplementationOnce(()=>true).mockImplementationOnce(()=>{f.enable(false);return true;});
    expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"disabled"});expect(work).not.toHaveBeenCalled();
  });
  it("requires literal host booleans and never executes decision accessors",async()=>{
    const f=fixture(),work=vi.fn(()=>1),get=vi.fn(()=>true),d=f.host.decide({actorId:"traveller",worldId:"island",activityId:"inspect"},"reasoning");
    f.host.isEnabled.mockReturnValueOnce(1 as never);expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"disabled"});
    f.host.isCurrent.mockReturnValueOnce(1 as never);expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"stale-policy"});
    Object.defineProperty(d,"ready",{get,enumerable:true});f.host.decide.mockReturnValue(d);expect(await f.budget.run("reasoning",packet(),work)).toEqual({status:"unavailable",reason:"unauthorised"});expect(get).not.toHaveBeenCalled();expect(work).not.toHaveBeenCalled();
    expect(await f.budget.run("simulation",packet(),null as never)).toEqual({status:"unavailable",reason:"invalid-request"});
  });
});
