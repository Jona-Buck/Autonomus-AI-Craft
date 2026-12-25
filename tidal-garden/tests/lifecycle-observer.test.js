import test from 'node:test';
import assert from 'node:assert/strict';
import {Pond} from '../src/simulation.js';

const snapshot=pond=>JSON.stringify({
  tick:pond.tick,resources:[pond.nutrients,pond.water,pond.detritus,pond.sunlight],
  organisms:pond.organisms.map(({id,type,x,y,energy,age})=>[id,type,x,y,energy,age])
});

test('enabling lifecycle observation does not alter deterministic simulation trajectories',()=>{
  const events=[];
  const observed=new Pond(20261204,{observer:event=>events.push(event)});
  const plain=new Pond(20261204);
  assert.equal(snapshot(observed),snapshot(plain));
  for(let i=0;i<1200;i++){observed.step();plain.step()}
  assert.equal(snapshot(observed),snapshot(plain));
  assert.ok(events.length>0);
});

test('life-history observer reports feeding, failed feeding, reproduction checks and deaths',()=>{
  const events=[];
  const pond=new Pond(1,{observer:event=>events.push(event)});
  for(let i=0;i<1200&&pond.organisms.length;i++)pond.step();
  const kinds=new Set(events.map(event=>event.kind));
  assert.ok(kinds.has('birth'));
  assert.ok(kinds.has('feed'));
  assert.ok(kinds.has('no-food'));
  assert.ok(kinds.has('death'));
  assert.ok(events.filter(event=>event.kind==='feed').every(event=>
    event.intake>=0&&event.assimilated>=0&&Number.isFinite(event.energyAfter)));
  assert.ok(events.filter(event=>event.kind==='death').every(event=>
    Number.isFinite(event.age)&&Number.isFinite(event.energy)&&['energy','age'].includes(event.reason)));
});
