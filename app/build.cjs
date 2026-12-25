// Builds both versions from one page: index.html (PC, live AI through server.cjs) and phone.html (no AI, sends nothing).
// `node build.cjs --check` only says whether they are up to date.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const at = name => path.join(__dirname,name), text = name => fs.readFileSync(at(name),'utf8').replace(/\r\n/g,'\n')
const {cards,until} = require('./cards-data.cjs')('./claim/')
const all = require('./claim/labels.json'), own = require('./words.json'), liveOwn = require('./live-words.json'), timing = require('./timing.json'), friendly = require('./friendly.json'), boondWords = require('./assistant/words.json'), {notes,readOn} = require('./assistant/notes.json')
const LANGS = ['en','hi'], each = make => Object.fromEntries(LANGS.map(l => [l,make(l)]))
const keys = (o,skip) => Object.keys(o).filter(k => k !== skip).sort()
assert.deepEqual(keys(own.hi,'reasons'),keys(own.en),'Both languages need the same lines')
for (const part of [w => w,w => w.over,w => w.q]) assert.deepEqual(keys(part(liveOwn.hi)),keys(part(liveOwn.en)),'Both languages need the same live lines')
const shape = o => o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k,shape(o[k])])) : ''
assert.deepEqual(shape(timing.words.hi),shape(timing.words.en),'Both languages need the same time lines')
assert.deepEqual(shape(boondWords.hi),shape(boondWords.en),'Both languages need the same lines for Boond')
assert.deepEqual(shape(friendly.hi),shape(friendly.en),'Both languages need the same friendly lines')
assert.deepEqual(Object.keys(friendly.lead).sort(),[...cards,...notes].map(x => x.id).sort(),'Every card and note needs one opening line')
for (const [id,l] of Object.entries(friendly.lead)) assert.ok(l.en && l.hi,id+' needs both languages')
for (const n of notes) for (const [k,v] of Object.entries(n.types || {})) assert.ok(v.en && v.hi && v.source.quote && /^https:\/\/(?:public\.iadvl\.org|www\.aad\.org)\//.test(v.source.url) && boondWords.en.type.names[k],n.id+' '+k+' needs both languages and a trusted source')
for (const n of notes) assert.ok(n.en && n.hi && n.about && n.source.quote && /^https:\/\/(?:www\.who\.int|public\.iadvl\.org|www\.icmr\.gov\.in|www\.aad\.org|www\.nhs\.uk)\//.test(n.source.url),n.id+' needs both languages and a trusted source')
for (const [name,g] of Object.entries(timing.goals)) {
  assert.ok(g.source || name === 'none',name+' needs a source')
  assert.ok(timing.words.en.after[g.checkIn],name+' needs a name for its check-in time')
}
const words = each(l => {
  const {limit,source,asOf,noDate,scope,draft,nocard,eye,eyeSource,find} = all[l].live
  const {verdict,...kind} = friendly[l].words
  return {...own[l],time:{...timing.words[l],...friendly[l].time},verdict:{...all[l].verdict,...verdict},limit,source,asOf,noDate,scope,draft,nocard,eye,eyeSource,...kind,
    find:{...find,note:find.note.replace('This demo','This page').replace('यह डेमो','यह पेज')}}
})
// The claim checker's own wording, plus the lines that only this page needs.
const live = each(l => ({...all[l].live,unknown:all[l].reasons.unknown+' '+all[l].handoff,...liveOwn[l],unclear:all[l].live.unclear,unclearReason:liveOwn[l].unclear,read:liveOwn[l].read}))
for (const l of LANGS) live[l].readMore = all[l].live.read
const strip = code => code.replace(/^import .*$/mg,'').replace(/^export \{.*$/mg,'').replace(/^export /mg,'')
// Idea 1's longer medicine list, with Indian brand names, is added to the follow-up's own short one.
let rules = strip(text('follow/decide.mjs'))
for (const arg of ['plain(step.name)','words']) {
  assert.ok(rules.includes(`MEDICINE.test(${arg})`),'The medicine check in decide.mjs has changed')
  rules = rules.replace(`MEDICINE.test(${arg})`,`(MEDICINE.test(${arg}) || looksMedicinal(${arg}))`)
}
const medicines = 'const looksMedicinal = (() => {\n'+strip(text('follow/medicines.mjs'))+'\nreturn looksMedicinal\n})()'
// The follow-up's replies in this page's own voice. Its emergency reply and its messages for a pharmacist stay as they are.
assert.ok(!friendly.en.follow.urgent,'The emergency reply is not reworded')
rules += `\nfor (const [l,lines] of Object.entries(${JSON.stringify(each(l => friendly[l].follow))})) for (const [k,[title,now]] of Object.entries(lines)) (TEXT[l][k] || STOP[l][k]).splice(0,2,title,now)\n`
// Both parts must stop on the same emergency words.
const list = code => {const s = code.indexOf('const {urgentPatterns'); return code.slice(s,code.indexOf('const productInEye')).trim()}
assert.equal(list(text('claim/urgent.js')),list(text('follow/urgent.mjs')),'The two emergency word lists differ')
// Claims where a person might really go on to buy an everyday product. '' means they say which kind.
const buy = {C8:'',C10:'',C11:'',C26:'moisturizer',C36:'moisturizer'}
for (const id of ['W1','C2','C3','C4','C5','C6','C7','C23','C24','C34','C37']) buy[id] = 'sunscreen'
// What people tap first: claims (C, W) and questions that Boond answers from its facts (N).
const topics = {
  pimples:['C33','C35','C21','C14','C22','C13','C47','C36','N9','N10'],
  spots:['C17','C24','C9','C19','C48','N4'],
  dry:['C26','C36','N20','N11'],
  hair:['C16','C38','C39','C40','N13','N12','N19','N14','N15','N21'],
  dandruff:['C15','C42','N18','N16','N17'],
  sun:['C6','C7','C4','W1','C2','C37','C3','C5','C23','C25','C34','C24','N22','N3','N1','N2'],
  itch:['C18','C20','C30','C32','C29','C27','C45','C28','C31','N5','N6','N7'],
  home:['C41','C12','C17','C33','C43','C44','C46'],
  labels:['C8','C10','C11','C9','N8']
}
assert.deepEqual([...new Set(Object.values(topics).flat())].sort(),[...cards,...notes].map(x => x.id).sort(),'Every claim and fact needs a topic')
assert.deepEqual(Object.keys(friendly.ask).sort(),notes.map(n => n.id).sort(),'Every fact needs its question')
for (const l of LANGS) for (const part of ['topics','topicSay']) assert.deepEqual(keys(own[l][part]),keys(topics),'Every topic needs its words')
// What must be seen without a tap, because leaving it out could hurt someone.
const show = {C41:['answer','limit']}
for (const id of ['C18','C19','C29','C31','C32','C39','C43','C44','C47','C48']) show[id] = ['limit']
// Boond's live AI: 'pc' uses the server on this computer, a web address uses cloud/worker.mjs, '' has none.
function boondFor(l, ask) {
  const {live,cloud,...rest} = boondWords[l], emergency = all[l].live.emergency
  return !ask ? rest : {...rest,live:{...live,emergency,...(ask === '/api/ask' ? {} : {privacy:cloud.privacy,helpPrivacy:cloud.helpPrivacy})}}
}
function page(isLive, ask = isLive ? '/api/ask' : '') {
  const w = isLive ? each(l => ({...words[l],...liveOwn[l].q,...liveOwn[l].over})) : ask ? each(l => ({...words[l],...boondWords[l].cloud.over})) : words
  const data = JSON.stringify({cards,lead:friendly.lead,until,time:{goals:timing.goals,used:timing.used,allowed:timing.allowed,defaults:timing.defaults},words:w,topics,show,ask:friendly.ask,buy,boond:{words:each(l => boondFor(l,ask)),notes,readOn,...(ask ? {ask} : {})},...(isLive ? {live} : {})}).replace(/</g,'\\u003c')
  const code = [text('claim/urgent.js'),text('search.js'),text('assistant/find.js'),medicines,rules,text('shelf.js'),'const DATA = '+data].join('\n')
  return text('page.html').replace('/*BUNDLE*/',() => code).replace('/*BOOND*/\n',() => text('assistant/assistant.js')).replace('/*LIVE*/\n',() => (isLive ? text('live.js') : '')+(ask ? text('assistant/live.js') : ''))
}
const phone = page(false).replace('<!--HEAD-->\n','')
// The public website: the phone page, asking search engines not to list it. Its icons and manifest are in website/.
// There is no offline copy on purpose: a corrected answer must reach everyone the next time they open it.
const asWebsite = html => html.replace('<!--HEAD-->',() => '<meta name="robots" content="noindex,nofollow">\n<meta name="referrer" content="no-referrer">\n<meta name="theme-color" content="#1b6aa0">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" type="image/png" href="icon-192.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="apple-mobile-web-app-title" content="Check-in">')
// cloud/address.json holds the address of the small server. While it is empty, the website has no AI and sends nothing.
const {ask} = require('./cloud/address.json')
assert.ok(ask === '' || /^https:\/\/[\w.-]+\.workers\.dev\/$/.test(ask),'cloud/address.json needs an https workers.dev address, or nothing')
const website = asWebsite(page(false,ask)), preview = asWebsite(page(false,'http://127.0.0.1:8791/'))
assert.ok(website.includes('content="noindex,nofollow"') && !website.includes('<!--HEAD-->'),'The website copy needs its own head lines')
const files = {'index.html':page(true),'phone.html':phone,'website/index.html':website,'cloud/preview.html':preview,
  'assistant/cards.json':JSON.stringify({until,cards:cards.map(c => ({id:c.id,claim:c.claim.en}))})+'\n'}
for (const name of ['phone.html',...(ask ? [] : ['website/index.html'])]) assert.ok(!/gsk_|groq|fetch\(|XMLHttpRequest/i.test(files[name]),'No key or outside call may be in '+name)
for (const name of ['website/index.html','cloud/preview.html']) assert.ok((files[name].match(/fetch\(/g) || []).length <= 1,name+' may only call the small server')
for (const [name,html] of Object.entries(files)) assert.ok(!/gsk_/.test(html),'No key may be in '+name)
for (const [name,html] of Object.entries(files)) {
  if (!process.argv.includes('--check')) {fs.mkdirSync(path.dirname(at(name)),{recursive:true}); fs.writeFileSync(at(name),html)}
  else assert.equal(text(name),html,name+' is out of date. Run: node build.cjs')
}
console.log('OK',Object.entries(files).map(([n,h]) => n+' '+h.length).join(', '))
