import test from 'node:test';
import assert from 'node:assert/strict';
import {Pond} from '../src/simulation.js';

const snapshot=pond=>JSON.stringify({
  tick:pond.tick,resources:[pond.nutrients,pond.water,pond.detritus,pond.sunlight],
  organisms:pond.organisms.map(({id,type,x,y,energy,age})=>[id,type,x,y,energy,age])
});

test('same seed produces the same initial world and trajectory',()=>{
  const a=new Pond(4102),b=new Pond(4102);
  assert.equal(snapshot(a),snapshot(b));
  for(let i=0;i<500;i++){a.step();b.step()}
  assert.equal(snapshot(a),snapshot(b));
});

test('simulation keeps resources and organism state finite and bounded',()=>{
  const pond=new Pond(99);
  for(let i=0;i<2400;i++){
    pond.step();
    assert.ok(pond.organisms.length<=260);
    for(const value of [pond.nutrients,pond.water,pond.detritus,pond.sunlight,pond.clarity])
      assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
    for(const o of pond.organisms){
      assert.ok(Number.isFinite(o.x)&&o.x>=.025&&o.x<=.975);
      assert.ok(Number.isFinite(o.y)&&o.y>=.04&&o.y<=.96);
      assert.ok(Number.isFinite(o.energy)&&o.energy>=0&&o.energy<=1.5);
    }
  }
});

test('population counts reconcile with the organism collection',()=>{
  const pond=new Pond(123);
  for(let i=0;i<300;i++)pond.step();
  const counts=pond.counts();
  assert.equal(counts.producer+counts.grazer+counts.decomposer,pond.organisms.length);
  assert.equal(pond.history.length,60);
  assert.equal(pond.history.at(-1).tick,pond.tick-(pond.tick%4));
});

test('inspection returns a live organism and null for an unknown id',()=>{
  const pond=new Pond(7),first=pond.organisms[0];
  assert.equal(pond.get(first.id),first);
  assert.equal(pond.get(-1),undefined);
});

test('decomposers consume detritus while gaining energy',()=>{
  const pond=new Pond(81);
  pond.organisms=pond.organisms.filter(o=>o.type==='decomposer').slice(0,1);
  const decomposer=pond.organisms[0];
  decomposer.energy=.7;
  pond.detritus=.8;
  const before=pond.detritus;
  const energyBefore=decomposer.energy;
  pond.step();
  assert.ok(pond.detritus<before);
  assert.ok(decomposer.energy>energyBefore);
});

test('producer nutrient uptake uses the calibrated per-producer coefficient',()=>{
  const pond=new Pond(20261203);
  const initial=pond.nutrients;
  const producers=pond.counts().producer;
  const expectedUptake=producers*.000015;
  pond.step();
  const expectedMinimum=initial+.0015+.18*.004-expectedUptake;
  assert.ok(Math.abs(pond.nutrients-expectedMinimum)<1e-12);
});

test('grazers cannot gain energy from an exhausted producer',()=>{
  const pond=new Pond(7001);
  const producer={...pond.organisms.find(o=>o.type==='producer'),x:.5,y:.5,energy:.001,age:0,maxAge:10000};
  const grazers=pond.organisms.filter(o=>o.type==='grazer').slice(0,2).map(o=>({...o,x:.5,y:.5,energy:.5,age:0,maxAge:10000}));
  pond.organisms=[producer,...grazers];
  pond.nutrients=0;
  pond.water=0;
  pond.detritus=0;
  const before=grazers.map(g=>g.energy);
  pond.step();
  assert.equal(producer.energy,0);
  assert.deepEqual(grazers.map(g=>g.energy),before.map(value=>value-.0038));
});

test('multiple grazers share only the producer energy that actually exists',()=>{
  const pond=new Pond(7002);
  const producer={...pond.organisms.find(o=>o.type==='producer'),x:.5,y:.5,energy:.2,age:0,maxAge:10000};
  const grazers=pond.organisms.filter(o=>o.type==='grazer').slice(0,2).map(o=>({...o,x:.5,y:.5,energy:.5,age:0,maxAge:10000}));
  pond.organisms=[producer,...grazers];
  pond.nutrients=0;
  pond.water=0;
  pond.detritus=0;
  const producerAfterMaintenance=.2-.0018;
  const energyBefore=grazers.map(g=>g.energy);
  pond.step();
  const transferredEnergy=grazers.reduce((sum,g,i)=>sum+(g.energy-(energyBefore[i]-.0038)),0);
  assert.ok(producer.energy>=0);
  assert.ok(Math.abs(producer.energy)<1e-12);
  assert.ok(Math.abs(transferredEnergy-producerAfterMaintenance*(.018/.13))<1e-12);
});
