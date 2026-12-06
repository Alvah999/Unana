import test from 'node:test';import assert from 'node:assert/strict';import {encodeSelection,decodeSelection,savedKey} from './selection.js';
const p={id:'rose',variants:[{id:'rose-90',stock:3},{id:'rose-100',stock:0}]};
test('selection link restores valid variant',()=>assert.deepEqual(decodeSelection(encodeSelection(p,p.variants[0]),[p]),{product:'rose',variant:'rose-90'}));
test('invalid product rejected',()=>assert.equal(decodeSelection('?product=bad',[p]),null));
test('unavailable variant not selected',()=>assert.deepEqual(decodeSelection('?product=rose&variant=rose-100',[p]),{product:'rose',variant:null}));
test('selection identity distinguishes sizes',()=>assert.notEqual(savedKey(p,p.variants[0]),savedKey(p,p.variants[1])));
