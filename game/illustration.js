// Original field-plate artwork. All geometry and grain are drawn locally.
const colors = {
  mite:['#ffb650','#a75428'], lace:['#b9dabc','#42776c'], husker:['#e0c587','#7b6944'],
  beetle:['#ffce83','#925228'], orchid:['#edabdd','#885c91'],
  spider:['#fa9570','#a0373a'], bishop:['#ffe08b','#a27232']
};

function rng(seed) {
  let value = seed;
  return () => {
    value = (Math.imul(1664525,value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function ellipse(ctx, x,y,rx,ry, angle, fill, line) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  if (fill) { ctx.fillStyle=fill; ctx.fill(); }
  if (line) { ctx.strokeStyle=line; ctx.stroke(); }
}

function shape(ctx, path, fill, line) {
  const outline = new Path2D(path);
  if (fill) { ctx.fillStyle=fill; ctx.fill(outline); }
  if (line) { ctx.strokeStyle=line; ctx.stroke(outline); }
}

function filament(ctx, x,y, w,h, color) {
  ctx.strokeStyle=color;
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.quadraticCurveTo(x+w*.8,y+h*.25,x+w,y+h);
  ctx.stroke();
}

export function drawChamber(canvas, species = 'mite') {
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const [light, dark] = colors[species] || colors.mite;
  const random = rng(315 + species.charCodeAt(1));
  const {width:w,height:h}=canvas;
  ctx.clearRect(0,0,w,h);
  const x=w*.64;
  const y=h*.48;
  const haze=ctx.createRadialGradient(x,y,20,x,y,w*.67);
  haze.addColorStop(0,dark);
  haze.addColorStop(.29,'#35372b');
  haze.addColorStop(.66,'#171e19');
  haze.addColorStop(1,'#111813');
  ctx.fillStyle=haze;
  ctx.fillRect(0,0,w,h);

  // Glasshouse ribs and the brass measuring reticle on its back wall.
  ctx.lineWidth=1;
  for (let i=0;i<6;i++) {
    ctx.strokeStyle=i%2 ? '#f4dd8a14' : '#f4dd8a2c';
    ctx.beginPath();
    ctx.moveTo(x-425+i*57,h);
    ctx.quadraticCurveTo(x-425+i*57,-175,x+45+i*24,-98);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x+425-i*57,h);
    ctx.quadraticCurveTo(x+425-i*57,-175,x-45-i*24,-98);
    ctx.stroke();
  }
  for (const radius of [111,126,148]) ellipse(ctx,x,y,radius,radius,0,null,light+'46');
  for (let i=0;i<72;i++) {
    const angle=i*Math.PI/36;
    const depth=i%6 ? 3 : 9;
    ctx.strokeStyle=light+(i%6 ? '48':'a0');
    ctx.beginPath();
    ctx.moveTo(x+Math.sin(angle)*146,y+Math.cos(angle)*146);
    ctx.lineTo(x+Math.sin(angle)*(146-depth),y+Math.cos(angle)*(146-depth));
    ctx.stroke();
  }
  for (let i=0;i<85;i++) {
    const px=random()*w, py=random()*h;
    ellipse(ctx,px,py,random()*1.7+.2,random()*1.2+.2,0,light+(i%9 ? '45':'aa'));
  }

  for (let i=0;i<37;i++) {
    const side=i%2 ? 1 : -1;
    const px=x+side*(155+random()*320);
    const length=65+random()*180;
    const tip=side*(10+random()*78);
    ctx.lineWidth=1+random()*2;
    filament(ctx,px,h+8,tip,-length,'#162218');
    for (let k=1;k<=5;k++) {
      const ratio=k/6;
      ellipse(ctx,px+tip*ratio+(k%2?10:-10),h-length*ratio,15+random()*13,4+random()*8,k%2?-.7:.7,i%3 ? '#202b20' : '#435038');
    }
  }

  ctx.save();
  ctx.translate(x,y+2);
  ctx.scale(h/300,h/300);
  drawSpecimen(ctx,species,light,dark,random);
  ctx.restore();

  const shade=ctx.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#0e171140');
  shade.addColorStop(.57,'#0d141000');
  shade.addColorStop(1,'#121a15');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,w,h);
}

function drawSpecimen(ctx,species,light,dark,random) {
  const armored=['beetle','husker','bishop'].includes(species);
  const royal=species==='bishop';
  const abdomen=armored ? 47 : 26;
  const glassWing='M 10 24 C 26 -13 43 -67 130 -84 C 153 -83 132 -48 109 -16 C 148 -28 133 27 88 58 C 64 74 42 63 10 24Z';
  const profiles = {
    spider:'M 13 7 C 27 -28 63 -48 94 -31 C 74 -13 48 17 20 32Z',
    lace:'M 8 17 Q 56 -74 172 -64 Q 149 -36 76 -8 Q 135 -18 144 3 Q 102 45 17 41Z',
    husker:'M 13 -17 Q 63 -66 102 -38 L 131 9 L 106 51 L 57 66 Q 18 47 13 -17Z',
    beetle:'M 13 -28 Q 68 -88 117 -50 Q 145 -9 105 53 Q 69 85 27 70Z',
    orchid:'M 6 14 C 10 -68 84 -103 91 -61 Q 89 -38 63 -14 Q 144 -56 149 -11 Q 148 23 88 32 Q 126 70 74 68 Q 23 60 6 14Z'
  };
  ctx.lineWidth=1.2;
  for (const side of [-1,1]) {
    ctx.save();
    ctx.scale(side,1);
    for(let i=0;i<(species==='spider'?4:3);i++) {
      const offset=i*16;
      const leg=`M ${15+i*3} ${5+offset/2} Q ${50+offset} ${-17+offset} ${72+offset} ${29+offset/2} L ${88+offset} ${64+offset/2}`;
      ctx.lineWidth=7-i;
      shape(ctx,leg,null,'#171910');
      ctx.lineWidth=1.4;
      shape(ctx,leg,null,light+'aa');
      ellipse(ctx,72+offset,29+offset/2,3,3,0,light);
    }
    const wing=profiles[species] || glassWing;
    const glaze=ctx.createLinearGradient(8,45,131,-83);
    glaze.addColorStop(0,'#29261d');
    glaze.addColorStop(.38,dark);
    glaze.addColorStop(.8,light);
    glaze.addColorStop(1,'#f0e0b8');
    ctx.save();
    ctx.shadowBlur=15;
    ctx.shadowColor=dark;
    ctx.lineWidth=2;
    shape(ctx,wing,glaze,light);
    ctx.restore();
    ctx.save();
    ctx.clip(new Path2D(wing));
    for (let i=0;i<14;i++) {
      ctx.lineWidth=i%4===0 ? 2 : .75;
      filament(ctx,14,25,68+i*5,-103+i*13,i%4===0 ? '#2c291ae0' : '#392d2260');
    }
    for(let i=0;i<86;i++) {
      const px=29+random()*113, py=random()*130-76;
      ellipse(ctx,px,py,random()*2.1+.3,random()*1.6+.2,.4,i%4 ? '#291e204d':'#fff2b7b0');
    }
    ctx.restore();
    if (!['spider','orchid','lace'].includes(species)) {
      ellipse(ctx,92,-33,13,21,.68,'#3a2428',light);
      ellipse(ctx,93,-34,7,12,.68,dark,'#efdab4aa');
      ellipse(ctx,95,-37,3,5,.68,light);
    }
    ctx.lineWidth=2;
    filament(ctx,10,-34,36,-54,light+'d0');
    ellipse(ctx,46,-88,4,6,.4,light);
    ctx.restore();
  }
  const coat=ctx.createLinearGradient(-47,-23,48,51);
  coat.addColorStop(0,light);
  coat.addColorStop(.4,dark);
  coat.addColorStop(1,'#201916');
  ctx.lineWidth=2;
  ellipse(ctx,0,19,abdomen,55,0,coat,light);
  for(let i=0;i<6;i++) {
    const size=abdomen*Math.sin((i+2)/8*Math.PI);
    const stripe=i*11-17;
    shape(ctx,`M ${-size} ${stripe} Q 0 ${stripe+21} ${size} ${stripe}`,null,i%2 ? light+'9a':'#352719');
  }
  ellipse(ctx,0,-29,25,22,0,coat,light);
  for (const side of [-1,1]) {
    ellipse(ctx,side*17,-30,10,11,side*.5,'#201b13',light);
    ellipse(ctx,side*17,-31,5,6,side*.5,'#fff1ae');
  }
  shape(ctx,'M 0 -48 L 8 -36 L 0 -21 L -8 -36Z','#30261a',light);
  if (royal) {
    ctx.lineWidth=3;
    shape(ctx,'M -29 -46 L -39 -82 L -12 -67 L 0 -105 L 12 -67 L 39 -82 L 29 -46 Q 0 -57 -29 -46 Z',coat,light);
    ellipse(ctx,0,-73,5,9,0,'#f7f2a6');
  }
}

const glyphs = {
  thorn:'M 9 43 Q 28 31 42 8 Q 37 28 39 37 L 25 35 L 22 45Z M 26 32 Q 23 19 13 15 Q 11 26 26 32',
  shell:'M 28 7 L 46 17 L 43 35 Q 38 44 28 49 Q 18 44 13 35 L 10 17Z M 28 14 L 28 40 M 17 23 L 39 23 M 20 31 L 36 31',
  pollen:'M 28 4 L 32 20 L 49 16 L 39 29 L 51 40 L 34 39 L 28 53 L 22 39 L 5 40 L 17 29 L 7 16 L 24 20Z',
  vine:'M 12 49 Q 46 25 22 15 Q 13 11 11 19 Q 9 28 18 29 M 29 33 Q 40 33 47 20 Q 35 19 29 33 M 23 41 Q 11 34 4 39 Q 8 49 23 41',
  sun:'M 28 4 L 33 20 L 50 28 L 33 33 L 28 52 L 23 33 L 6 28 L 23 20Z M 44 5 L 44 15 M 39 10 L 49 10'
};

export function drawGlyph(canvas, mark) {
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  const color = canvas.dataset.ink;
  ctx.translate(40,28);
  ctx.lineWidth=1;
  ellipse(ctx,0,0,26,24,0,null,color+'28');
  ellipse(ctx,0,0,20,19,0,null,color+'3a');
  for (let i=0;i<12;i++) {
    ctx.save();
    ctx.rotate(i*Math.PI/6);
    shape(ctx,'M 0 -24 L 0 -21',null,color+'72');
    ctx.restore();
  }
  ctx.scale(.68,.68);
  ctx.translate(-28,-28);
  ctx.lineWidth=2.2;
  shape(ctx,glyphs[mark],color+'26',color);
  ellipse(ctx,28,28,2.2,2.2,0,color);
}
