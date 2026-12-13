// Field guide and combat vocabulary.
export const cards = {
  thorn: { name:'Thorncast', kind:'Strike', mark:'thorn', cost:1, hit:8 },
  husk: { name:'Huskplate', kind:'Guard', mark:'shell', cost:1, guard:7 },
  dust: { name:'Pollen Dart', kind:'Seed', mark:'pollen', cost:1, hit:4, pollen:2 },
  snap: { name:'Snapvine', kind:'Harvest', mark:'vine', cost:1, hit:8, harvest:4 },
  sift: { name:'Spore Sift', kind:'Seed', mark:'pollen', cost:0, pollen:1, draw:1 },
  crook: { name:'Crooked Ivy', kind:'Seed', mark:'vine', cost:1, guard:5, pollen:2 },
  lantern: { name:'Lantern Fruit', kind:'Harvest', mark:'sun', cost:2, hit:15, harvest:5 },
  flint: { name:'Flintbark', kind:'Guard', mark:'shell', cost:1, guard:10 },
  gale: { name:'Amber Gale', kind:'Seed', mark:'pollen', cost:1, hit:5, pollen:3 },
  sundew: { name:'Sundew Net', kind:'Harvest', mark:'vine', cost:1, guard:7, harvest:4 },
  stock: { name:'Rootstock', kind:'Guard', mark:'shell', cost:0, guard:4 },
  flash: { name:'Sun Splinter', kind:'Strike', mark:'sun', cost:0, hit:5 },
  tangle: { name:'Tanglebloom', kind:'Seed', mark:'pollen', cost:2, hit:12, guard:7, pollen:3 },
  prism: { name:'Prism Thorn', kind:'Harvest', mark:'thorn', cost:1, hit:12, harvest:4 },
  sap: { name:'Quick Sap', kind:'Guard', mark:'sun', cost:0, draw:2, guard:2 },
  nectar: { name:'Black Nectar', kind:'Seed', mark:'pollen', cost:1, pollen:4, draw:1 },
  braid: { name:'Bramble Braid', kind:'Strike', mark:'thorn', cost:2, hit:22 },
  mantle: { name:'Glass Mantle', kind:'Guard', mark:'shell', cost:2, guard:19, draw:1 }
};

export const starter = ['thorn','husk','dust','snap','sift','thorn','thorn','husk','husk','dust'];
export const rewardPool = Object.keys(cards).filter(id => !starter.includes(id));
export const relics = {
  amber: { name:'Amber Lens', effect:'First Strike each turn deals +4 damage.' },
  comb: { name:'Fossil Comb', effect:'Begin every combat with 3 Pollen on the enemy.' },
  bell: { name:'Brass Calyx', effect:'Begin every combat with 4 energy and 6 cards.' },
  moss: { name:'Heart Lichen', effect:'Recover 8 vitality after every battle.' }
};

const attack = amount => ({ label:'Attack', attack:amount });
const shell = (amount, cleanse = 0) => ({ label:cleanse ? 'Molt' : 'Fortify', block:amount, cleanse });
const double = amount => ({ label:'Twin strike', attack:amount, repeat:2 });

export const enemies = {
  mite: { name:'Lantern Mite', room:'The Glass Nursery', sub:'Glasswing scavenger', hp:41, moves:[attack(8),shell(7),attack(12)] },
  lace: { name:'Lacewing', room:'The Silken Gallery', sub:'Spindle-class drifter', hp:51, moves:[double(5),attack(13),shell(8,2)] },
  husker: { name:'Husk Herald', room:'The Husk Archive', sub:'Chitin-class sentry', hp:55, moves:[shell(11),attack(15),attack(11)] },
  beetle: { name:'Bell Scarab', room:'The Chime Chamber', sub:'Elite · Armored warden', hp:69, moves:[attack(12),{label:'Shell charge',attack:9,block:9},double(8)] },
  orchid: { name:'The Orchid Mimic', room:'The Violet Conservatory', sub:'Elite · Bloom-class warden', hp:72, moves:[double(6),shell(10,2),attack(20)] },
  spider: { name:'Cinder Weaver', room:'The Heat Vents', sub:'Kiln-class ambusher', hp:60, moves:[attack(14),double(7),shell(9)] },
  bishop: { name:'The Gilded Regent', room:'The Heart Vault', sub:'Boss · Keeper of the last bloom', hp:114, moves:[{label:'Royal guard',attack:10,block:8},attack(18),shell(13,3),double(10)],
    fierce:[double(10),attack(24),{label:'Royal purge',attack:13,block:12,cleanse:4}] }
};

export const roomKinds = {
  fight:{ name:'Combat', icon:'✦' }, elite:{ name:'Elite', icon:'✧' },
  rest:{ name:'Rest', icon:'✿' }, cache:{ name:'Cache', icon:'◇' },
  boss:{ name:'Boss', icon:'♛' }
};

export function describeCard(card) {
  const parts = [];
  if (card.hit) parts.push(`Deal ${card.hit} damage.`);
  if (card.guard) parts.push(`Gain ${card.guard} block.`);
  if (card.pollen) parts.push(`Mark ${card.pollen} Pollen.`);
  if (card.harvest) parts.push(`Spend Pollen for +${card.harvest} damage each.`);
  if (card.draw) parts.push(`Draw ${card.draw}.`);
  return parts.join(' ');
}
