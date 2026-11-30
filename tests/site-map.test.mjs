import test from 'node:test';
import assert from 'node:assert/strict';
import {SECTIONS,HUB_IDS,tabOf,sectionOfPage,isHubPage} from '../site/js/site-map.js';
import {hubPage} from '../site/js/hubs.js';
import {isLiveHash} from '../site/js/live-curriculum.js';
const link=(p,id)=>'#'+p+(id?'/'+id:'');
test('five sections, every tab in exactly one of them',()=>{
 assert.deepEqual(SECTIONS.map(s=>s.id),['learn','practice','explore','read','teach']);
 const tabs=SECTIONS.flatMap(s=>s.tabs.map(t=>t[0]));
 assert.equal(new Set(tabs).size,tabs.length,'a tab in two sections');
 for(const id of tabs)assert.ok(isLiveHash('#'+id),id);
 for(const s of SECTIONS)for(const t of s.tabs)assert.equal(t.length,6,'icon and a sentence in both languages: '+t[0]);
});
test('hubs: every hub is a live route, lists exactly its tabs, and routes resolve to a section',()=>{
 assert.deepEqual(HUB_IDS,['practice','explore','read','teach']);
 for(const id of HUB_IDS){assert.ok(isLiveHash('#'+id));assert.ok(!isLiveHash('#'+id+'/x'));assert.ok(isHubPage(id));assert.equal(sectionOfPage(id).id,id);}
 for(const s of SECTIONS.filter(s=>s.hub)){
  const html=hubPage({section:s,pair:(fr)=>fr,link});
  assert.equal([...html.matchAll(/data-hub-tab="([^"]+)"/g)].length,s.tabs.length);
 }
 assert.equal(sectionOfPage('chapter').id,'learn');assert.equal(sectionOfPage('bank','annales').id,'practice');assert.equal(sectionOfPage('bank','seconde').id,'practice');
 assert.equal(sectionOfPage('slides').id,'teach');assert.equal(sectionOfPage('gallery').id,'explore');assert.equal(tabOf('workshop'),'resources');
});
