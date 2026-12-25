const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export class Random {
  constructor(seed=12345){this.seed=seed>>>0||1}
  next(){this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296}
  between(a,b){return a+(b-a)*this.next()}
}
export class Pond {
  constructor(seed=20261203,{observer=null,movementScale=1,feedingRadiusScale=1,producerGrowthScale=1,producerReproductionScale=1,grazerStarvationScale=1,grazerLifespanScale=1,foragingStrategy='first',producerDispersalScale=1}={}){
    this.observer=typeof observer==='function'?observer:null;
    this.movementScale=Number.isFinite(movementScale)&&movementScale>=0?movementScale:1;
    this.feedingRadiusScale=Number.isFinite(feedingRadiusScale)&&feedingRadiusScale>=0?feedingRadiusScale:1;
    this.producerGrowthScale=Number.isFinite(producerGrowthScale)&&producerGrowthScale>=0?producerGrowthScale:1;this.producerReproductionScale=Number.isFinite(producerReproductionScale)&&producerReproductionScale>=0?producerReproductionScale:1;
    this.grazerStarvationScale=Number.isFinite(grazerStarvationScale)&&grazerStarvationScale>=0?grazerStarvationScale:1;
    this.grazerLifespanScale=Number.isFinite(grazerLifespanScale)&&grazerLifespanScale>=0?grazerLifespanScale:1;
    this.foragingStrategy=foragingStrategy==='nearest'?'nearest':'first';
    this.producerDispersalScale=Number.isFinite(producerDispersalScale)&&producerDispersalScale>=0?producerDispersalScale:1;
    this.seed=seed>>>0;this.random=new Random(this.seed);this.tick=0;this.day=1;
    this.nutrients=.62;this.water=.82;this.detritus=.18;this.sunlight=.55;
    this.organisms=[];this.nextId=1;this.history=[];
    for(let i=0;i<42;i++)this.spawn('producer');
    for(let i=0;i<13;i++)this.spawn('grazer');
    for(let i=0;i<8;i++)this.spawn('decomposer');
    this.record();
  }
  emit(event){if(this.observer)this.observer(event)}
  spawn(type,x=this.random.between(.04,.96),y=this.random.between(.08,.92)){
    const traits={producer:[.7,150],grazer:[.8,115],decomposer:[.65,180]}[type];
    const lifespanScale=type==='grazer'?this.grazerLifespanScale:1;
    const o={id:this.nextId++,type,x,y,energy:this.random.between(.55,1),age:0,maxAge:traits[1]*this.random.between(.7,1.3)*lifespanScale,size:this.random.between(2.2,4.4),phase:this.random.next()*6.28,vx:this.random.between(-.0015,.0015),vy:this.random.between(-.001,.001)};
    this.organisms.push(o);this.emit({kind:'birth',tick:this.tick,id:o.id,type:o.type,parentId:null,energy:o.energy,maxAge:o.maxAge});return o;
  }
  step(){
    this.tick++;this.day=1+Math.floor(this.tick/240);
    const cycle=(this.tick%240)/240;
    this.sunlight=.08+.84*(.5+.5*Math.sin(cycle*Math.PI*2-Math.PI/2));
    const {random:r}=this;
    const producers=this.organisms.filter(o=>o.type==='producer');
    const grazers=this.organisms.filter(o=>o.type==='grazer');
    const decomposers=this.organisms.filter(o=>o.type==='decomposer');
    this.nutrients=clamp(this.nutrients+.0015+this.detritus*.004-producers.length*.000015);
    this.water=clamp(this.water-.00012+Math.sin(this.tick/190)*.00008);
    this.detritus=clamp(this.detritus+.0004-decomposers.length*.00022);
    for(const o of [...this.organisms]){
      o.age++;o.phase+=.025;
      if(o.type==='producer'){
        const growth=this.sunlight*this.nutrients*this.water*.009*this.producerGrowthScale;
        o.energy+=growth-.0018;
        if(o.energy>1.18){const roll=this.organisms.length<260?r.next():null;const success=roll!==null&&roll<Math.min(1,.035*this.producerReproductionScale);this.emit({kind:'producer-reproduction-check',tick:this.tick,id:o.id,type:'producer',eligible:true,roll,success,energy:o.energy,nutrients:this.nutrients,water:this.water});if(success){const parentEnergyBeforeBirth=o.energy;o.energy*=.58;const parentEnergyAfterBirth=o.energy;const child=this.spawn('producer',clamp(o.x+r.between(-.035,.035)*this.producerDispersalScale,.02,.98),clamp(o.y+r.between(-.035,.035)*this.producerDispersalScale,.03,.97));this.emit({kind:'producer-reproduction',tick:this.tick,id:child.id,type:'producer',parentId:o.id,energy:child.energy,parentEnergyBeforeBirth,parentEnergyAfterBirth})}}
      }else if(o.type==='grazer'){
        const radiusSquared=.003*this.feedingRadiusScale*this.feedingRadiusScale;
        let food=null;
        if(this.foragingStrategy==='nearest'){
          let nearestDistance=Infinity;
          for(const candidate of producers){
            if(candidate.energy<=0)continue;
            const distance=(candidate.x-o.x)**2+(candidate.y-o.y)**2;
            if(distance<radiusSquared&&distance<nearestDistance){food=candidate;nearestDistance=distance;}
          }
        }else{
          food=producers.find(p=>(p.x-o.x)**2+(p.y-o.y)**2<radiusSquared&&p.energy>0);
        }
        if(this.observer){
          const inRangeProducers=producers.filter(p=>(p.x-o.x)**2+(p.y-o.y)**2<radiusSquared);
          const positiveEnergyCandidates=inRangeProducers.filter(p=>p.energy>0);
          this.emit({kind:'grazer-foraging-scan',tick:this.tick,id:o.id,type:'grazer',inRangeCount:inRangeProducers.length,positiveEnergyCount:positiveEnergyCandidates.length,depletedInRangeCount:inRangeProducers.length-positiveEnergyCandidates.length,selectedFoodId:food?.id??null});
        }
        if(food){
          const intake=Math.min(.13,food.energy);
          food.energy-=intake;
          const assimilated=intake*(.018/.13);
          o.energy+=assimilated;
          this.emit({kind:'feed',tick:this.tick,id:o.id,type:'grazer',foodId:food.id,intake,assimilated,energyAfter:o.energy});
        }else{ o.energy-=.0038*this.grazerStarvationScale; this.emit({kind:'no-food',tick:this.tick,id:o.id,type:'grazer',energyAfter:o.energy}); }
        if(o.energy>1.12){const roll=r.next();this.emit({kind:'reproduction-check',tick:this.tick,id:o.id,type:'grazer',eligible:true,roll,success:roll<.025&&this.organisms.length<260,energy:o.energy});if(roll<.025&&this.organisms.length<260){const parentId=o.id;o.energy*=.58;const child=this.spawn('grazer',o.x,o.y);this.emit({kind:'reproduction',tick:this.tick,id:child.id,type:'grazer',parentId,energy:child.energy})}}
      }else{
        const intake=Math.min(.004,this.detritus*.012);
        this.detritus=clamp(this.detritus-intake*.35);
        o.energy+=intake-.002;
        if(o.energy>1.2&&r.next()<.018&&this.organisms.length<260){o.energy*=.55;this.spawn('decomposer',o.x,o.y)}
      }
      o.energy=clamp(o.energy,0,1.5);
      o.vx=clamp(o.vx+r.between(-.00022,.00022),-.002,.002);
      o.vy=clamp(o.vy+r.between(-.00018,.00018),-.0016,.0016);
      o.x=clamp(o.x+o.vx*this.movementScale,.025,.975);o.y=clamp(o.y+o.vy*this.movementScale,.04,.96);
      if(o.x===.025||o.x===.975)o.vx*=-1;if(o.y===.04||o.y===.96)o.vy*=-1;
    }
    const before=this.organisms.length;
    this.organisms=this.organisms.filter(o=>{
      const dead=o.energy<=.015||o.age>o.maxAge;
      if(dead){this.detritus=clamp(this.detritus+.008);this.emit({kind:'death',tick:this.tick,id:o.id,type:o.type,age:o.age,energy:o.energy,maxAge:o.maxAge,reason:o.energy<=.015?'energy':'age',x:o.x,y:o.y});}
      return !dead;
    });
    if(this.tick%4===0)this.record();
    return before-this.organisms.length;
  }
  record(){
    const counts=this.counts();
    this.history.push({tick:this.tick,...counts,nutrients:this.nutrients,water:this.water});
    if(this.history.length>60)this.history.shift();
  }
  counts(){
    const c={producer:0,grazer:0,decomposer:0};
    for(const o of this.organisms)c[o.type]++;
    return c;
  }
  get(id){return this.organisms.find(o=>o.id===id)}
  get clarity(){return clamp(this.water*.65+(1-this.detritus)*.35)}
}