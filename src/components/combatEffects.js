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

export function forge(scene, {x,y}, rank, mage, reveal) {
  const color = (mage ? palettes.mage : palettes.knight)[rank-1];
  layer(scene, 1170, (g,t) => {
    g.setAlpha(Math.min(1,t*6,(1-t)*2.5));
    glow(g,x,y-22,225,color);
    orbit(g,x,y-24,102+65*Math.min(1,t*3),t*2.5,12,color);
    for (let i=0; i<12; i++) {
      const a = TAU*i/12-t*.5;
      line(g,white,3,x+Math.cos(a)*90,y+Math.sin(a)*90,x+Math.cos(a)*228,y+Math.sin(a)*228,.32);
    }
  }, 6);
  layer(scene, 630, (g,t) => {
    const strength = Math.sin(Math.PI*t)**3;
    for (let i=0; i<6; i++) {
      const w = strength*(316-i*46);
      g.fillStyle(i>2 ? white : color,.22*strength).fillRect(x-w/2,0,w,424);
    }
    g.lineStyle(5,color,1-t).strokeEllipse(x,420-t*337,310,51);
  });
  scene.time.delayedCall(310, () => {
    reveal();
    impact(scene,x,y-15,color);
    scene.tweens.add({targets:scene.player,y:y-32,duration:315,yoyo:true,ease:'Sine.easeInOut'});
  });
  layer(scene, 1100, (g,t) => {
    g.setAlpha(Math.min(1,(1-t)*2));
    for (let i=0; i<24; i++) {
      const a = TAU*i/24+t*.9;
      const radius = 94+Math.sin(i*9)*38+t*67;
      star(g,x+Math.cos(a)*radius,y+Math.sin(a)*radius+53-t*153,
        3+Math.sin((t*4+i)*Math.PI)**2*10, i%3 ? white : color);
    }
  }, 22, 250);
}
