import {describe,expect,it} from "vitest";
import {parseAiGameActorRecipientProposal} from "../src/actors.js";
const offers={recipientIds:["a","b"],topicIds:["identity","trade"],maxReplyBytes:180};
describe("checked actor recipient proposal",()=>{
  it("preserves natural order only for offered distinct recipients and exact topics",()=>{
    const result=parseAiGameActorRecipientProposal('{"respondents":["b","a"],"topic":"trade"}',offers);
    expect(result).toEqual({respondents:["b","a"],topic:"trade"});
    expect(Object.isFrozen(result)).toBe(true);expect(Object.isFrozen(result?.respondents)).toBe(true);
    expect(parseAiGameActorRecipientProposal(String.raw`{"topic":"identity","respond\u0065nts":["a"]}`,offers)).toEqual({respondents:["a"],topic:"identity"});
    expect(parseAiGameActorRecipientProposal('{"respondents":[],"topic":"identity"}',offers)).toEqual({respondents:[],topic:"identity"});
    expect(parseAiGameActorRecipientProposal('{"respondents":[],"topic":"identity"}',{...offers,recipientIds:[]})).toEqual({respondents:[],topic:"identity"});
  });
  it.each([
    '{"respondents":["b"],"respondents":["a"],"topic":"trade"}',
    String.raw`{"respondents":["b"],"respond\u0065nts":["a"],"topic":"trade"}`,
    '{"respondents":["a"],"topic":"trade","topic":"identity"}',
    String.raw`{"respondents":["a"],"topic":"trade","t\u006fpic":"identity"}`,
    '{"respondents":["a","a"],"topic":"trade"}',
    '{"respondents":["a","b","a"],"topic":"trade"}',
    '{"respondents":["foreign"],"topic":"trade"}',
    '{"respondents":["a"],"topic":"unoffered"}',
    '{"respondents":["a"],"topic":"trade","extra":true}',
    '{"respondents":["a"]}', '{"topic":"trade"}','{"respondents":[{}],"topic":"trade"}',
    '{"respondents":"a","topic":"trade"}','{"respondents":["a"],"topic":null}',
    '{}','null','[]','{"respondents":["a"],"topic":"trade"} trailing',
  ])("rejects malformed, ambiguous or unoffered outputs: %s",raw=>{
    expect(parseAiGameActorRecipientProposal(raw,offers)).toBeNull();
  });
  it("rejects non-wire values, malformed or ambiguous host offers and unsafe limits",()=>{
    const raw='{"respondents":["a"],"topic":"trade"}';
    expect(parseAiGameActorRecipientProposal(JSON.parse(raw),offers)).toBeNull();
    for(const invalid of [null,undefined,"offer",{}, {...offers,recipientIds:null},{...offers,topicIds:null},{...offers,recipientIds:[null]}])
      expect(parseAiGameActorRecipientProposal(raw,invalid as unknown as typeof offers)).toBeNull();
    for(const altered of [
      {...offers,recipientIds:["a","a"]},{...offers,recipientIds:["a",""]},
      {...offers,recipientIds:["a"," b"]},{...offers,recipientIds:["a","x".repeat(257)]},
      {...offers,recipientIds:new Array<string>(2)},
      {...offers,recipientIds:Array.from({length:129},(_,i)=>String(i))},
      {...offers,topicIds:["trade","trade"]},{...offers,topicIds:[]},
      {...offers,topicIds:Array.from({length:33},(_,i)=>String(i))},
      {...offers,maxReplyBytes:0},{...offers,maxReplyBytes:4097},{...offers,maxReplyBytes:1.5},{...offers,maxReplyBytes:Infinity},
    ])expect(parseAiGameActorRecipientProposal(raw,altered)).toBeNull();
  });
  it("uses the actual UTF-8 byte limit and preserves an explicitly offered unicode ID",()=>{
    const unicode='{"respondents":["é"],"topic":"trade"}',bytes=new TextEncoder().encode(unicode).byteLength;
    const exact={...offers,recipientIds:["é"],maxReplyBytes:bytes};
    expect(parseAiGameActorRecipientProposal(unicode,exact)).toEqual({respondents:["é"],topic:"trade"});
    expect(parseAiGameActorRecipientProposal(unicode,{...exact,maxReplyBytes:bytes-1})).toBeNull();
    expect(parseAiGameActorRecipientProposal(unicode,offers)).toBeNull();
  });
});
