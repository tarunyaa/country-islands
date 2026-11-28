import test from 'node:test';
import assert from 'node:assert/strict';
import {handleLegacyService} from '../src/services/legacy-services.js';
const req=p=>new Request('https://example.test'+p);
test('unknown routes fall through and login never invents success',async()=>{
 assert.equal(await handleLegacyService(req('/missing')),null);
 assert.equal(await handleLegacyService(req('/base.php')),null);
 assert.equal(await (await handleLegacyService(req('/login.php'))).text(),'answer=nologin');
});
test('time is fresh and uncached',async()=>{
 const before=Math.floor(Date.now()/1000);const r=await handleLegacyService(req('/time.php'));
 const value=Number(await r.text());assert.ok(value>=before&&value<=Math.floor(Date.now()/1000));assert.equal(r.headers.get('cache-control'),'no-store');
});
test('inventory is URL encoded and contains the apostrophe',async()=>{
 const text=await (await handleLegacyService(req('/get_inventory_menu.php'))).text();
 const params=new URLSearchParams(text);assert.equal(params.get('answer'),'ok');assert.equal(JSON.parse(params.get('json')).Vampire,"Vampire's Curse");
});
test('POST category values are encoded once and items keep string IDs',async()=>{
 const r=await handleLegacyService(new Request('https://example.test/list_redeemable_items.php',{method:'POST',body:new URLSearchParams({cats:'2001|A B&?'} )}));
 const data=JSON.parse((await r.text()).slice(11));assert.equal(data['2001'][0].id,'3081');assert.deepEqual(data['A+B%26%3F'],[]);
});
test('GET cats is ignored like PHP POST and unsupported image returns501',async()=>{
 const text=await (await handleLegacyService(req('/list_redeemable_items.php?cats=2001'))).text();assert.equal(text,'items_info={"":[]}');
 assert.equal((await handleLegacyService(req('/save_image.php'))).status,501);
});
