const {chromium}=require('playwright'),assert=require('assert');
const open=async(p)=>{p.on('pageerror',console.log);p.setDefaultTimeout(2000);await p.goto('http://localhost:3000')};
(async()=>{
 let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  let p=await b.newPage();await open(p);
  await p.click('aside .primary');await p.fill('#nameBox','Travel Paris');await p.click('#editor .primary');
  await p.reload();await p.click('#aiBtn');await p.fill('#q','Paris');await p.press('#q','Enter');
  console.log(await p.innerText('#grid'));await p.fill('#q','reading');assert.equal((await p.innerText('#answer')).trim(),'');assert(!(await p.innerText('#grid')).includes('Paris'));await p.fill('#q','');assert.equal((await p.innerText('#heading')).trim(),'Recent memories');
  assert.equal(await p.locator('#sideClose').isVisible(),false);await p.setViewportSize({width:375,height:760});await p.click('#menu');assert.equal(await p.locator('#sideClose').isVisible(),true);await p.click('#sideClose');assert.equal(await p.evaluate(()=>document.activeElement.id),'menu');await p.click('#menu');await p.mouse.click(350,300);assert.equal(await p.evaluate(()=>side.classList.contains('open')),false);assert.equal(await p.evaluate(()=>document.activeElement.id),'menu');await p.click('#menu');await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>side.classList.contains('open')),false);assert.equal(await p.evaluate(()=>document.activeElement.id),'menu');await p.click('#menu');await p.click('#nav button:nth-child(2)');
  console.log(await p.locator('article').count(),await p.evaluate(()=>document.body.scrollWidth));
  // Identical text can belong to different dated memories or collections.
  for(const width of [1280,375]){
   let imported=await b.newPage({viewport:{width,height:760}});await open(imported);
   const original={t:'Weekly check-in',b:'Review the sample notes.',c:0,time:1700000000000};
   const later={...original,time:1700000001000},differentCategory={...original,c:1};
   const backup=[original,later,differentCategory,original];
   async function importBackup(){
    const message=imported.waitForEvent('dialog').then(async dialog=>{const text=dialog.message();await dialog.accept();return text});
    await imported.setInputFiles('#upload',{name:'fictional-memories.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
    return message;
   }
   const firstSummary=await importBackup();
   const importedKeys=()=>imported.evaluate((title)=>data.filter(d=>d.t===title).map(d=>[d.c,d.time]),original.t);
   assert.deepStrictEqual(await importedKeys(),[[0,original.time],[0,later.time],[1,original.time]],'same text with a different date or category is not a duplicate');
   assert.equal(firstSummary,'3 memories imported · 1 duplicate skipped');
   assert.equal(await importBackup(),'0 memories imported · 4 duplicates skipped');
   await imported.reload();
   assert.deepStrictEqual(await importedKeys(),[[0,original.time],[0,later.time],[1,original.time]],'reimport skips exact duplicates and keeps all distinct notes');
   await imported.close();
  }

  // Favorite toggles must roll back when persistence fails (#17).

  {
   const favorites=await b.newPage({
    viewport:{width:1280,height:760}
   });

   const ordinary={
    id:'fixture-favorite-1',
    t:'Fictional meeting',
    b:'Sample meeting notes.',
    c:0,
    time:1700000000000,
    f:false
   };

   const starred={
    id:'fixture-favorite-2',
    t:'Fictional travel',
    b:'Sample travel plans.',
    c:2,
    time:1700000001000,
    f:true
   };

   await favorites.addInitScript(notes=>{
    if(!localStorage.getItem('recallOS')){
     localStorage.setItem(
      'recallOS',
      JSON.stringify(notes)
     );
    }
   },[ordinary,starred]);

   await open(favorites);

   const first=favorites
    .locator('article',{hasText:ordinary.t})
    .getByRole('button',{name:'Toggle favorite'});

   const second=favorites
    .locator('article',{hasText:starred.t})
    .getByRole('button',{name:'Toggle favorite'});

   const saved=()=>favorites.evaluate(
    ()=>JSON.parse(localStorage.getItem('recallOS'))
   );

   // Force persistence failure.

   await favorites.evaluate(()=>{
    window.persistAttempts=0;

    window.persist=()=>{
     window.persistAttempts++;
     return false;
    };
   });

   // Test 1: Failed favorite operation.

   await first.click();

   assert.strictEqual(
    await first.locator('svg').getAttribute('fill'),
    'none',
    'Failed favorite operation must restore the unstarred state'
   );

   // Test 2: Failed unfavorite operation.

   await second.click();

   assert.strictEqual(
    await second.locator('svg').getAttribute('fill'),
    'currentColor',
    'Failed unfavorite operation must restore the starred state'
   );

   assert.strictEqual(
    await favorites.evaluate(()=>window.persistAttempts),
    2,
    'Both attempts must invoke persistence'
   );

   // Test 3: Stored data must remain unchanged.

   assert.deepStrictEqual(
    await saved(),
    [ordinary,starred]
   );

   // Test 4: Favorites list must remain unchanged.

   await favorites.click('#nav button:nth-child(3)');

   assert.equal(
    await favorites.locator('article').count(),
    1
   );

   assert(
    (await favorites.innerText('#grid')).includes(starred.t)
   );

   // Reload restores normal persistence.

   await favorites.reload();

   // Test 5: Successful favorite operation.

   await first.click();

   assert.strictEqual(
    (await saved()).find(d=>d.id===ordinary.id).f,
    true
   );

   // Test 6: Successful unfavorite operation.

   await second.click();

   assert.strictEqual(
    (await saved()).find(d=>d.id===starred.id).f,
    false
   );

   // Test 7: Successful changes must survive reload.

   await favorites.reload();
   await favorites.click('#nav button:nth-child(3)');

   assert.equal(
    await favorites.locator('article').count(),
    1
   );

   assert(
    (await favorites.innerText('#grid')).includes(ordinary.t)
   );

   console.log('Favorite rollback regression tests passed');

   await favorites.close();
  }


  // Editing a fictional note must not change its age, identity, or sample status.
  for(const width of [1280,375]){
   const edited=await b.newPage({viewport:{width,height:760}});
   const sample={id:'fixture-sample',t:'Sample meeting',b:'Bring the agenda.',c:0,time:1700000000000,f:true,demo:true,custom:'retained'};
   const ordinary={id:'fixture-ordinary',t:'Fictional travel',b:'Draft a plan.',c:2,time:1700000001000,f:false};
   await edited.addInitScript(notes=>{
    if(!localStorage.getItem('recallOS'))localStorage.setItem('recallOS',JSON.stringify(notes));
   },[sample,ordinary]);
   await open(edited);
   await edited.locator('article',{hasText:sample.t}).focus();
   await edited.keyboard.press('Enter');
   await edited.fill('#nameBox','Sample meeting revised');
   await edited.fill('#bodyBox','Bring the revised agenda.');
   await edited.selectOption('#category',{index:2});
   await edited.click('#editor .primary');
   const notes=()=>edited.evaluate(()=>JSON.parse(localStorage.getItem('recallOS')));
   const revised={...sample,t:'Sample meeting revised',b:'Bring the revised agenda.',c:1};
   assert.deepStrictEqual((await notes()).find(d=>d.id===sample.id),revised);
   await edited.reload();
   assert.deepStrictEqual((await notes()).find(d=>d.id===sample.id),revised);
   if(width<800)await edited.click('#menu');
   await edited.getByRole('button',{name:'Settings'}).click();
   await edited.getByRole('button',{name:'Remove sample memories'}).click();
   assert.deepStrictEqual(await notes(),[ordinary],'the edited sample remains removable');
   if(width<800 && !(await edited.evaluate(()=>side.classList.contains('open'))))await edited.click('#menu');
   await edited.click('aside .primary');
   await edited.fill('#nameBox','New fictional memory');
   const started=await edited.evaluate(()=>Date.now());
   await edited.click('#editor .primary');
   const now=await edited.evaluate(()=>Date.now());
   const created=(await notes()).find(d=>d.t==='New fictional memory');
   assert(created&&created.time>=started&&created.time<=now,'new notes still receive their creation time');
   assert.strictEqual(created.f,false);
   assert.ok(!created.demo);
   await edited.close();
  }

  // Two tabs share one profile. Keep B's editor open while A saves so B writes from a stale snapshot.
  let ctx=await b.newContext(),a=await ctx.newPage(),c=await ctx.newPage();
  await open(a);await open(c);
  await c.click('aside .primary');
  await a.click('aside .primary');await a.fill('#nameBox','Note Alpha');await a.click('#editor .primary');
  await c.fill('#nameBox','Note Beta');await c.click('#editor .primary');
  await a.reload();await a.click('#nav button:nth-child(2)');let grid=await a.innerText('#grid');
  assert(grid.includes('Note Alpha')&&grid.includes('Note Beta'),'both additions survive a stale save');
  // B deletes Alpha from a stale snapshot while A adds Gamma. The delete applies and Gamma survives.
  await c.reload();await c.click('#nav button:nth-child(2)');
  await c.locator('article',{hasText:'Note Alpha'}).click();
  await a.click('aside .primary');await a.fill('#nameBox','Note Gamma');await a.click('#editor .primary');
  c.once('dialog',d=>d.accept());await c.click('#removeBtn');
  await a.reload();await a.click('#nav button:nth-child(2)');grid=await a.innerText('#grid');
  assert(grid.includes('Note Gamma')&&!grid.includes('Note Alpha')&&grid.includes('Note Beta'),'stale delete keeps unrelated additions');
  await c.reload();await c.click('#nav button:nth-child(2)');grid=await c.innerText('#grid');
  assert(grid.includes('Note Beta')&&grid.includes('Note Gamma')&&!grid.includes('Note Alpha'),'merged state persists');
 }finally{await b.close()}
})()