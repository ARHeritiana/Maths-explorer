import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {homePage} from '../site/js/welcome.js';
import {discoveryIndex} from '../site/js/discovery.js';
import {labs,challenges} from '../site/js/content.js';
import {liveCourses,isLiveHash} from '../site/js/live-curriculum.js';
import {resourceCatalog} from '../dist/js/resources-data.js';
const index=discoveryIndex({labs,challenges,chapters:resourceCatalog.chapters});
const setup=(language=0,{last=''}={})=>{
 const t=x=>x[language],pair=(fr,en)=>t([fr,en]);
 const dom=new JSDOM(homePage({t,pair,index,last,link:(p,id)=>'#'+p+(id?'/'+id:'')}),{url:'https://example.test/'});
 return {dom,root:dom.window.document.querySelector('main')};
};
for(const language of [0,1])test(`home: one button per live class, four student sections, a teacher door, language ${language}`,()=>{
 const {root}=setup(language);
 assert.deepEqual([...root.querySelectorAll('.class-pick')].map(a=>a.getAttribute('href')),liveCourses.map(c=>'#resources/'+c.id));
 assert.deepEqual([...root.querySelectorAll('.class-pick b')].map(b=>b.textContent),liveCourses.map(c=>c.title[0]),'curriculum labels remain French');
 assert.deepEqual([...root.querySelectorAll('[data-home-section]')].map(a=>a.dataset.homeSection),['learn','practice','explore','read']);
 assert.equal(root.querySelector('.home-door-teacher a').getAttribute('href'),'#teach');
 assert.equal(root.querySelectorAll('#home-figure-stage').length,1);
 assert.equal(root.querySelectorAll('select,input').length,0,'no form to fill before reaching a chapter');
 for(const a of root.querySelectorAll('a[href^="#"]'))assert.ok(isLiveHash(a.hash),a.hash);
});
test('home resumes an actual chapter and ignores an unknown one',()=>{
 assert.equal(setup(0,{last:'premiere-02'}).root.querySelector('.home-resume a').hash,'#chapter/premiere-02');
 assert.equal(setup(0,{last:'zz-01'}).root.querySelector('.home-resume'),null);
});
