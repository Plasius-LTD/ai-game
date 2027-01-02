import {describe,expect,it} from "vitest";
import {parseActorWireObject} from "../src/actor-wire.js";

describe("bounded actor JSON wire",()=>{
  it("keeps native string/value semantics and independently scoped members",()=>{
    const raw=String.raw`{"same":1,"Same":2,"nested":[{"same":3},{"same":4},[{"same":5}]],"quote\\key":"\\\" } [ } : {","\uD83D\uDE00":"snow","a\/b":false,"literal\\u0061":null,"a":0,"__proto__":{"same":6}}`;
    const result=parseActorWireObject(raw,4096);
    expect(result).toEqual(JSON.parse(raw));
    expect(Object.hasOwn(result,"__proto__")).toBe(true);
    expect(parseActorWireObject(' { "a" \t\r\n : "same" , "b": "same" } ',4096)).toEqual({a:"same",b:"same"});
  });
  it.each([
    '{"a":1,"a":1}',
    '{"nested":[[{"target":1,"target":2}]]}',
    String.raw`{"\u0061":1,"a":2}`,
    String.raw`{"\uD83D\uDE00":1,"😀":2}`,
    String.raw`{"a\/b":1,"a/b":2}`,
    String.raw`{"a\\b":1,"a\u005cb":2}`,
    '{"__proto__":1,"__proto__":2}',
    '{"":1,"":2}',
    '{"a":1,"a" \t\r\n : 2}',
  ])("rejects repeated decoded identities (including nested member scope)",raw=>{
    expect(()=>parseActorWireObject(raw,4096)).toThrow(TypeError);
  });
  it("bounds UTF-8 bytes before syntax parsing, and rejects non-wire inputs",()=>{
    const value='{"a":"😀"}';const size=new TextEncoder().encode(value).length;
    expect(parseActorWireObject(value,size)).toEqual({a:"😀"});
    expect(()=>parseActorWireObject(value,size-1)).toThrow(TypeError);
    expect(()=>parseActorWireObject(value,1)).toThrow(TypeError);
    let read=false;const notWire={get a(){read=true;return 1;}};
    expect(()=>parseActorWireObject(notWire,4096)).toThrow(TypeError);expect(read).toBe(false);
    for(const invalid of ["null","[]","1",'"text"',"true","{",'{ "a": 1, }']){
      expect(()=>parseActorWireObject(invalid,4096)).toThrow();
    }
  });
  it("scans deep array/object scopes iteratively within the byte limit",()=>{
    const depth=2000;
    const raw='{"root":'+'['.repeat(depth)+'{"x":1}'+']'.repeat(depth)+'}';
    let node:unknown=parseActorWireObject(raw,8192).root;
    for(let i=0;i<depth;i++){
      if(!Array.isArray(node))throw Error("missing array");
      node=node[0];
    }
    expect(node).toEqual({x:1});
    expect(()=>parseActorWireObject(raw.replace('{"x":1}','{"x":1,"x":2}'),8192)).toThrow(TypeError);
  });
});
