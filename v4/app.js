(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeURL = value => { try { const u=new URL(value,location.href); return ["https:","http:"].includes(u.protocol)?u.href:null; } catch { return null; } };
  const typeMeta = {
    exercise:["Exercise","clipboard-check"], game:["Game","puzzle"], video:["Video","play-circle"],
    summary:["Guide","file-text"], link:["Resource","external-link"], reference:["Reference","book-open"],
    pdf:["PDF","file-down"], image:["Visual","image"]
  };
  const filters = ["all","exercise","game","video","summary","reference","pdf","link","image"];
  const state = { menu:null, courses:{}, active:"home", unit:"", filter:"all", savedOnly:false, query:"", saved:readSet("cse-v3-saved"), completed:readSet("cse-v3-completed"), allItems:[] };
  function readSet(key){try{return new Set(JSON.parse(localStorage.getItem(key)||"[]"))}catch{return new Set()}}
  function persist(key,set){try{localStorage.setItem(key,JSON.stringify([...set]))}catch{}}
  function icon(name){return `<i data-lucide="${name}"></i>`}
  function drawIcons(){if(window.lucide)window.lucide.createIcons({attrs:{"stroke-width":1.8}})}
  function itemKey(item){return `${item.courseSlug}|${item.topic}|${item.title}|${item.url||""}`}
  function getSections(course, unitSlug){if(course.units?.length)return course.units.find(u=>u.slug===unitSlug)?.sections||[];return course.sections||[]}
  function flatten(course){const sections=course.units?.length?course.units.flatMap(u=>u.sections||[]):(course.sections||[]);return sections.flatMap(section=>(section.items||[]).filter(i=>i.type!=="note").map(i=>({...i,topic:section.heading||"General",courseSlug:course.slug,courseTitle:course.title})))}
  function courseStats(course){const items=flatten(course);return {total:items.length,units:course.units?.length||0}}
  function courseIcon(slug){return slug==="listening-practice"?"headphones":slug==="tenses"?"book-open":"graduation-cap"}
  function courseDescription(course){return course.description||`${course.levelGroup||"English learning"} · ${course.cefr||"Practice and review"}`}
  function currentCourse(){return state.courses[state.active]}
  function updateHash(slug,unit=""){const hash=slug==="home"?"#home":`#${slug}${unit?"/"+unit:""}`;if(location.hash!==hash)location.hash=hash}
  function navigate(slug="home",unit=""){state.active=slug;state.unit=unit;state.filter="all";state.savedOnly=false;state.query="";updateHash(slug,unit);closeNav();render()}
  function syncHash(){const bits=location.hash.slice(1).split("/");state.active=bits[0]||"home";state.unit=bits[1]||"";state.filter="all";render()}
  function renderNav(){
    $("#courseCount").textContent=state.menu.menu.length;
    $("#courseNav").innerHTML=state.menu.menu.map(entry=>`<a class="side-link ${state.active===entry.slug?"active":""}" href="#${entry.slug}" data-nav="${entry.slug}">${icon(courseIcon(entry.slug))}<span>${escapeHTML(entry.label)}</span>${entry.highlighted?'<i class="nav-dot"></i>':""}</a>`).join("");
    $("#breadcrumbCurrent").textContent=currentCourse()?.label||"Overview";
  }
  function renderHome(){
    const courses=state.menu.menu.map(entry=>({...entry,data:state.courses[entry.slug]})).filter(e=>e.data);
    const total=courses.reduce((n,e)=>n+courseStats(e.data).total,0);
    $("#main").innerHTML=`
      <section class="welcome-banner"><div class="welcome-copy"><div class="eyebrow"><span class="eyebrow-line"></span>${escapeHTML(state.menu.home?.tag||"ENGLISH DEPARTMENT")}</div><h1>Make English<br><em>your advantage.</em></h1><p>Explore practice activities, learning resources and grammar references curated for your English classes.</p><button class="primary-button" id="exploreLibrary">Explore library ${icon("arrow-up-right")}</button></div><div class="welcome-art"><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="art-center"><img src="./logo.png" alt=""></div><div class="float-card float-card-top">${icon("headphones")}<span>Listening</span></div><div class="float-card float-card-bottom">${icon("book-open")}<span>Grammar</span></div><div class="art-star star-one">✳</div><div class="art-star star-two">✳</div></div><div class="banner-index">01 <span>/</span> 03</div></section>
      <section class="welcome-message"><div><span class="section-kicker">WELCOME TO YOUR LEARNING SPACE</span><h2>Learn. Practise. Progress.</h2></div><p>${escapeHTML((state.menu.home?.welcomeParagraphs||[]).filter(p=>p!=="Dear Students,"&&!p.startsWith("Best regards"))[0]||"A collection of resources to support your English learning journey.")}</p></section>
      <div class="section-heading"><div><span class="section-kicker">YOUR CLASSROOM, ONLINE</span><h2>Explore learning spaces</h2></div><span class="subtle-count">${courses.length} collections</span></div>
      <div class="course-grid">${courses.map((entry,i)=>{const stats=courseStats(entry.data);return `<article class="course-card" tabindex="0" role="link" data-course="${entry.slug}"><div class="card-top"><span class="course-icon">${icon(courseIcon(entry.slug))}</span><span class="course-label">${escapeHTML(entry.levelGroup||"Learning")}</span></div><div class="card-copy"><h3>${escapeHTML(entry.label)}</h3><p>${escapeHTML(entry.cefr||"English practice")}</p></div><div class="card-bottom"><strong>${stats.total} resources</strong><span>${stats.units?stats.units+" units":"Open collection"}</span><span class="card-arrow">${icon("arrow-up-right")}</span></div></article>`}).join("")}</div>
      <section class="bottom-strip"><div class="strip-icon">${icon("graduation-cap")}</div><div><strong>Learning is a journey.</strong><span>Use the resources at your own pace and revisit topics whenever you need.</span></div><div class="strip-mark">CSE</div></section>`;
    $("#exploreLibrary").onclick=()=>navigate(courses[0]?.slug||"home");
    $$("[data-course]").forEach(card=>{const go=()=>navigate(card.dataset.course);card.onclick=go;card.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go()}}});
  }
  function renderCourse(){
    const course=currentCourse();if(!course){renderHome();return}
    const units=course.units||[];if(units.length&&!units.some(u=>u.slug===state.unit))state.unit=units[0].slug;
    const activeUnit=units.find(u=>u.slug===state.unit);
    const sections=getSections(course,state.unit);
    const allItems=flatten(course);
    const stats=courseStats(course);
    const filtered=sections.map(section=>({...section,items:(section.items||[]).filter(item=>item.type!=="note"&&(state.filter==="all"||item.type===state.filter)&&(!state.savedOnly||state.saved.has(itemKey({...item,courseSlug:course.slug,topic:section.heading||"General"}))))})).filter(s=>s.items.length||(s.items||[]).some(i=>i.type==="note")&&state.filter==="all"&&!state.savedOnly);
    const unitLabel=activeUnit?.shortTitle||"All resources";
    $("#main").innerHTML=`
      <section class="course-hero"><div class="course-hero-copy"><div class="eyebrow"><span class="eyebrow-line"></span>${escapeHTML(course.levelGroup||"LEARNING COLLECTION")}</div><h1>${escapeHTML(course.label||course.title)}</h1><p>${escapeHTML(course.description||"Explore activities, practice materials and learning resources for this course.")}</p><div class="course-meta"><span>${icon("layers")} ${stats.units?stats.units+" learning units":"Resource collection"}</span><span>${icon("files")} ${stats.total} resources</span><span>${icon("signal")} ${escapeHTML(course.cefr||"English")}</span></div></div><div class="course-hero-mark">${icon(courseIcon(course.slug))}</div></section>
      <div class="workspace-layout">
        <aside class="unit-panel"><div class="unit-panel-title"><strong>COURSE CONTENT</strong><span>${units.length||sections.length} ${units.length?"units":"topics"}</span></div>
          <div class="unit-list">${units.length?units.map((u,i)=>`<button class="unit-link ${u.slug===state.unit?"active":""}" data-unit="${escapeHTML(u.slug)}"><span class="unit-number">${String(i+1).padStart(2,"0")}</span>${escapeHTML(u.shortTitle)}</button>`).join(""):sections.map((s,i)=>`<button class="unit-link ${state.unit===String(i)?"active":""}" data-section="${i}"><span class="unit-number">${String(i+1).padStart(2,"0")}</span>${escapeHTML(s.heading||"Topic "+(i+1))}</button>`).join("")}</div>
          <div class="unit-panel-foot">Choose a unit to explore its activities and supporting materials.</div>
        </aside>
        <section class="content-panel"><div class="resource-toolbar"><div><h2>${escapeHTML(activeUnit?.title||course.title||course.label)}</h2><p>${state.savedOnly?"Your saved resources": "Browse activities and materials for "+escapeHTML(unitLabel)}</p></div><div class="toolbar-actions"><button class="filter-toggle" id="savedInCourse">${icon("bookmark")} ${state.savedOnly?"All resources":"Saved"}</button></div></div>
          <div class="filter-row">${filters.map(f=>`<button class="filter-chip ${state.filter===f?"active":""}" data-filter="${f}">${f==="all"?"All":typeMeta[f]?.[0]+"s"||f}</button>`).join("")}<span class="results-count">${filtered.reduce((n,s)=>n+s.items.length,0)} results</span></div>
          <div id="resourceSections">${filtered.length?filtered.map(section=>renderSection(section,course.slug)).join(""):`<div class="empty-state">${icon("search")}<h3>No resources found</h3><p>Try another filter or browse all activities.</p><button class="text-button" id="clearFilters">Clear filters</button></div>`}</div>
        </section>
      </div>`;
    $$("[data-unit]").forEach(b=>b.onclick=()=>{state.unit=b.dataset.unit;state.filter="all";updateHash(course.slug,state.unit);render()});
    $$("[data-section]").forEach(b=>b.onclick=()=>{$(`[data-topic-index="${b.dataset.section}"]`)?.scrollIntoView({behavior:"smooth",block:"start"})});
    $$("[data-filter]").forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;render()});
    $("#savedInCourse").onclick=()=>{state.savedOnly=!state.savedOnly;render()};
    $("#clearFilters")?.addEventListener("click",()=>{state.filter="all";state.savedOnly=false;render()});
    bindResourceActions();
  }
  function renderSection(section,slug){
    const notes=(section.items||[]).filter(i=>i.type==="note");
    return `<section class="topic-block"><div class="topic-title"><h3>${escapeHTML(section.heading||"Learning resources")}</h3><span>${section.items.filter(i=>i.type!=="note").length} resources</span></div>${notes.length&&state.filter==="all"&&!state.savedOnly?notes.map(note=>`<details class="resource-details"><summary>${escapeHTML(note.title||"Study notes")}</summary>${(note.lines||[]).map(line=>`<p>${escapeHTML(line)}</p>`).join("")}</details>`).join(""):""}<div class="resource-grid">${section.items.filter(item=>item.type!=="note"&&(state.filter==="all"||item.type===state.filter)&&(!state.savedOnly||state.saved.has(itemKey({...item,courseSlug:slug,topic:section.heading||"General"})))).map(item=>renderResource(item,slug,section.heading||"General")).join("")}</div></section>`;
  }
  function renderResource(item,slug,topic){
    const meta=typeMeta[item.type]||["Resource","file"];
    const url=safeURL(item.url);const key=itemKey({...item,courseSlug:slug,topic});
    const isSaved=state.saved.has(key),isDone=state.completed.has(key);
    return `<article class="resource-card"><div class="resource-card-top"><span class="resource-type"><span class="type-icon">${icon(meta[1])}</span>${meta[0]}</span><div class="resource-actions"><button class="tiny-action ${isDone?"is-on":""}" data-complete="${escapeHTML(key)}" title="${isDone?"Mark as not completed":"Mark as completed"}" aria-label="${isDone?"Mark as not completed":"Mark as completed"}">${icon("check-circle")}</button><button class="tiny-action ${isSaved?"is-on":""}" data-save="${escapeHTML(key)}" title="${isSaved?"Remove from saved":"Save resource"}" aria-label="${isSaved?"Remove from saved":"Save resource"}">${icon("bookmark")}</button></div></div><h4>${escapeHTML(item.title||"Untitled resource")}</h4><div class="resource-card-bottom"><span class="resource-topic">${escapeHTML(topic)}</span>${url?`<a class="resource-open" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">Open resource ${icon("arrow-up-right")}</a>`:'<span class="resource-topic">No link available</span>'}</div></article>`;
  }
  function bindResourceActions(){
    $$("[data-save]").forEach(b=>b.onclick=()=>{const k=b.dataset.save;state.saved.has(k)?state.saved.delete(k):state.saved.add(k);persist("cse-v3-saved",state.saved);updateCounters();render()});
    $$("[data-complete]").forEach(b=>b.onclick=()=>{const k=b.dataset.complete;state.completed.has(k)?state.completed.delete(k):state.completed.add(k);persist("cse-v3-completed",state.completed);render()});
  }
  function render(){renderNav();if(state.active==="home"||!currentCourse())renderHome();else renderCourse();updateCounters();drawIcons()}
  function updateCounters(){$("#savedCount").textContent=state.saved.size;$("#savedCount").hidden=!state.saved.size;$("#savedToggle").classList.toggle("is-on",state.savedOnly)}
  function openNav(){$("#sidebar").classList.add("sidebar-open");$("#scrim").classList.add("show")}
  function closeNav(){$("#sidebar").classList.remove("sidebar-open");$("#scrim").classList.remove("show")}
  function openSearch(){$("#searchOverlay").hidden=false;$("#searchOverlay").setAttribute("aria-hidden","false");$("#searchDialog").hidden=false;$("#searchInput").value="";$("#searchResults").innerHTML='<div class="search-hint">'+icon("sparkles")+' Search across courses, topics and activities.</div>';drawIcons();setTimeout(()=>$("#searchInput").focus(),20)}
  function closeSearch(){$("#searchOverlay").hidden=true;$("#searchOverlay").setAttribute("aria-hidden","true");$("#searchDialog").hidden=true}
  function search(q){
    const term=q.trim().toLowerCase();if(term.length<2){$("#searchResults").innerHTML='<div class="search-hint">'+icon("sparkles")+' Type at least two characters to search.</div>';drawIcons();return}
    const results=state.allItems.map(item=>({item,score:[item.title,item.topic,item.courseTitle,item.type].join(" ").toLowerCase().split(term).length>1?0:similarity(term,[item.title,item.topic,item.courseTitle,item.type].join(" ").toLowerCase())})).filter(x=>x.score<0.88).sort((a,b)=>a.score-b.score).slice(0,35);
    $("#searchResults").innerHTML=results.length?results.map(({item})=>`<button class="search-result" data-result-course="${escapeHTML(item.courseSlug)}" data-result-unit="${escapeHTML(item.unitSlug||"")}"><span class="result-type">${icon((typeMeta[item.type]||["","file"])[1])}</span><span><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.courseTitle)} <i>·</i> ${escapeHTML(item.topic)}</small></span>${icon("arrow-up-right")}</button>`).join(""):'<div class="search-hint">No matching resources. Try a broader search.</div>';
    $$("[data-result-course]").forEach(b=>b.onclick=()=>{closeSearch();navigate(b.dataset.resultCourse,b.dataset.resultUnit)});
    drawIcons();
  }
  function similarity(a,b){if(b.includes(a))return 0;let best=1;for(let i=0;i<=b.length-a.length;i++){let d=0;for(let j=0;j<a.length;j++)if(a[j]!==b[i+j])d++;best=Math.min(best,d/Math.max(a.length,1))}return best}
  async function init(){
    // Enforce the closed initial state; the finder opens only from its button or shortcut.
    closeSearch();
    $("#year").textContent=new Date().getFullYear();
    try{
      const menuResponse=await fetch("./data/menu.json");if(!menuResponse.ok)throw Error("Could not load menu.json");state.menu=await menuResponse.json();
      const entries=await Promise.all(state.menu.menu.map(async entry=>{const r=await fetch("./"+entry.file);if(!r.ok)throw Error("Could not load "+entry.file);return [entry.slug,await r.json()]}));
      state.courses=Object.fromEntries(entries);
      state.allItems=Object.values(state.courses).flatMap(course=>flatten(course).map(item=>({...item,unitSlug:findUnitSlug(state.courses[item.courseSlug],item)})));
      const bits=location.hash.slice(1).split("/");state.active=bits[0]||"home";state.unit=bits[1]||"";
      render();
      $("#courseNav").addEventListener("click",e=>{const a=e.target.closest("[data-nav]");if(a){e.preventDefault();navigate(a.dataset.nav)}});
    }catch(err){$("#main").innerHTML=`<div class="empty-state"><h3>Unable to load the learning library</h3><p>${escapeHTML(err.message)}. Check that the data folder is uploaded alongside index.html.</p></div>`}
    $("#openNav").onclick=openNav;$("#closeNav").onclick=closeNav;$("#scrim").onclick=closeNav;
    $("#openSearch").onclick=openSearch;$("#closeSearch").onclick=closeSearch;$("#searchOverlay").onclick=closeSearch;
    $("#searchInput").addEventListener("input",e=>search(e.target.value));
    $("#savedToggle").onclick=()=>{if(state.active==="home"){const first=state.menu.menu[0];if(first)navigate(first.slug);state.savedOnly=true;render()}else{state.savedOnly=!state.savedOnly;render()}};
    window.addEventListener("hashchange",syncHash);
    window.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openSearch()}if(e.key==="Escape"){closeSearch();closeNav()}});
    drawIcons();
  }
  function findUnitSlug(course,item){for(const u of course.units||[]){for(const s of u.sections||[]){if(s.heading==item.topic)return u.slug}}return ""}
  init();
})();