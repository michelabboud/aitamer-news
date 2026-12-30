// Shared unchanged between the manager and AI Tamer. No storage, network or DOM.
export const manifestLimit = 2 * 1024 * 1024;
const maxAds = 2000;
const validId = id => typeof id==='string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(id);
const contexts = ['home','news','models','dev','tools','devops','rust','general'];
const slots = ['story-card','banner','article-end','article-card'];
const modes = ['fixed','random','weighted','scheduled','exclusive'];
export const imageKey = /^images\/[a-f0-9]{64}\.(?:png|jpg|webp)$/;
function check(condition, message) {
  if (!condition) throw new Error(message);
}
function record(value, keys, name) {
  check(value && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).every(k=>keys.includes(k)), 'Unexpected field in '+name);
}
function integer(n,min,max) {
  return Number.isSafeInteger(n) && n>=min && n<=max;
}
function list(value, allowed) {
  return Array.isArray(value) && value.length && new Set(value).size===value.length &&
    value.every(x=>allowed.includes(x));
}
function date(value) {
  return value==='' || (typeof value==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,19)===value.slice(0,19));
}
export function validate(m,hosts=['blackcats.clothing']) {
  record(m,['schemaVersion','revision','site','enabled','placements','campaigns'],'manifest');
  check(m.schemaVersion===1 && m.site==='aitamer.news' && typeof m.enabled==='boolean' &&
    integer(m.revision,0,Number.MAX_SAFE_INTEGER),'Invalid site, version or status');
  check(new TextEncoder().encode(JSON.stringify(m)).length<=manifestLimit,'Manifest exceeds 2 MiB');
  const p=m.placements;
  record(p,['home','news','section','article','articleMiddle','firstPosition','everyPosts','maxCards'],'placements');
  check(['home','news','section'].every(k=>['off','story-card','banner'].includes(p[k])) &&
    ['off','article-end','article-card'].includes(p.article) &&
    (!Object.hasOwn(p,'articleMiddle') || ['off','article-end','article-card'].includes(p.articleMiddle)),'Unknown placement');
  check(integer(p.firstPosition,3,31) && integer(p.everyPosts,6,30) && integer(p.maxCards,1,12),'Invalid card spacing or cap');
  check(Array.isArray(m.campaigns) && m.campaigns.length<=maxAds,'Expected up to '+maxAds+' ads');
  const seen=new Set(),groups=new Map();
  for (const c of m.campaigns) {
    record(c,['id','advertiser','product','alt','price','href','enabled','habitats','placements','mode',
      'priority','weight','startsAt','endsAt','images','groupId','productWeight'],'campaign');
    check(validId(c.id) && !seen.has(c.id),'Invalid or duplicate campaign ID');
    seen.add(c.id);
    const require=(ok,reason)=>check(ok,c.id+' · '+reason);
    for (const [key,max] of Object.entries({advertiser:80,product:100,alt:180,price:40})) {
      require(typeof c[key]==='string' && (key==='price'||c[key].trim()) && c[key].length<=max &&
        !/[\x00-\x1f\x7f]/.test(c[key]),'Invalid '+key);
    }
    const link=typeof c.href==='string' && /^https:\/\/([a-z0-9.-]+)\/products\/[a-z0-9-]{1,180}$/.exec(c.href);
    require(link && hosts.includes(link[1]),'Use a canonical product link from an approved shop');
    require(typeof c.enabled==='boolean' && list(c.habitats,contexts) && list(c.placements,slots),'Choose targets and placements');
    require(modes.includes(c.mode) && integer(c.priority,0,100) && integer(c.weight,1,1000),'Invalid mode, priority or weight');
    require(date(c.startsAt) && date(c.endsAt) && (c.mode!=='scheduled'||(c.startsAt&&c.endsAt)) &&
      (!c.startsAt || !c.endsAt || Date.parse(c.startsAt)<Date.parse(c.endsAt)),'Invalid UTC schedule');
    if(Object.hasOwn(c,'groupId')||Object.hasOwn(c,'productWeight')){
      require(validId(c.groupId)&&integer(c.productWeight,1,1000),'Invalid group or product weight');
      const policy=JSON.stringify([link[1],c.advertiser,c.enabled,c.mode,c.weight,c.priority,
        c.startsAt,c.endsAt,[...c.habitats].sort(),[...c.placements].sort()]);
      const group=groups.get(c.groupId)??{policy,urls:new Set()};
      require(policy===group.policy&&!group.urls.has(c.href),'Inconsistent campaign group or duplicate destination');
      group.urls.add(c.href);
      groups.set(c.groupId,group);
    }
    record(c.images,['card','728x90','320x100'],'images');
    require(Object.values(c.images).every(v=>typeof v==='string' && imageKey.test(v)),'Invalid image key');
    for (const slot of c.placements) {
      require(slot.endsWith('card')?c.images.card:c.images['728x90']&&c.images['320x100'],'Missing artwork for '+slot);
    }
  }
  return m;
}

function pool(manifest,{habitat,slot,format,now=Date.now(),exclude=[]}) {
  if(!manifest.enabled || !contexts.includes(habitat) || !slots.includes(slot) ||
    !(slot.endsWith('card')?format==='card':['728x90','320x100'].includes(format))) return [];
  const candidates=manifest.campaigns.filter(c=>c.enabled && c.habitats.includes(habitat) &&
    c.placements.includes(slot) && c.images[format] &&
    (!c.startsAt || Date.parse(c.startsAt)<=now) && (!c.endsAt || now<Date.parse(c.endsAt)));
  const exclusive=candidates.filter(c=>c.mode==='exclusive');
  const used=new Set(manifest.campaigns.filter(c=>exclude.includes(c.id)).map(c=>c.href));
  // An exclusive booking must not leak a competitor into the second slot.
  const remaining=(exclusive.length?exclusive:candidates).filter(c=>!used.has(c.href));
  const priority=Math.max(...remaining.map(c=>c.priority));
  // Each campaign receives one entry regardless of catalog size. Ungrouped
  // ads keep their own identity even when their ID matches a group name.
  const groups=new Map();
  for(const c of remaining){
    if(c.priority!==priority)continue;
    const key=c.groupId??c;
    if(!groups.has(key))groups.set(key,{mode:c.mode,weight:c.mode==='random'?1:c.weight,products:[]});
    groups.get(key).products.push(c);
  }
  const top=[...groups.values()];
  const fixed=top.find(c=>c.mode==='fixed'||c.mode==='exclusive');
  return fixed?[fixed]:top;
}
function draw(items,rng,field) {
  if(items.length<2) return items[0]??null;
  let result=rng()*items.reduce((sum,c)=>sum+c[field],0);
  for (const item of items) if ((result-=item[field])<0) return item;
  return items.at(-1);
}
function pick(groups,rng){
  const group=draw(groups,rng,'weight');
  return group?draw(group.products,rng,'productWeight'):null;
}
export function choose(manifest,context,rng=Math.random) {
  return pick(pool(manifest,context),rng);
}
export function simulate(manifest,context,count=10000,hosts) {
  validate(manifest,hosts);
  check(integer(count,1,100000),'Invalid sample size');
  const items=pool(manifest,context);
  const results=Object.create(null);
  for(let n=0;n<count;n++){
    const id=pick(items,Math.random)?.id??'-';
    results[id]=(results[id]??0)+1;
  }
  return results;
}
