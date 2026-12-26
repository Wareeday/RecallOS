const {chromium}=require('playwright'),assert=require('assert');
const open=async(p)=>{p.on('pageerror',console.log);p.setDefaultTimeout(2000);await p.goto('http://localhost:3000')};
(async()=>{
 let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  // Auto must still work when Work is much larger than the other collections.
  for(const width of [1280,375]){
   const auto=await b.newPage({viewport:{width,height:760}});
   await auto.addInitScript(()=>localStorage.setItem('recallOS',JSON.stringify([
    {t:'Fictional project',b:'agenda '.repeat(1000),c:0,time:1700000000000},
    {t:'Fictional vacation',b:'seaside',c:2,time:1700000001000}
   ])));
   await open(auto);
   if(width<800)await auto.click('#menu');
   await auto.click('aside .primary');
   const suggestion=()=>auto.locator('#category option').first().textContent();
   for(const [title,expected] of [['the is for','Work'],['meeting zorblax quibber','Work'],['travel','Personal'],['zorblax quibber snizzle','Work']]){
    await auto.fill('#nameBox',title);
    assert.equal(await suggestion(),'Auto · '+expected,title);
   }
   await auto.fill('#bodyBox','seaside');
   assert.equal(await suggestion(),'Auto · Personal');
   await auto.fill('#bodyBox','');
   await auto.click('#editor .primary');
   assert.equal(await auto.evaluate(()=>JSON.parse(localStorage.getItem('recallOS')).find(d=>d.t==='zorblax quibber snizzle').c),0);
   await auto.close();
  }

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

  // Search results are announced through a polite live region.
  {
   const live=await b.newPage();await open(live);
   await live.click('aside .primary');await live.fill('#nameBox','Travel Paris');await live.click('#editor .primary');
   await live.fill('#q','Paris');
   assert.strictEqual((await live.innerText('#resultStatus')).trim(),'','nothing is announced while typing');
   await live.press('#q','Enter');
   assert.strictEqual((await live.locator('#resultStatus').textContent()).trim(),'1 result found');
   await live.fill('#q','zzzz');await live.press('#q','Enter');
   assert.strictEqual((await live.locator('#resultStatus').textContent()).trim(),'No memories found');
   assert.strictEqual(await live.getAttribute('#resultStatus','aria-live'),'polite');
   await live.close();
  }
  // Toggling Local AI must not submit a draft search or leave the current view.
  {
   const ai=await b.newPage();await open(ai);
   await ai.fill('#q','Paris');
   await ai.click('#aiBtn');
   assert.strictEqual(await ai.inputValue('#q'),'Paris','draft text is kept');
   assert.strictEqual(await ai.evaluate(()=>query),'','draft is not submitted');
   assert.strictEqual(await ai.innerText('#heading'),'Press Enter to search','draft is not turned into a search');
   await ai.press('#q','Enter');await ai.click('#aiBtn');
   assert.strictEqual(await ai.evaluate(()=>query),'Paris','a submitted search stays active');
   await ai.click('#nav button:nth-child(3)');
   await ai.evaluate(()=>toggleAI());
   assert.strictEqual(await ai.innerText('#heading'),'Favorites','Favorites stays open');
   await ai.close();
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

  // Editor labels, Space/Enter on cards, star keyboard behavior, and focus return on close.
  for(const width of [1280,375]){
   const a11y=await b.newPage({viewport:{width,height:760}});
   await open(a11y);
   assert.equal(await a11y.locator('label[for="nameBox"]').count(),1);
   assert.equal(await a11y.locator('label[for="bodyBox"]').count(),1);
   assert.equal(await a11y.locator('label[for="category"]').count(),1);
   if(width<800)await a11y.click('#menu');
   await a11y.click('#newBtn');
   assert.equal(await a11y.evaluate(()=>editor.open),true);
   await a11y.keyboard.press('Escape');
   assert.equal(await a11y.evaluate(()=>editor.open),false);
   assert.equal(await a11y.evaluate(()=>document.activeElement.id),width<800?'menu':'newBtn');
   const card=a11y.locator('article').nth(1);
   const cardId=await card.getAttribute('data-id');
   await card.focus();
   const scrollBefore=await a11y.evaluate(()=>scrollY);
   await a11y.keyboard.press('Space');
   assert.equal(await a11y.evaluate(()=>editor.open),true,'Space opens the focused card');
   assert.equal(await a11y.evaluate(()=>scrollY),scrollBefore,'Space does not scroll the page');
   await a11y.keyboard.press('Escape');
   assert.equal(await a11y.evaluate(()=>document.activeElement.getAttribute('data-id')),cardId,'closing editor returns focus to opening card');
   await card.focus();
   await a11y.keyboard.press('Enter');
   assert.equal(await a11y.evaluate(()=>editor.open),true,'Enter still opens the focused card');
   await a11y.keyboard.press('Escape');
   const star=card.getByRole('button',{name:'Toggle favorite'});
   await star.focus();
   const favBefore=await a11y.evaluate(id=>data.find(d=>d.id===id).f,cardId);
   await a11y.keyboard.press('Space');
   assert.equal(await a11y.evaluate(()=>editor.open),false,'Space on star does not open editor');
   assert.equal(await a11y.evaluate(id=>data.find(d=>d.id===id).f,cardId),!favBefore,'Space on star toggles favorite');
   await a11y.close();
  }

  // Imported notes keep their real date: a future timestamp is not "Just now", an older year
  // includes the year, and "This week" stops at now instead of including future timestamps.
  const dated=await b.newContext(),dp=await dated.newPage();await open(dp);
  const year=new Date().getFullYear(),future=Date.UTC(year+1,0,15,12),past=Date.UTC(year-1,5,10,12);
  const datedNotes=[{t:'Future sample',b:'A fictional note dated next year.',c:0,time:future},
   {t:'Last year sample',b:'A fictional note dated last year.',c:0,time:past},
   {t:'Today sample',b:'A fictional note dated now.',c:0,time:Date.now()}];
  const datedMessage=dp.waitForEvent('dialog').then(async dialog=>{const message=dialog.message();await dialog.accept();return message});
  await dp.setInputFiles('#upload',{name:'fictional-dates.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(datedNotes))});
  assert.equal(await datedMessage,'3 memories imported · 0 duplicates skipped');
  await dp.fill('#q','This week');await dp.press('#q','Enter');
  const weekGrid=await dp.innerText('#grid');
  assert(weekGrid.includes('Today sample'),'a note dated now belongs to This week');
  assert(!weekGrid.includes('Future sample'),'a future-dated note is outside This week');
  assert(!weekGrid.includes('Last year sample'),'a note from last year is outside This week');
  await dp.fill('#q','');await dp.click('#view');
  const card=title=>dp.locator('article',{hasText:title});
  const futureLabel=new Date(future).toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'});
  const pastLabel=new Date(past).toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'});
  assert(!(await card('Future sample').innerText()).includes('Just now'),'a future date is not Just now');
  assert((await card('Future sample').innerText()).includes(futureLabel),'a future date shows its real date');
  assert((await card('Last year sample').innerText()).includes(pastLabel),'a date from last year includes the year');
  assert((await card('Today sample').innerText()).includes('Just now'),'a note dated now still reads Just now');
  await dated.close();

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

  // Legacy notes without an id that share text and time stay separate notes, also when two tabs save.
  const twins=await b.newContext(),t1=await twins.newPage(),t2=await twins.newPage();
  const stored=()=>t1.evaluate(()=>JSON.parse(localStorage.recallOS)),time=1700000000000;
  await open(t1);
  await t1.evaluate(notes=>localStorage.recallOS=JSON.stringify(notes),[
   {t:'Fictional twin',b:'Same text',c:0,time},{t:'Fictional twin',b:'Same text',c:1,time},
   {t:'ab',b:'c',c:0,time},{t:'a',b:'bc',c:0,time},{t:'Has an id',b:'',c:0,time,id:'kept'}
  ]);
  await t1.reload();await open(t2);
  await t1.click('#nav button:nth-child(2)');await t2.click('#nav button:nth-child(2)');
  const ids=p=>p.locator('#grid article').evaluateAll(cards=>cards.map(card=>card.dataset.id));
  assert.equal(new Set(await ids(t1)).size,5,'every note has its own id');
  assert.deepEqual(await ids(t2),await ids(t1),'both tabs derive the same ids');
  // The first note keeps the id that earlier versions derived.
  assert((await ids(t1)).includes('mloyw3v28-17tgusb'));
  // Tab 2 opens a new note before tab 1 deletes one twin, then saves from its stale list.
  await t2.click('aside .primary');await t2.fill('#nameBox','Fictional extra');
  await t1.locator('article',{hasText:'Fictional twin'}).nth(1).click();
  t1.once('dialog',d=>d.accept());await t1.click('#removeBtn');
  await t2.click('#editor .primary');
  const saved=await stored();
  assert.equal(saved.length,5);
  assert(saved.some(d=>d.t==='Fictional extra'));
  assert.equal(saved.filter(d=>d.t==='Fictional twin').length,1,'only one twin was deleted');
  assert.equal(saved.find(d=>d.t==='Has an id').id,'kept');
  await twins.close();
 }finally{await b.close()}
})()
