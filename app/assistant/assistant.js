// Boond, the helper on every page. build.cjs puts this inside the page's own script, so it shares its functions.
// It answers from fixed help, the claim cards, the notes in notes.json and the times in timing.json. No AI here.
// The PC version adds assistant/live.js, which fills in askAI.
let askAI = null
const B = () => DATA.boond.words[lang]
const boondBox = $('boond'), noteById = Object.fromEntries(DATA.boond.notes.map(n => [n.id,n]))
const mine = {skin:null,hair:null}
const chat = [] // {me:text} or {draw, mood}. Kept in memory only.
let boondLang = '', chatTurn = 0, mood = 'happy'

// Written for text that plainWords has cleaned: small letters, plain apostrophes, no Hindi dot under a letter.
const PAGE = '(?:page|app|site|website|demo|prototype|पेज|ऐप|एप|साइट|वेबसाइट|डेमो)'
const HELP = [
  ['doctor',/(?:find|near|nearest|book|where|kahan|kaha|paas|dhundh|खोज|ढूंढ|पास|कहां).*(?:dermatologist|doctor|skin specialist|डॉक्टर|त्वचा विशेषज्ञ)|(?:dermatologist|doctor|skin specialist|डॉक्टर|त्वचा विशेषज्ञ).*(?:near|nearby|book|kahan|kaha|paas|खोज|ढूंढ|पास|कहां)/],
  ['who',/who (?:are|made) you|your name|are you (?:a |an )?(?:real|human|doctor|dermatologist|robot|bot)|(?:tum|aap) (?:kaun|kon)|(?:tumhara|aapka) naam|(?:तुम|आप) कौन|(?:तुम्हारा|आपका) नाम|क्या आप डॉक्टर/],
  ['home',/home ?screen|install|download.*(?:app|page)|होम ?स्क्रीन|इंस्टॉल|डाउनलोड/],
  ['save',/remind|calendar|yaad dil|याद दिल|रिमाइंडर|कैलेंडर|save (?:the |this |my )?(?:date|check)/],
  ['lang',/(?:change|switch).*language|language.*(?:change|switch)|bhasha|भाषा|^(?:in )?(?:hindi|english)(?: (?:me|mein|please))?(?: (?:batao|bataye|bolo|jawab do))?$|हिन्?दी में (?:दिखा|बता|कर)/],
  ['privacy',/privacy|private\b|my data|(?:save|store|send|share).*(?:what i type|my (?:question|answer|data))|(?:do|are) you (?:use |using )?(?:an )?ai\b|डेटा|प्राइवेसी|निजी/],
  ['sources',/(?:your|which|what|kaun ?s[ei]|kis|आपके|कौन ?स[ेी]) .{0,20}(?:sources?|references?|websites?|srot|स्रोत)|answers? come from|जवाब कहां से/],
  ['brand',/\bbrands?\b.*\b(?:see|know|learn|data|get)\b|ब्रांड.*(?:दिख|सीख|पता)/],
  ['check',/(?:how|where|kaise|kahan|कैसे|कहां).*(?:check|verify|jaa?nch|जांच).*(?:claim|post|reel|video|दावा|दावे|पोस्ट|रील)|(?:claim|post|reel|दावा|दावे|पोस्ट|रील).*(?:kaise|कैसे).*(?:check|jaa?nch|जांच|चेक)/],
  ['later',/\b(?:i|we) (?:have |just )?(?:stopped|quit|gave up)\b|(?:band kar|chh?od) d(?:i|e)|(?:छोड|बंद कर) (?:दिय|दी)/],
  ['buy',/should i buy|worth buying|before (?:i )?buy|khareed(?:u|na|ne)|kharid(?:u|na|ne)|खरीदूं|खरीदना चाहि|खरीदने से पहले/],
  ['use',new RegExp(`^(?:help|madad|मदद)[.!? ]*$|what can you do|how does (?:this|it) work\\b|(?:how|kaise|कैसे|what is|kya hai|क्या है).*${PAGE}|${PAGE}.*(?:how|kaise|कैसे|kya hai|क्या है|क्या करता)`)],
  ['hello',/^(?:hi+|hello|hey|namaste|namaskar|नमस्ते|नमस्कार)(?: boond| बूंद)?[.!, ]*$/],
  ['thanks',/^(?:ok(?:ay)? )?(?:thanks?|thank you|shukriya|dhanya?vaa?d|शुक्रिया|धन्यवाद)\b.{0,12}$|^(?:शुक्रिया|धन्यवाद)/]
]
const WHEN = /how (?:long|soon|many (?:weeks|days|months))|when (?:will|should|do|does)|kitne? (?:din|hafte|mahine|time|samay)|kab (?:tak|dikh)|कितन[ेा] (?:दिन|हफ्ते|महीने|समय|टाइम)|कब (?:तक|दिख)|असर कब/
const GOAL = [['dandruff',/dandruff|rusi|roosi|रूसी|डैंड्रफ/],['spots',/spots?\b|pigment|tan\b|daag|jhai|दाग|धब्ब|झाइ|टैन/],['acne',/acne|pimple|zit|muha+n?s|मुंहासे|मुहांसे|पिंपल/],['lines',/wrinkle|fine lines?|age?ing|jhurr|झुर्र/],
  ['dry',/\bdry|rookh|rukh|moisturi|रूख|सूख|मॉइस्चराइज/],['sun',/sunscreen|sun ?block|spf|सनस्क्रीन/]]

const findAnswers = answerFinder(DATA.cards,DATA.boond.notes)
// Itching with no product named is a common problem, not a reaction to something.
const ITCH = /\bitch\w*|khujl\w*|खुजल\S*/giu, AFTER = /\b(?:after|using|used|use|applied|apply|since|cream|lotion|serum|shampoo|product|dye|lagane|lagaya|lagayi|lagai|baad)\b|लगान|लगाय|लगाई|के बाद|इस्तेमाल|क्रीम|शैंपू/i
const onlyItch = text => safety([],text) === 'reaction' && !safety([],text.replace(ITCH,' ')) && !AFTER.test(text)

// ---- Answers. Each returns page elements, and is drawn again when the language changes.
const says = (text,cls) => node('p',text,cls)
function goTo(hash,text) {const b = button(text,() => {if (boondBox.matches(':modal')) closeBoond(false); location.hash = hash}); b.className = 'mini'; return b}
function sayHelp(key) {
  const [text,label,hash] = B().help[key], out = [says(key === 'privacy' && askAI ? B().live.helpPrivacy : text)]
  return hash ? [...out,goTo(hash,label)] : out
}
function sayCard(id,full) {
  const card = byId[id.toLowerCase()], t = T(), box = node('div','','found '+card.verdict)
  box.append(says(card.claim[lang],'small'),says({supported:'✓',not:'✕',unsure:'?'}[card.verdict]+' '+t.verdict[card.verdict],'small'),node('b',DATA.lead[card.id][lang]),says(card.answer[lang]))
  if (full) box.append(node('b',B().limit,'small'),says(card.limit[lang],'small'))
  box.insertAdjacentHTML('beforeend',link(card.source.url,card.source.title+' ↗'))
  box.append(says(t.draft,'small'))
  if (location.hash.slice(1) !== id.toLowerCase()) box.append(goTo(id.toLowerCase(),B().full))
  return box
}
function sayNote(id) {
  const n = noteById[id], s = n.source, box = node('div','','found')
  box.append(node('b',DATA.lead[id][lang]),says(n[lang]))
  if (n.types) box.append(typePart(n))
  box.insertAdjacentHTML('beforeend',sourceHtml({...s,title:s.title,readOn:DATA.boond.readOn}))
  box.append(says(B().draft,'small'))
  return box
}
// Asked only where the source gives different advice for a skin or hair type. One tap, can be skipped,
// and it stays in memory: never saved, and never sent with a question.
function typePart(n, focus) {
  const w = B().type, box = node('div','','ask'), known = mine[n.by] === 'unsure' || Object.hasOwn(n.types,mine[n.by]), pick = value => {mine[n.by] = value; const next = typePart(n,true); box.replaceWith(next); next.focus({preventScroll:true})}
  if (focus) box.tabIndex = -1
  if (!known) {
    const list = node('div','','chips')
    list.append(...Object.keys(n.types).map(k => button(w.names[k],() => pick(k))),button(w[n.by+'Unsure'],() => pick('unsure')))
    box.append(node('b',w[n.by]),says(w.why,'small'),list); return box
  }
  if (mine[n.by] === 'unsure') box.append(says(w.fine))
  else {
    const own = n.types[mine[n.by]]
    box.append(node('b',w.names[mine[n.by]]),says(own[lang])); box.insertAdjacentHTML('beforeend',sourceHtml({...own.source,readOn:DATA.boond.readOn}))
  }
  box.append(button(w.change,() => pick(null))); return box
}
function sayTime(goal) {
  const box = node('div','','found')
  box.append(node('b',T().time.title),says(T().time.about[goal])); addSooner(box,goal); box.append(says(T().time.stop))
  box.insertAdjacentHTML('beforeend',sourceHtml(DATA.time.goals[goal].source))
  return box
}
// Nothing in our sources covers it: thank the person, then the advice in its agreed words.
const sayNothing = () => [node('b',B().newThanks),says(B().nocard),goTo('no-card',B().find)]
const sayThanks = () => [says(B().thanksMe),says(B().nocard),goTo('no-card',B().find)]
// Words about the person themselves are not "news", so the reply is quieter.
const ABOUT_ME = /\b(?:i|me|my|mine|mera|mere|meri|mujhe|mujhko)\b|(?:^| )(?:मैं|मेरा|मेरे|मेरी|मुझे)(?= |$)/, HEARD = /\bheard\b|\bsuna\b|सुना/
const nothingFor = text => {const w = plainWords(text); return ABOUT_ME.test(w) && !HEARD.test(w) ? sayThanks : sayNothing}
const sayStop = route => {const w = wording([],{route},lang), box = node('div','','found'); box.append(node('b',w.title),says(w.now)); return box}
function sayUrgent(text) {
  const box = node('div')
  box.innerHTML = eyeHtml(text)+`<div class="card alarm"><p>${esc(T().urgentText)}</p>${callHtml()}</div>`
  return [box]
}
// Cards, notes and times picked for a question. Used with and without AI.
function sayPicks(ids) {
  if (expired) return [says(T().expired)]
  return ids.map(id => id.startsWith('T-') ? sayTime(id.slice(2)) : Object.hasOwn(noteById,id) ? sayNote(id) : sayCard(id))
}

// ---- Which answer. Emergency words come before everything else, and nothing is sent for them.
const helpFor = words => HELP.find(([,pattern]) => pattern.test(words))?.[0]
function lookUp(text) {
  const words = plainWords(text), goal = WHEN.test(words) && GOAL.find(([,p]) => p.test(words))?.[0]
  if (expired) return {draw:() => [says(T().expired)]}
  if (goal) return {draw:() => sayPicks(['T-'+goal])}
  const [best,...others] = findAnswers(text)
  if (!best) return {draw:nothingFor(text),none:true}
  const name = id => Object.hasOwn(noteById,id) ? noteById[id][lang].split(/(?<=[.।]) /)[0] : byId[id.toLowerCase()].claim[lang]
  return {draw:() => {
    const list = node('div','','chips'), tail = onlyItch(text) ? B().itch : firstPerson.test(plainWords(text)) ? B().general : ''
    firstPerson.lastIndex = 0
    list.append(...others.map(id => button(name(id),() => tell(name(id),{draw:() => sayPicks([id])}))))
    return [...sayPicks([best]),...(tail ? [says(tail,'small')] : []),...(others.length ? [says(B().also,'small'),list] : [])]
  }}
}
function answerFor(text) {
  if (looksUrgent(text)) return {draw:() => sayUrgent(text),mood:'serious'}
  const stop = !onlyItch(text) && safety([],text)
  // What to do about a reaction or a medicine comes first, then general information. Neither goes to the AI.
  if (stop) {const found = lookUp(text); return {draw:() => [sayStop(stop),...(found.none ? [goTo('no-card',B().find)] : found.draw())],mood:'serious'}}
  const key = helpFor(plainWords(text))
  if (key) return {draw:() => sayHelp(key)}
  if (asksAboutOne(text)) return {draw:() => [says(T().personal),goTo('no-card',B().find)],mood:'serious'}
  return null
}

// ---- The chat
function setMood(m) {mood = m; document.querySelectorAll('#boond .boond,#boondOpen .boond').forEach(e => {e.dataset.mood = m})}
function bubble(item) {
  const e = node('div','',item.me === undefined ? 'said' : 'said me')
  if (item.me === undefined) e.append(...item.draw())
  else e.append(node('span',B().you+': ','away'),says(item.me))
  return e
}
function addChat(item) {
  chat.push(item); $('boondLog').append(bubble(item))
  if (item.me === undefined) setMood(item.mood || 'happy')
  // The start of a long answer matters more than its end.
  const last = $('boondLog').lastChild; $('boondLog').scrollTop = item.me === undefined ? last.offsetTop-$('boondLog').offsetTop-60 : $('boondLog').scrollHeight
}
function tell(asked,item) {chatTurn++; $('boondWait').hidden = true; if (asked) addChat({me:asked}); addChat(item)}
async function askBoond(text) {
  text = text.trim()
  if (!text) return
  const own = answerFor(text)
  if (own || !askAI || expired) return tell(text,own || lookUp(text))
  const turn = ++chatTurn, before = chat.filter(c => c.sent).at(-1)?.me || ''
  addChat({me:text,sent:true}); setMood('think'); $('boondWait').hidden = false
  const item = await askAI(text,before)
  if (turn === chatTurn) tell('',item)
}
const viewNow = () => {const at = location.hash.slice(1); return Object.hasOwn(byId,at) ? 'card' : at === 'no-card' || at === 'new' || at.startsWith('t-') ? 'check' : VIEWS.includes(at) ? at : 'start'}
const CHIPS = {start:['use','check','later','sources'],check:['check','sources','privacy','doctor'],card:['this','sources','buy','doctor'],buy:['buy','save','time','privacy'],later:['later','time','save','doctor'],brand:['brand','privacy','use']}
function pressChip(key) {
  const asked = B().chips[key]
  if (key === 'this') {const id = shownCard; return tell(asked,{draw:() => viewNow() === 'card' || id ? [sayCard(id,true)] : [says(B().noThis)]})}
  if (key === 'time') return tell(asked,{draw:() => {
    const list = node('div','','chips'), w = T().time.goal
    list.append(...Object.keys(DATA.time.goals).filter(g => g !== 'none').map(g => button(w[g],() => tell(w[g],{draw:() => sayPicks(['T-'+g])}))))
    return [says(T().time.goalLabel),list]
  }})
  tell(asked,{draw:() => sayHelp(key)})
}
function drawBoond(all) {
  const w = B()
  $('boondOpen').lastElementChild.textContent = w.open; $('boondTitle').textContent = w.title; $('boondSub').textContent = w.sub
  $('boondShut').setAttribute('aria-label',w.close); $('boondAsk').textContent = w.ask; $('boondSend').textContent = w.send
  $('boondQ').placeholder = w.example; $('boondNote').textContent = askAI ? w.live.privacy : w.privacy; $('boondWait').textContent = w.live?.thinking || ''
  $('boondChips').replaceChildren(...CHIPS[viewNow()].map(k => button(w.chips[k],() => pressChip(k))))
  showButton()
  if (all) $('boondLog').replaceChildren(...chat.map(bubble))
}
// On the first screen Boond is already there, so its button is not.
const showButton = () => {$('boondOpen').hidden = boondBox.open || viewNow() === 'start'}
// quick: the person already asked something, so there is no greeting first.
function openBoond(quick) {
  if (boondBox.open) return
  matchMedia('(min-width:760px)').matches ? boondBox.show() : boondBox.showModal()
  if (!chat.length && quick !== true) addChat({draw:() => [says(B().hello),says(B().here[viewNow()])]})
  showButton(); setMood(mood); $('boondQ').focus({preventScroll:true})
}
// "I heard something new": Boond asks for it.
function hearNew() {openBoond(true); tell('',{draw:() => [says(B().newAsk)]}); $('boondQ').focus({preventScroll:true})}
function closeBoond(back = true) {boondBox.close(); showButton(); if (back) $($('boondOpen').hidden ? 'hostQ' : 'boondOpen').focus({preventScroll:true})}
$('boondOpen').onclick = () => openBoond()
$('boondShut').onclick = () => closeBoond()
boondBox.onclose = showButton
boondBox.onkeydown = e => {if (e.key === 'Escape') {e.preventDefault(); closeBoond()}}
$('boondForm').onsubmit = e => {e.preventDefault(); const text = $('boondQ').value; $('boondQ').value = ''; askBoond(text)}
