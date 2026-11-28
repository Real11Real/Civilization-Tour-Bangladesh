// Era-appropriate clothing palettes for the crowd system.

const SKIN = ['#8d5a3b', '#a0694a', '#7a4a30', '#b07a55', '#6e4129', '#9a6446', '#86553a'];
const HAIR = ['#120e0b', '#1b1410', '#241a13', '#120e0b'];
const SAREE = ['#d9b35a', '#b5452e', '#8a2f2a', '#c76d2d', '#e0c08a', '#2f6b4f', '#7a2f5a', '#c03a3a', '#e3a33a', '#3c5a8a'];
const SHIRT = ['#f2f0ea', '#9ab7d3', '#e6d3a3', '#5a7a9a', '#c9473d', '#3c6e5a', '#d9d4c5', '#2f3e5c', '#e8b44a', '#7b4a8a', '#ffffff'];
const PANTS = ['#2f3a52', '#3a3a3a', '#6b5d4a', '#1f2430', '#4a5560', '#8a7a62'];
const LUNGI = ['#2c4a7a', '#3a6b4a', '#6b2d3a', '#4a3a6b', '#2d5a5a', '#7a5a2a'];

export function dress(r, kind, extra = {}) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const skin = pick(SKIN);
  const hairColor = r() < 0.12 ? '#bdb6ab' : pick(HAIR);
  let o;
  switch (kind) {
    case 'ancientMan':
      o = { skin, topBare: true, armsBare: true, top: skin, lower: 'legs', legs: pick(['#e8dcc0', '#d9c79a', '#c9a96a', '#efe6d0']), sash: r() < 0.55 ? pick(['#e9dcc0', '#c98f3a', '#a8452c', '#e3c27a']) : null, head: r() < 0.3 ? 'turban' : 'hair', headColor: pick(['#efe6d0', '#c98f3a', '#e0c890']), feet: skin, hairColor, beard: r() < 0.3 };
      break;
    case 'ancientWoman': {
      const c = pick(SAREE);
      o = { skin, top: c, armsBare: true, lower: 'skirt', bottom: c, sash: c, bun: true, head: 'hair', feet: skin, hairColor };
      break;
    }
    case 'monk': {
      const c = r() < 0.6 ? '#7a2c22' : '#c0682e';
      o = { skin, top: c, sleeve: r() < 0.5 ? skin : c, lower: 'skirt', bottom: c, sash: c, head: 'bald', hair: false, feet: skin };
      break;
    }
    case 'sultanMan':
      o = { skin, top: pick(['#f1ede2', '#e6dcc4', '#d8cfb8']), lower: 'coat', bottom: pick(['#f1ede2', '#e6dcc4']), legs: '#efe9dc', head: r() < 0.7 ? 'turban' : 'cap', headColor: pick(['#f4f1e8', '#e9dfc4', '#4d7a3a']), beard: r() < 0.6, hairColor, sash: r() < 0.3 ? '#e8dcc0' : null };
      break;
    case 'villagerMan':
      o = { skin, top: r() < 0.4 ? skin : pick(['#f1ede2', '#e6dcc4', '#9ab7d3']), topBare: r() < 0.4, armsBare: true, lower: r() < 0.6 ? 'skirt' : 'legs', bottom: pick(LUNGI), legs: '#e8dcc0', head: r() < 0.25 ? 'turban' : 'hair', headColor: pick(['#b8402e', '#e9dfc4', '#c9a14a']), sash: r() < 0.35 ? pick(['#b8402e', '#e0d6bc']) : null, feet: skin, hairColor, beard: r() < 0.25 };
      break;
    case 'villagerWoman': {
      const c = pick(SAREE);
      o = { skin, top: c, lower: 'skirt', bottom: c, sash: c, bun: true, head: r() < 0.45 ? 'veil' : 'hair', headColor: c, feet: skin, hairColor };
      break;
    }
    case 'mughalNoble': {
      const c = pick(['#e9d8a6', '#d14b3a', '#3d6c8c', '#f0e6d0', '#7a3b6b', '#2f6b4f']);
      o = { skin, top: c, lower: 'coat', bottom: c, legs: '#efe8d8', sash: '#d9a944', head: 'turban', headColor: pick(['#f0e6d0', '#d9a944', '#c0392b', '#e8d2a0']), beard: r() < 0.7, hairColor, feet: '#8a2a2a' };
      break;
    }
    case 'mughalSoldier':
      o = { skin, top: pick(['#8a3b2a', '#6b4a2a', '#7a2f2f']), lower: 'coat', bottom: '#8a3b2a', legs: '#d8cfb8', sash: '#d9a944', head: 'turban', headColor: '#c9a14a', beard: r() < 0.8, hairColor, carry: 'spear' };
      break;
    case 'mughalWoman': {
      const c = pick(['#b3263a', '#d9a944', '#5a2f7a', '#2f6b4f', '#e06a8a', '#f0e0c0']);
      o = { skin, top: c, lower: 'skirt', bottom: c, sash: pick(['#f0e0c0', '#d9a944']), head: 'veil', headColor: pick(['#f0e0c0', c, '#e8c8d8']), feet: skin, hairColor };
      break;
    }
    case 'weaver':
      o = { skin, topBare: true, armsBare: true, top: skin, lower: 'skirt', bottom: pick(['#e8dcc0', '#d9c79a']), head: 'hair', hairColor, sash: '#efe6d0', beard: r() < 0.4 };
      break;
    case 'babu':
      o = { skin, top: pick(['#f4f1e8', '#efe8d6']), lower: 'legs', legs: '#f4f1e8', sash: r() < 0.6 ? pick(['#e8dcc0', '#c8b48a']) : null, head: 'hair', hairColor, carry: r() < 0.45 ? 'umbrella' : null, carryColor: '#1d1d1f', feet: '#2a1d14' };
      break;
    case 'nawabi':
      o = { skin, top: pick(['#2d2a33', '#4a3b2a', '#3a4a5a', '#e9e2d0']), lower: 'coat', bottom: pick(['#2d2a33', '#4a3b2a']), legs: '#f1ede2', head: 'fez', headColor: '#a51f2a', beard: r() < 0.6, hairColor, feet: '#1d1712' };
      break;
    case 'british':
      o = { skin: pick(['#e8c4a8', '#f0d0b8', '#e2b89a']), top: '#b9a77a', lower: 'coat', bottom: '#b0a070', legs: '#b0a070', head: 'helmet', headColor: '#ece4cc', hairColor: pick(['#6b4a2a', '#c9a66b', '#3a2a1a']), feet: '#2a1d14', carry: r() < 0.3 ? 'staff' : null, carryColor: '#4a3020' };
      break;
    case 'porter':
      o = { skin, topBare: true, armsBare: true, top: skin, lower: 'shorts', bottom: pick(LUNGI), legs: skin, head: 'turban', headColor: pick(['#b8402e', '#e9dfc4']), carry: 'basket', carryColor: '#a8844a', feet: skin, hairColor };
      break;
    case 'student52m':
      o = { skin, top: '#f4f2ec', lower: 'legs', legs: '#f4f2ec', head: 'hair', hairColor, sash: r() < 0.3 ? '#151515' : null, feet: skin, carry: 'carry' in extra ? extra.carry : 'flowers' };
      break;
    case 'student52f':
      o = { skin, top: '#f4f2ec', lower: 'skirt', bottom: '#f4f2ec', sash: r() < 0.7 ? '#151515' : '#b3202a', bun: true, head: 'hair', hairColor, feet: skin, carry: 'carry' in extra ? extra.carry : 'flowers' };
      break;
    case 'visitorM':
      o = { skin, top: pick(['#f4f2ec', '#e0e8e4', '#d64545', '#2f7a4f', '#f4f2ec']), lower: 'legs', legs: pick(['#f4f2ec', ...PANTS]), head: r() < 0.15 ? 'cap' : 'hair', headColor: '#f4f2ec', hairColor, beard: r() < 0.3, carry: extra.carry, feet: '#2a1d14' };
      break;
    case 'visitorF': {
      const c = pick(['#c0262f', '#0a6b45', '#f4f2ec', '#e0262f', '#2f7a4f']);
      o = { skin, top: c, lower: 'skirt', bottom: c, sash: pick(['#0a6b45', '#c0262f', '#f4f2ec']), bun: true, head: r() < 0.3 ? 'veil' : 'hair', headColor: pick(['#0a6b45', '#c0262f']), hairColor, carry: extra.carry, feet: skin };
      break;
    }
    case 'modernMan':
      o = r() < 0.18
        ? { skin, top: pick(['#f2f0ea', '#9ab7d3']), lower: 'skirt', bottom: pick(LUNGI), head: r() < 0.3 ? 'cap' : 'hair', headColor: '#f4f2ec', hairColor, beard: r() < 0.4, feet: skin }
        : { skin, top: pick(SHIRT), lower: 'legs', legs: pick(PANTS), head: r() < 0.12 ? 'cap' : 'hair', headColor: pick(['#f4f2ec', '#1f2430', '#c9473d']), hairColor, beard: r() < 0.25, carry: r() < 0.2 ? 'bag' : null, carryColor: '#2a2a2e', feet: '#1d1712' };
      break;
    case 'modernWoman': {
      const roll = r();
      const c = pick(SAREE);
      if (roll < 0.22) o = { skin, top: '#1b1b20', lower: 'skirt', bottom: '#1b1b20', head: 'veil', headColor: '#1b1b20', feet: '#1d1712' };
      else if (roll < 0.6) o = { skin, top: c, lower: 'coat', bottom: c, legs: pick(['#f4f2ec', c, '#1f2430']), sash: pick(SAREE), head: r() < 0.45 ? 'veil' : 'hair', headColor: pick(SAREE), bun: r() < 0.3, hairColor, carry: r() < 0.2 ? 'bag' : null, carryColor: '#6b3a2a', feet: '#1d1712' };
      else o = { skin, top: c, lower: 'skirt', bottom: c, sash: c, bun: true, head: 'hair', hairColor, carry: r() < 0.2 ? 'bag' : null, carryColor: '#4a2a2a', feet: '#1d1712' };
      break;
    }
    case 'child':
      o = { skin, top: pick(SHIRT), lower: 'shorts', bottom: pick(PANTS), legs: skin, head: 'hair', hairColor: '#120e0b', feet: skin, ...(extra.ancient ? { topBare: true, armsBare: true, top: skin, bottom: '#e8dcc0' } : {}) };
      break;
    case 'vendor':
      o = { skin, top: '#f0ece0', armsBare: true, lower: 'skirt', bottom: pick(LUNGI), head: r() < 0.4 ? 'turban' : 'hair', headColor: '#b8402e', hairColor, beard: r() < 0.4, feet: skin };
      break;
    case 'puller':
      o = { skin, top: pick(['#f0ece0', '#9ab7d3', '#e6d3a3']), armsBare: true, lower: 'skirt', bottom: pick(LUNGI), head: 'turban', headColor: pick(['#b8402e', '#c9a14a', '#e9dfc4']), hairColor, feet: skin };
      break;
    default:
      o = { skin, top: '#ccc', lower: 'legs', legs: '#555', head: 'hair', hairColor };
  }
  return { ...o, ...extra.over };
}

export function childScale(r) {
  return 0.6 + r() * 0.15;
}
