import { armorPose } from '../data/equipment.js';

// Phaser graphics share the scene clock and the 720 × 460 battle coordinates.
// Each short-lived layer reuses a single path buffer, even for a shower of sparks.
const TAU = Math.PI * 2;
const white = 0xfffef0;
const palettes = {
  knight: [0x91f2ff, 0x45b8ff, 0xffae3a, 0x92fcff],
  mage: [0xf099ff, 0xb27bff, 0xffbf37, 0xffc8fa],
};

function layer(scene, duration, draw, depth = 20, delay = 0) {
  const g = scene.add.graphics().setDepth(depth);
  scene.tweens.addCounter({
    from: 0, to: 1, duration, delay,
    onUpdate: tween => draw(g.clear(), tween.getValue()),
    onComplete: () => g.destroy(),
  });
}

function line(g, color, width, x1, y1, x2, y2, alpha = 1) {
  g.lineStyle(width, color, alpha).lineBetween(x1, y1, x2, y2);
}

function glow(g, x, y, radius, color) {
  for (let i = 1; i <= 4; i++) {
    g.fillStyle(color, 0.075 * i).fillCircle(x, y, radius * (5 - i) / 4);
  }
}

function star(g, x, y, r, color) {
  g.fillStyle(color);
  for (const side of [-1, 1]) {
    g.fillTriangle(x-r*.26, y, x+r*.26, y, x, y+side*r);
    g.fillTriangle(x, y-r*.19, x, y+r*.19, x+side*r*.78, y);
  }
}

function orbit(g, x, y, radius, rotation, n, color) {
  g.lineStyle(3, color, .8).strokeCircle(x, y, radius);
  g.lineStyle(1.5, color, .55).strokeCircle(x, y, radius*.87);
  for (let i=0; i<n; i++) {
    const a = rotation + TAU*i/n;
    const dx = Math.cos(a)*radius;
    const dy = Math.sin(a)*radius;
    line(g, color, 3, x+dx*.85, y+dy*.85, x+dx*1.08, y+dy*1.08);
    star(g, x+dx, y+dy, i%2 ? 5 : 10, white);
  }
}

export function impact(scene, x, y, color) {
  layer(scene, 410, (g, t) => {
    const r = 1 - (1-t)**3;
    g.setAlpha(1-t);
    glow(g, x, y, 100 - t*65, color);
    g.lineStyle(5*(1-t), color).strokeCircle(x, y, 94*r);
    star(g, x, y, 90*(1-t)**3, white);
    for (let i=0; i<16; i++) {
      const a = TAU*i/16 + .2;
      const dx = Math.cos(a) * (75+(i*23)%63);
      const dy = Math.sin(a) * (75+(i*23)%63);
      line(g, i%3 ? color : white, 2+(i%3), x+dx*r*r, y+dy*r*r, x+dx*r, y+dy*r);
    }
  }, 23);
}

export function smoke(scene, player) {
  const x = player.x + (Math.random()<.5 ? -84 : 84);
  const y = player.y+50;
  layer(scene, 1190, (g,t) => {
    const drift = 18*Math.sin(t*5);
    g.fillStyle(0x373548, .42*(1-t)).fillCircle(x+drift, y-t*155, 8+t*21);
    g.fillStyle(0xd8cbcf, .23*(1-t)).fillCircle(x+drift+10, y-t*156, 5+t*16);
    star(g, x+drift*.5, y-t*90, 7*(1-t), 0xff9c3c);
  });
}

// Curved sword fan with a narrow white cutting edge.
function cleave(g, x, y, a, r, color) {
  for (let i=0; i<16; i++) {
    const start = a+i*.125;
    const stop = start+.13;
    const width = Math.sin((i+.5)*Math.PI/16);
    g.lineStyle(24*width,color,.48).beginPath().arc(x,y,r,start,stop).strokePath();
    g.lineStyle(7*width,white).beginPath().arc(x,y,r+6,start,stop).strokePath();
  }
}

export function heroStrike(scene, mage, rank) {
  const color = (mage ? palettes.mage : palettes.knight)[rank-1];
  layer(scene, 415, (g,t) => {
    const p = Math.min(1, t*2.35);
    g.setAlpha(Math.min(1,(1-t)*2.2));
    if (mage) {
      const x = 295+205*p;
      const y = 185-34*Math.sin(p*Math.PI);
      for (let i=0; i<9; i++) {
        g.fillStyle(color, (9-i)*.08).fillCircle(x-i*12, y+i*3, (10-i)*2.6);
      }
      glow(g,x,y,53+rank*4,color);
      star(g,x,y,34+rank*4,white);
      if (rank === 2) orbit(g,367,185,52+t*40,TAU*t,6,color);
      if (rank === 3) orbit(g,x,y,42+p*37,2*t,12,color);
      if (rank === 4) {
        for (const sign of [-1,1]) {
          const h = sign*72*Math.sin(p*Math.PI);
          line(g,white,4,x-80,y+h*.65,x,y+h);
          star(g,x,y+h,22,color);
        }
      }
    } else {
      cleave(g, 301+p*72, 185, -2.1+t*1.85, 132, color);
      if (rank === 2) {
        for (let i=0; i<7; i++) {
          const offset = i%2 ? 20 : -23;
          line(g,color,10,322+i*29,185+offset,351+i*29,180-offset);
          line(g,white,3,322+i*29,185+offset,351+i*29,180-offset);
        }
      }
      if (rank === 3) cleave(g,353,195,-2.8+t*2,176,0xff6331);
      if (rank === 4) {
        cleave(g,370,168,.05-2*t,153,white);
        for (let i=0; i<9; i++) star(g,300+i*34,45+(i*51)%158+t*80,12,color);
      }
    }
  });
}

// Every enemy attack arrives at (226, 276) as the defender changes pose.
export function bossStrike(scene, stage) {
  layer(scene, 455, (g,t) => {
    const p = Math.min(t*2.1, 1);
    const x = 462-236*p;
    const y = 180+96*p;
    g.setAlpha(Math.min(1,(1-t)*2.1));
    switch (stage) {
      case 1: { // Phishing lure
        const h = y-74*Math.sin(p*Math.PI);
        line(g,0xffda86,4,465,132,x,h);
        g.fillStyle(0xffdd85).fillRoundedRect(x-28,h-20,56,39,6);
        for (const s of [-1,1]) line(g,0x805316,3,x+s*26,h-17,x,h+2);
        g.lineStyle(6,white).beginPath().arc(x-2,h+30,14,0,Math.PI).strokePath();
        line(g,white,5,x+12,h+30,x+12,h+15);
        break;
      }
      case 2: // Speed lines and password asterisks
        for (let i=0; i<7; i++) {
          const h = y-72+i*21;
          line(g, i%2 ? white : 0xff317d, i%2 ? 4 : 9, x+i%3*13,h, x+97+(i*31)%113,h-34);
          if (i%2) star(g,x,h,21,0xffbf34);
        }
        break;
      case 3: // Spectral USB wisps
        for (let i=-1; i<=1; i++) {
          const h = y+i*47+12*Math.sin(t*14+i);
          glow(g,x+19,h,62,0x63ffd2);
          g.fillStyle(0x9affea,.94).fillCircle(x,h,22).fillTriangle(x,h-22,x,h+22,x+83,h-11);
          for (const s of [-1,1]) g.fillStyle(0x112857).fillEllipse(x-7+s*6,h-2,5,11);
        }
        break;
      case 4: // Phone signal
        for (let i=0; i<4; i++) {
          const r = 18+(3-i)*24;
          g.lineStyle(8, i%2 ? white : 0xff942c).beginPath()
            .arc(x+80+i*13,y-26,r,1.86,3.73).strokePath();
        }
        break;
      case 5: // Ransom chain
        for (let i=0; i<10; i++) {
          const q = i/10;
          g.lineStyle(5,i%2 ? 0xa7b2cf : white).strokeEllipse(x+(445-x)*q,y+(168-y)*q+24*Math.sin(Math.PI*q),30,i%2 ? 10 : 20);
        }
        g.fillStyle(0x3d465d).fillCircle(x,y,39).lineStyle(5,0xff9456).strokeCircle(x,y,39);
        g.fillStyle(0xffbd63).fillRoundedRect(x-15,y-5,30,24,4).lineStyle(5,0xffbd63).strokeCircle(x,y-9,10);
        break;
      case 6: // Fake tickets
        for (let i=-1; i<=1; i++) {
          const u = x+i*i*34;
          const v = y+i*57;
          g.fillStyle(0xffcf64).fillRoundedRect(u-32,v-21,64,42,5);
          g.lineStyle(3,0xff7936).strokeRoundedRect(u-32,v-21,64,42,5);
          for (let k=0; k<16; k++) {
            if (k%3 !== 1) g.fillStyle(0x2a1346).fillRect(u-24+k%4*7,v-14+Math.floor(k/4)*7,6,6);
          }
          star(g,u+15,v,14,white);
        }
        break;
      case 7: // Patch clock
        g.fillStyle(0x39284b,.83).fillCircle(x,y,56);
        orbit(g,x,y,56,0,12,0xffce59);
        line(g,white,5,x,y,x+Math.sin(TAU*t)*37,y-Math.cos(TAU*t)*37);
        line(g,white,6,x,y,x-20,y-11);
        break;
      case 8: // Master key
        for (const i of [-1,0,1]) {
          const a = -.4+i*(1.2-p*.82);
          const dx = Math.cos(a), dy = Math.sin(a);
          const u = x+Math.abs(i)*18, v = y+i*23;
          line(g,0xffd249,11,u,v,u+dx*85,v+dy*85);
          g.lineStyle(9,0xffdc69).strokeCircle(u+dx*100,v+dy*100,18);
          for (const d of [6,23]) line(g,white,7,u+dx*d,v+dy*d,u+dx*d-dy*20,v+dy*d+dx*20);
        }
        break;
      case 9: // Cloud whirlpool
        for (let i=0; i<5; i++) {
          const angle = 9*t+TAU*i/5;
          g.lineStyle(11,i%2 ? 0x4fc7ff : 0x88fffb).beginPath()
            .arc(x,y,30+i*11,angle,angle+3.45).strokePath();
          g.fillStyle(white).fillCircle(x+Math.cos(angle)*(30+i*11),y+Math.sin(angle)*(30+i*11),6);
        }
        break;
      case 10: // Dark core
        glow(g,x,y,115,0xff225b);
        g.fillStyle(0x260428).fillCircle(x,y,46);
        orbit(g,x,y,54,TAU*t,8,0xff3147);
        for (let i=0; i<8; i++) {
          const a = i*TAU/8+4*t;
          line(g,0xff4758,6,x+Math.cos(a)*45,y+Math.sin(a)*45,x+Math.cos(a+.25)*102,y+Math.sin(a+.25)*102);
        }
        star(g,x,y,32,white);
        break;
    }
  });
}

// Armor is rebuilt bottom-to-top using two real sprites cropped at the same
// scan line. Never show a clean suit to a player who is still carrying damage.
export function forge(scene, gear, mage, equip) {
  const rank = gear.rank;
  const color = (mage ? palettes.mage : palettes.knight)[rank-1];
  const pose = armorPose(gear);
  const old = scene.player;
  const front = scene.add.image(old.x,old.y,pose.pack,pose.frame).setFlipX(mage).setDepth(11);
  const frame = front.frame.width;
  const origin = {x:old.x, y:old.y};
  const focus = {x:221, y:228};
  const burst = scene.add.graphics().setDepth(24);
  const back = scene.add.graphics().setDepth(7);
  front.setAlpha(0);
  const points = mage ? 6 : 8;
  scene.tweens.addCounter({
    from:0, to:1, duration:1440,
    onUpdate: tween => {
      const t = tween.getValue();
      const a = Math.min(1, t*4.8, (1-t)*4);
      const k = 1-(1-a)**3;
      const x = origin.x+(focus.x-origin.x)*k, y = origin.y+(focus.y-origin.y)*k;
      const size = 318+67*k;
      const p = Math.max(0,Math.min(1,(t-.218)/.29));
      const h = Math.round(frame * (1-p));
      old.setPosition(x,y).setDisplaySize(size,size).setCrop(0,0,frame,h).setAlpha(h ? 1 : 0);
      front.setPosition(x,y).setDisplaySize(size,size).setAlpha(p>0 ? 1 : 0).setCrop(0,h,frame,frame-h);
      back.clear().setAlpha(a).fillStyle(0x070e28,.76).fillRect(0,0,720,460);
      glow(back,x,y,235,color);
      orbit(back,x,y,150+k*42, t*1.5,points*2,color);
      for (let i=0;i<points*2;i++) {
        const theta = TAU*i/(points*2)-t*1.2;
        const dx = Math.cos(theta), dy = Math.sin(theta);
        const r = 210+24*Math.sin(6*t+i*2);
        line(back, i%2 ? white : color, 3, x+dx*175,y+dy*175,x+dx*r,y+dy*r,.66);
        if (rank===4) line(back,white,6,x+dx*202,y+dy*202,x+dx*r*1.31,y+dy*r*1.31,.42);
      }
      // Split brass and crystal plates converge on the new armor.
      burst.clear().setAlpha(a);
      if (p<1) {
        const edge = y + size*(.5-p);
        for (let i=0;i<5;i++) {
          burst.fillStyle(i===4 ? white : color,.12+i*.055)
            .fillEllipse(x,edge,size*1.04,65-14*i);
        }
        for (let i=0;i<16;i++) {
          const s = i%2 ? 1 : -1;
          const step = (t*1.67+i*.124)%1;
          const dx = s*(204-133*step);
          const py = y+(i%8-3.5)*47*(1-step*.43);
          const w = 21*(1-step*.65);
          burst.fillStyle(i%3 ? color : 0xffcd66,.93-step*.5)
            .fillTriangle(x+dx,py-14,x+dx-s*w,py,x+dx+s*w*.35,py+15);
          line(burst,white,2,x+dx,py-14,x+dx-s*w,py,.76);
          star(burst,x+((i*77)%335)-164,edge+(i%3-1)*9,5+i%8,white);
        }
      }
    },
    onComplete: () => {
      front.destroy(); back.destroy(); burst.destroy();
      old.setCrop();
      equip();
    },
  });
  scene.time.delayedCall(680, () => {
    impact(scene,focus.x,focus.y,color);
    layer(scene,730,(g,t)=>{
      g.setAlpha(1-t);
      for(let i=0;i<25;i++){
        const a=TAU*i/25;
        const r=90+140*(1-(1-t)**2);
        star(g,focus.x+Math.cos(a)*r,focus.y+Math.sin(a)*r-t*72,i%3?8:16,i%2?color:white);
      }
    },23);
  });
}

// First pin the demon's lock under a contracting seal. The fracture is made
// of cropped pieces of the actual boss frame, each with a distinct trajectory.
export function sealCore(scene, {x,y}, mage) {
  const color = mage ? 0xffa4fc : 0x8ff6ff;
  layer(scene,540,(g,t)=>{
    const r=180-111*t;
    glow(g,x,y,120*t,0xff4f74);
    orbit(g,x,y,r,t*2.35,8,0xffb86a);
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      let dx=x,dy=y;
      for(let j=1;j<=5;j++){
        const dist=35*j*t;
        const tx=x+Math.cos(a+.13*Math.sin(i*6+j*9))*dist;
        const ty=y+Math.sin(a+.13*Math.sin(i*6+j*9))*dist;
        line(g,0xff4e37,7,dx,dy,tx,ty,.69);
        line(g,white,2,dx,dy,tx,ty);
        dx=tx;dy=ty;
      }
    }
    for (const s of [-1,1]) {
      const q=Math.min(1,Math.max(0,(t-(s>0?.24:.5))*3.5));
      if (!q) continue;
      line(g,color,15,x-174,y+s*149,x-174+348*q,y+s*(149-q*298),.69);
      line(g,white,5,x-174,y+s*149,x-174+348*q,y+s*(149-q*298));
    }
  },22);
}

export function shatterCore(scene, {x,y}, mage) {
  const enemy = scene.enemy;
  const size = enemy.displayWidth;
  const n = 7, width = enemy.frame.width/n;
  const shards = [];
  const color = mage ? 0xffbaff : 0x81ebff;
  enemy.setAlpha(0);
  for(let row=0;row<n;row++) for(let col=0;col<n;col++){
    const u=(col+.5)/n,v=(row+.5)/n;
    const i=row*n+col, angle=Math.atan2(v-.5,u-.5)+.28*Math.sin(i*3.83);
    const shard=scene.add.image(x,y,'boss',3).setOrigin(u,v).setDisplaySize(size,size)
      .setCrop(col*width,row*width,width,width).setDepth(9);
    const speed=100+(i*67)%177;
    shards.push({shard,x:x+(u-.5)*size,y:y+(v-.5)*size,
      dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed-135,spin:Math.sin(i*2.43)*5});
  }
  scene.cameras.main.shake(190,.006);
  scene.tweens.addCounter({from:0,to:1,duration:885,
    onUpdate:tween=>{
      const t=tween.getValue();
      for(const f of shards) {
        f.shard.setPosition(f.x+f.dx*t,f.y+f.dy*t+262*t*t)
          .setRotation(f.spin*t).setAlpha(1-t*t).setDisplaySize(size*(1-t*.86),size*(1-t*.86));
      }
    },
    onComplete:()=>shards.forEach(f=>f.shard.destroy()),
  });
  layer(scene,960,(g,t)=>{
    const p=1-(1-t)**3;
    g.setAlpha(1-t);
    g.lineStyle(9*(1-t),color).strokeCircle(x,y,275*p);
    g.lineStyle(3,white).strokeCircle(x,y,235*p);
    glow(g,x,y,182*(1-t),0xffb651);
    star(g,x,y,196*(1-t)**4,white);
    for(let i=0;i<40;i++){
      const angle=i*TAU/40,dist=(107+(i*37)%151)*p;
      const px=x+Math.cos(angle)*dist,py=y+Math.sin(angle)*dist+134*t*t;
      star(g,px,py,3+(i%5)*2,i%2?0xffad46:color);
    }
  },24);
}

export function claimCard(scene, gear, mage) {
  const color = (mage ? palettes.mage : palettes.knight)[gear.rank-1];
  // Sparks fly from the dropped card to the actual equipped hero.
  const count = 5+gear.rank*2;
  layer(scene,984,(g,t)=>{
    const fade=Math.min(1,t*7,(1-t)*4);
    g.setAlpha(fade);
    orbit(g,535,181,80+55*Math.min(1,t*3),t*1.6,8,0xffcf64);
    for(let i=0;i<count;i++){
      const k=Math.max(0, Math.min(1,(t-i*.023)*1.33));
      const x=535-350*k;
      const y=181+88*k-Math.sin(Math.PI*k)*(64+i*7);
      star(g,x,y,4+i%8,i%2?white:color);
    }
  },15);
  layer(scene,760,(g,t)=>{
    g.setAlpha(1-t);
    g.lineStyle(5,color).strokeEllipse(178,410-260*t,250+45*t,44);
    for(let i=0;i<11;i++)star(g,58+i*25,374-t*(90+i*17),7,(gear.damage && i%2)?0xffac60:color);
  },18,530);
}
