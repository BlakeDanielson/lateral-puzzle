import test from 'node:test';
import assert from 'node:assert/strict';
import {availableGuides,sessionGuides} from '../data/session-guides.mjs';
test('December pack releases at midnight Phoenix and never before',()=>{
 assert.equal(availableGuides(Date.parse('2026-12-01T06:59:59.999Z')).length,4);
 assert.equal(availableGuides(Date.parse('2026-12-01T07:00:00.000Z')).length,8);
 assert.equal(new Set(sessionGuides.map(g=>g.id)).size,8);
 for(const g of sessionGuides){for(const key of ['premise','solution','run','extension'])assert.ok(g[key]?.length>30);assert.equal(g.reflection.length,3);assert.equal(g.hints.length,3);assert.ok(Array.isArray(g.facts));}
});
