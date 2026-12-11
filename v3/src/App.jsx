import React, { useEffect, useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import * as Tooltip from '@radix-ui/react-tooltip'
import Fuse from 'fuse.js'
import { AnimatePresence, motion } from 'framer-motion'
import { Activity, ArrowLeft, ArrowUpRight, BookOpen, Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, ExternalLink, FileImage, FileText, Filter, GraduationCap, Headphones, Home, LayoutGrid, ListFilter, Menu, PlayCircle, Search, SlidersHorizontal, Sparkles, Star, X } from 'lucide-react'
import { courses, getAllItems, getCourseStats, getSections, menuCourses, siteConfig } from './data.js'

const typeMeta = {
  exercise: { label:'Exercises', icon:Activity, color:'blue' }, game:{ label:'Games', icon:Sparkles, color:'violet' },
  video:{ label:'Videos', icon:PlayCircle, color:'rose' }, summary:{ label:'Guides & summaries', icon:FileText, color:'amber' },
  link:{ label:'Resources', icon:ExternalLink, color:'slate' }, reference:{ label:'References', icon:BookOpen, color:'emerald' },
  pdf:{ label:'PDF documents', icon:FileText, color:'orange' }, image:{ label:'Visual references', icon:FileImage, color:'cyan' }
}
const filters = ['all','exercise','game','video','summary','reference','pdf','link','image']
const cx = (...classes) => classes.filter(Boolean).join(' ')
const safeUrl = value => { try { const u = new URL(value, window.location.href); return ['http:','https:'].includes(u.protocol) ? u.href : null } catch { return null } }

function usePersistentSet(key) {
  const [set, setSet] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')) } catch { return new Set() } })
  const toggle = value => setSet(old => { const next = new Set(old); next.has(value) ? next.delete(value) : next.add(value); localStorage.setItem(key, JSON.stringify([...next])); return next })
  return [set, toggle]
}

function App() {
  const [activeSlug, setActiveSlug] = useState(() => location.hash.slice(1).split('/')[0] || 'home')
  const [activeUnit, setActiveUnit] = useState(() => location.hash.slice(1).split('/')[1] || '')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [saved, toggleSaved] = usePersistentSet('cse-saved-resources')
  const [completed, toggleCompleted] = usePersistentSet('cse-completed-resources')
  const [savedOnly, setSavedOnly] = useState(false)
  const [showAllCourses, setShowAllCourses] = useState(false)

  const course = courses[activeSlug]
  const units = course?.units || []
  const currentUnit = units.find(u => u.slug === activeUnit) || units[0]
  const sections = getSections(course, currentUnit?.slug)
  const allItems = useMemo(() => menuCourses.flatMap(c => getAllItems(c.data)), [])
  const fuse = useMemo(() => new Fuse(allItems, { keys:['title','topic','courseTitle','type'], threshold:0.34, includeScore:true }), [allItems])
  const searchResults = query.trim().length > 1 ? fuse.search(query.trim()).slice(0,40).map(r => r.item) : []

  const navigate = (slug='home', unit='') => {
    const hash = slug === 'home' ? '#home' : `#${slug}${unit ? `/${unit}` : ''}`
    if (location.hash !== hash) location.hash = hash
    setActiveSlug(slug); setActiveUnit(unit); setFilter('all'); setQuery(''); setSavedOnly(false); setMobileNav(false)
  }
  useEffect(() => {
    const sync = () => { const [slug='home', unit=''] = location.hash.slice(1).split('/'); setActiveSlug(slug); setActiveUnit(unit); setFilter('all') }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    const handler = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true) } if (e.key === 'Escape') { setSearchOpen(false); setMobileNav(false) } }
    window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler)
  }, [])
  useEffect(() => { if (course && units.length && !units.some(u => u.slug === activeUnit)) setActiveUnit(units[0].slug) }, [activeSlug])

  const stats = course ? getCourseStats(course) : null
  const filteredSections = sections.map(section => ({ ...section, notes: filter === 'all' && !savedOnly ? (section.items || []).filter(item => item.type === 'note') : [], items:(section.items || []).filter(item => item.type !== 'note' && (filter === 'all' || item.type === filter) && (!savedOnly || saved.has(`${course.slug}:${item.title}`))) })).filter(section => section.items.length || section.notes.length)
  const visibleCourses = showAllCourses ? menuCourses : menuCourses.filter(c => c.data)

  return <Tooltip.Provider delayDuration={350}>
    <div className="app-shell">
      <aside className={cx('sidebar', mobileNav && 'sidebar-open')}>
        <div className="brand-lockup" onClick={() => navigate('home')} role="button" tabIndex="0" onKeyDown={e => e.key==='Enter' && navigate('home')}>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Colegio Sebastián Elcano" />
          <div><strong>English<span>Hub</span></strong><small>COLEGIO SEBASTIÁN ELCANO</small></div>
          <button className="icon-button mobile-close" onClick={e => {e.stopPropagation();setMobileNav(false)}} aria-label="Close menu"><X size={18}/></button>
        </div>
        <div className="sidebar-scroll">
          <div className="nav-caption">WORKSPACE</div>
          <button className={cx('side-link',activeSlug==='home'&&'active')} onClick={() => navigate('home')}><Home size={17}/> Overview</button>
          <div className="nav-caption nav-caption-spaced">LEARNING LIBRARY <span>{menuCourses.length}</span></div>
          <div className="side-course-list">
            {menuCourses.map(entry => { const Icon = entry.slug==='listening-practice'?Headphones:entry.slug==='tenses'?BookOpen:GraduationCap; return <button key={entry.slug} className={cx('side-link',activeSlug===entry.slug&&'active')} onClick={() => navigate(entry.slug)}><Icon size={17}/><span>{entry.label}</span>{entry.highlighted&&<i className="nav-dot"/>}</button> })}
          </div>
          <div className="sidebar-note"><div className="note-icon"><Sparkles size={16}/></div><strong>Keep learning</strong><p>Small steps every day make a big difference.</p></div>
        </div>
        <div className="sidebar-bottom"><div className="avatar">ED</div><div><strong>English Department</strong><small>San Bernardo · Chile</small></div><span className="status-dot"/></div>
      </aside>
      {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation"/>}

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20}/></button><div className="breadcrumbs"><span>English Hub</span><ChevronRight size={14}/><strong>{course?.label || 'Overview'}</strong></div></div>
          <div className="topbar-actions"><button className="search-trigger" onClick={() => setSearchOpen(true)}><Search size={16}/><span>Search resources...</span><kbd>⌘ K</kbd></button><button className={cx('icon-button','saved-trigger',savedOnly&&'is-on')} onClick={() => {if(!course){navigate(menuCourses[0]?.slug);setSavedOnly(true)}else setSavedOnly(v=>!v)}} aria-label="Toggle saved resources"><Bookmark size={18}/>{saved.size>0&&<i>{saved.size}</i>}</button></div>
        </header>

        <main className="page-content">
          <AnimatePresence mode="wait">
            {activeSlug==='home' || !course ? <motion.div key="home" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}} transition={{duration:.2}}>
              <section className="welcome-banner"><div className="welcome-copy"><div className="eyebrow"><span className="eyebrow-line"/> {siteConfig.home?.tag || 'ENGLISH DEPARTMENT'}</div><h1>Make English<br/><em>your advantage.</em></h1><p>Explore practice activities, learning resources and grammar references curated for your English classes.</p><button className="primary-button" onClick={() => navigate(menuCourses[0]?.slug)}><span>Explore library</span><ArrowUpRight size={17}/></button></div><div className="welcome-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-center"><img src={`${import.meta.env.BASE_URL}logo.png`} alt=""/></div><div className="float-card float-card-top"><Headphones size={17}/><span>Listening</span></div><div className="float-card float-card-bottom"><BookOpen size={17}/><span>Grammar</span></div><div className="art-star star-one">✳</div><div className="art-star star-two">✳</div></div><div className="banner-index">01 <span>/</span> 03</div></section>
              <section className="welcome-message"><div><span className="section-kicker">WELCOME TO YOUR LEARNING SPACE</span><h2>Learn. Practise. Progress.</h2></div><p>{(siteConfig.home?.welcomeParagraphs || []).filter(p=>p!=='Dear Students,' && !p.startsWith('Best regards')).slice(0,1).join(' ') || 'A collection of resources to support your English learning journey.'}</p></section>
              <div className="section-heading"><div><span className="section-kicker">YOUR CLASSROOM, ONLINE</span><h2>Explore learning spaces</h2></div><span className="subtle-count">{menuCourses.length} collections</span></div>
              <div className="course-grid">{visibleCourses.map((entry,i) => <CourseCard key={entry.slug} entry={entry} index={i} onClick={() => navigate(entry.slug)}/>)}</div>
              <section className="bottom-strip"><div className="strip-icon"><GraduationCap size={20}/></div><div><strong>Learning is a journey.</strong><span>Use the resources at your own pace and revisit topics whenever you need.</span></div><div className="strip-mark">CSE <span>·</span> ENGLISH</div></section>
            </motion.div> : <motion.div key={activeSlug} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}} transition={{duration:.2}}>
              <section className="course-hero"><div><div className="eyebrow"><span className="eyebrow-line"/>{course.levelGroup || 'LEARNING COLLECTION'}</div><h1>{course.title}</h1><p>{course.description || `Explore the learning materials and practice activities for ${course.label || course.title}.`}</p><div className="course-meta"><span><GraduationCap size={15}/>{course.cefr || 'English'}</span><span><BookOpen size={15}/>{stats?.units || sections.length} {stats?.units ? 'units' : 'topics'}</span><span><Activity size={15}/>{stats?.total || 0} resources</span></div></div><div className="course-hero-mark">{activeSlug==='listening-practice'?<Headphones/>:activeSlug==='tenses'?<BookOpen/>:<GraduationCap/>}<span>LEARN<br/>BY DOING</span></div></section>
              <div className="workspace-layout">
                {units.length>0 && <aside className="unit-panel"><div className="unit-panel-title"><span>CONTENTS</span><span>{units.length} units</span></div><div className="unit-list">{units.map((unit,i)=><button key={unit.slug} className={cx('unit-link',currentUnit?.slug===unit.slug&&'selected')} onClick={() => {setActiveUnit(unit.slug);location.hash=`#${activeSlug}/${unit.slug}`}}><span className="unit-number">{String(i+1).padStart(2,'0')}</span><span>{unit.shortTitle}</span>{currentUnit?.slug===unit.slug&&<ChevronRight size={15}/>}</button>)}</div><div className="unit-panel-foot"><span className="tiny-progress"><i style={{width:`${Math.min(100,Math.round(completed.size/Math.max(1,stats.total)*100))}%`}}/></span><small>{completed.size} completed</small></div></aside>}
                <section className="resource-workspace"><div className="resource-toolbar"><div><span className="section-kicker">{currentUnit?.shortTitle || 'RESOURCE LIBRARY'}</span><h2>{currentUnit?.title || course.title}</h2></div><div className="toolbar-actions"><button className={cx('filter-toggle',savedOnly&&'selected')} onClick={() => setSavedOnly(v=>!v)}><Bookmark size={15}/> Saved</button><button className="filter-toggle" onClick={() => setFilter('all')}><SlidersHorizontal size={15}/> Reset</button></div></div>
                  <div className="filter-row"><div className="filter-scroll">{filters.map(f=>{const meta=typeMeta[f];return <button key={f} className={cx('filter-chip',filter===f&&'selected')} onClick={()=>setFilter(f)}>{f==='all'?'All resources':meta?.label}</button>})}</div><span className="results-count">{filteredSections.reduce((n,s)=>n+s.items.length,0)} items</span></div>
                  <div className="resource-sections">{filteredSections.map((section,i)=><section className="topic-section" key={`${section.heading}-${i}`}><div className="topic-title"><span className="topic-marker">{String(i+1).padStart(2,'0')}</span><h3>{section.heading || 'Learning resources'}</h3><span className="topic-line"/><span className="topic-count">{section.items.length}</span></div>{section.notes.length>0&&<div className="study-notes">{section.notes.map((note,n)=><details className="study-note" key={`${note.title}-${n}`}><summary><span className="study-note-icon"><BookOpen size={15}/></span><strong>{note.title || 'Study notes'}</strong><ChevronDown size={15}/></summary><div className="study-note-body">{note.lines?.map((line,k)=><p key={k}>{line}</p>)}</div></details>)}</div>}<div className="resource-grid">{section.items.map((item,j)=><ResourceCard key={`${item.title}-${j}`} item={item} id={`${course.slug}:${item.title}`} saved={saved.has(`${course.slug}:${item.title}`)} completed={completed.has(`${course.slug}:${item.title}`)} onSave={()=>toggleSaved(`${course.slug}:${item.title}`)} onComplete={()=>toggleCompleted(`${course.slug}:${item.title}`)}/>)}</div></section>)}
                    {filteredSections.length===0&&<div className="empty-state"><Bookmark size={25}/><h3>{savedOnly?'No saved resources here':'No resources match this filter'}</h3><p>Choose another filter or explore a different unit.</p><button className="text-button" onClick={()=>{setFilter('all');setSavedOnly(false)}}>Show all resources <ArrowUpRight size={15}/></button></div>}
                  </div>
                </section>
              </div>
            </motion.div>}
          </AnimatePresence>
        </main>
        <footer className="site-footer"><span>© {new Date().getFullYear()} Colegio Sebastián Elcano</span><span>ENGLISH DEPARTMENT <i>·</i> SAN BERNARDO, CHILE</span></footer>
      </div>

      <Dialog.Root open={searchOpen} onOpenChange={setSearchOpen}><Dialog.Portal><Dialog.Overlay className="dialog-overlay"/><Dialog.Content className="search-dialog"><div className="dialog-head"><div><span className="section-kicker">RESOURCE FINDER</span><Dialog.Title>Search the library</Dialog.Title></div><Dialog.Close className="icon-button" aria-label="Close search"><X size={18}/></Dialog.Close></div><div className="dialog-search"><Search size={19}/><input autoFocus placeholder="Try ‘past simple’, ‘travel’ or ‘listening’..." value={query} onChange={e=>setQuery(e.target.value)}/><kbd>ESC</kbd></div><div className="search-results">{query.trim().length<2?<div className="search-hint"><Command size={19}/><span>Search across courses, topics and resources.</span></div>:searchResults.length?searchResults.map((item,i)=><button key={`${item.courseSlug}-${item.title}-${i}`} className="search-result" onClick={()=>{navigate(item.courseSlug);setSearchOpen(false);setQuery('')}}><span className="result-type"><TypeIcon type={item.type}/></span><span><strong>{item.title}</strong><small>{item.courseTitle} <i>·</i> {item.topic}</small></span><ArrowUpRight size={16}/></button>):<div className="search-hint">No results found. Try a different keyword.</div>}</div><div className="dialog-foot"><span>Powered by fuzzy search</span><span><kbd>CTRL</kbd> + <kbd>K</kbd> to open</span></div></Dialog.Content></Dialog.Portal></Dialog.Root>
    </div>
  </Tooltip.Provider>
}

function CourseCard({entry,index,onClick}) {
  const stats=getCourseStats(entry.data); const isListen=entry.slug==='listening-practice'; const isTenses=entry.slug==='tenses'; const Icon=isListen?Headphones:isTenses?BookOpen:GraduationCap
  return <motion.button className={cx('course-card',entry.highlighted&&'course-card-featured')} onClick={onClick} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:index*.035}} whileHover={{y:-4}}><div className="card-topline"><span className={cx('card-icon',isListen?'icon-gold':isTenses?'icon-green':'icon-cream')}><Icon size={20}/></span><span className="card-arrow"><ArrowUpRight size={17}/></span></div><div className="card-copy"><span className="card-category">{entry.levelGroup || 'LEARNING COLLECTION'}</span><h3>{entry.label}</h3><p>{entry.cefr || 'English practice'} <i>·</i> {stats.total} learning resources</p></div><div className="card-bottom"><div className="card-progress"><i style={{width:`${Math.min(100,stats.units*13)}%`}}/></div><span>{stats.units || stats.total} {stats.units?'units':'resources'}</span></div></motion.button>
}
function TypeIcon({type}) { const Icon=typeMeta[type]?.icon || CircleHelp; return <Icon size={17}/> }
function ResourceCard({item,id,saved,completed,onSave,onComplete}) {
  const meta=typeMeta[item.type] || typeMeta.link; const Icon=meta.icon; const url=safeUrl(item.url)
  return <article className={cx('resource-card',completed&&'resource-done')}><div className="resource-card-head"><span className={`resource-type-badge type-${meta.color}`}><Icon size={15}/>{meta.label}</span><div className="resource-actions"><Tooltip.Root><Tooltip.Trigger asChild><button className={cx('mini-icon',saved&&'marked')} onClick={onSave} aria-label={saved?'Remove bookmark':'Save resource'}><Bookmark size={15}/></button></Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="tooltip-content">{saved?'Remove saved item':'Save for later'}</Tooltip.Content></Tooltip.Portal></Tooltip.Root><Tooltip.Root><Tooltip.Trigger asChild><button className={cx('mini-icon',completed&&'marked-done')} onClick={onComplete} aria-label={completed?'Mark as not completed':'Mark as completed'}><Check size={15}/></button></Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="tooltip-content">{completed?'Mark as not completed':'Mark as completed'}</Tooltip.Content></Tooltip.Portal></Tooltip.Root></div></div><h4>{item.title || 'Untitled resource'}</h4>{item.structure&&<p className="resource-description">{item.structure}</p>}{item.keywords?.length>0&&<div className="keyword-row">{item.keywords.slice(0,3).map(k=><span key={k}>{k}</span>)}</div>}{item.lines?.length>0&&<details className="resource-details"><summary>View study notes <ChevronDown size={14}/></summary><ul>{item.lines.map((line,i)=><li key={i}>{line}</li>)}</ul></details>}<div className="resource-card-bottom"><span className="resource-topic">{item.topic}</span>{url?<a href={url} target="_blank" rel="noopener noreferrer" className="resource-open">Open resource <ArrowUpRight size={15}/></a>:<span className="resource-missing">No external link</span>}</div></article>
}

export default App
