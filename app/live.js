// The live AI parts of the PC version. build.cjs puts this inside the page's own script, so it shares its functions.
// The phone version is built without this file.
const talk = {turn:0, busy:null, post:'', eye:false, match:null, declined:false, error:null, suggest:null, suggestError:null, marks:null, explain:'', explainError:null}
const reading = {turn:0, busy:false, stop:null, found:[], others:[], note:null}
const LT = () => DATA.live[lang]
const problem = code => ({setup:LT().off,network:LT().network,daily:LT().daily,limit:LT().limit}[code] || LT().errors[code] || LT().errors.output)
const EXAMPLES = {
  post:[['Hinglish','Bro water resistant matlab waterproof, pool mein tension nahi!'],['English','Oily skin? Stop using moisturiser, it only makes you greasier.'],['हिन्दी','पिंपल पर रात को टूथपेस्ट लगाओ, सुबह तक गायब!'],['Hinglish 2','Multani mitti roz lagao, dark spots ek hafte mein gayab.']],
  said:[['Hinglish','Cream bahut chipchipi hai, aur itni mehngi hai ki dobara nahi khareedungi.'],['हिन्दी','तीन हफ्ते हो गए, मॉइस्चराइज़र से कोई फर्क नहीं दिखा, इसलिए छोड़ दिया।'],
    ['Hostel','I moved to a hostel and there is no space for my face wash in the shared bathroom.'],['English','The moisturizer is expensive and my cheeks sting after I use it.']]
}

async function callServer(action, body) {
  try {
    const response = await fetch('/api/'+action,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
    return await response.json()
  } catch {return {error:'network'}}
}

// ---- Check a claim ----
const askBand = $('q').parentElement
const postBox = node('div','','stack'), post = node('textarea'), postLabel = node('label'), findIt = button('',checkPost), file = node('input'), fileLabel = node('label'), fileNote = node('p','','small'), postNote = node('p','','small'), postTry = node('div','','row small')
post.id = 'post'; post.maxLength = 2000; postLabel.htmlFor = 'post'; findIt.id = 'findIt'; findIt.className = 'go'
file.id = 'file'; file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp'; fileLabel.htmlFor = 'file'; fileNote.setAttribute('role','status'); fileNote.id = 'fileNote'
{
  const a = node('div'), b = node('div')
  a.append(postLabel,post); b.append(fileLabel,file,fileNote); postBox.append(a,postTry,b,findIt,postNote)
  askBand.before(postBox); askBand.hidden = true
}
let pictureTurn = 0, pictureState = null

function clearTalk() {Object.assign(talk,{turn:talk.turn+1,busy:null,post:'',eye:false,match:null,declined:false,error:null,suggest:null,suggestError:null,marks:null,explain:'',explainError:null})}
async function checkPost() {
  const text = post.value.trim()
  clearTalk(); pictureTurn++; pictureState = null
  talk.post = text; talk.eye = productInEye(text)
  // Checked here first, so it works with no AI and no internet, and an emergency is never sent.
  if (looksUrgent(text)) talk.error = 'urgent'
  else if (!text) talk.error = 'empty'
  else {
    const turn = talk.turn
    talk.busy = 'match'; showPost()
    const reply = await callServer('match',{post:text})
    if (turn !== talk.turn) return
    talk.busy = null
    if (reply.error) talk.error = reply.error
    else talk.match = reply
    if (reply.route === 'unknown') {location.hash = 'new'; return}
  }
  showPost(); $('found').scrollIntoView({block:'nearest'})
}
function showPost() {if (!$('v-check').hidden) drawFound()}
function drawPostBox() {
  const w = LT()
  postLabel.textContent = w.label; findIt.textContent = w.check; findIt.disabled = Boolean(talk.busy)
  fileLabel.textContent = w.picture.label; fileNote.textContent = pictureState ? w.picture[pictureState] : ''; postNote.textContent = w.privacy
  postTry.replaceChildren(node('span',w.try),...EXAMPLES.post.map(([name,text]) => button(name,() => {post.value = text; post.oninput(); post.focus()})))
}
const alarmHtml = eye => (eye ? eyeHtml(talk.post) : '')+`<div class="card alarm"><p>${esc(LT().urgent)}</p>${callHtml()}</div>`
function similarHtml() {
  const ids = search(talk.post)
  return looksPersonal(talk.post) ? `<div class="card"><p>${esc(T().personal)}</p></div>` : ids.length ? `<h2>${esc(LT().similar)}</h2><ul>${ids.map(claimButton).join('')}</ul>` : ''
}
function liveFound() {
  const w = LT(), t = T(), box = $('found'), m = talk.match, urgent = talk.error === 'urgent' || m?.route === 'urgent'
  $('browse').hidden = Boolean(urgent || m?.route === 'personal' || expired || talk.error === 'expired')
  let html = ''
  if (urgent) html = alarmHtml(talk.eye)
  else if (expired || talk.error === 'expired') html = `<div class="card"><p>${esc(t.expired)}</p></div>`
  else if (talk.busy) html = `<p>${esc(w.working)}</p>`
  else if (['empty','long'].includes(talk.error)) html = `<p>${esc(w.errors[talk.error])}</p>`
  // The post was not read by the AI, so an emergency could have been missed.
  else if (talk.error) html = `<div class="card"><p>${esc(problem(talk.error))}</p><p>${esc(w.emergency)}</p></div>${similarHtml()}`
  else if (m?.route === 'personal') html = `<div class="card"><p>${esc(t.personal)}</p>${m.read ? link(m.read,w.readMore+' · IADVL ↗') : ''}</div>${findHtml()}`
  else if (m?.route === 'match' && !talk.declined) html = `<div class="card"><p class="small">${esc(w.heard)}</p><p><q>${esc(m.quote)}</q></p><h2 id="askTitle" tabindex="-1">${esc(w.ask)}</h2><p>${esc(m.card.variants[lang].claim)}</p><div class="row"><button type="button" class="go" id="yes">${esc(w.yes)}</button><button type="button" id="no">${esc(w.no)}</button></div></div>`
  else if (m) html = `<p>${esc(m.route === 'match' ? w.declined : m.route === 'unclear' ? w.unclear : w.unknown)}</p>`
  box.innerHTML = html
  if ($('yes')) {
    $('yes').onclick = () => {location.hash = m.card.id.toLowerCase()}
    $('no').onclick = () => {talk.declined = true; drawFound(); post.focus()}
  }
  drawPostBox()
  if (!html.includes('alarm') && m?.search && (talk.declined || m.route === 'unclear')) box.append(suggestions())
}

// The picture is redrawn, which also removes hidden details such as its place.
// The second copy keeps only near-white areas, so text over a photo stands out.
async function pictureCopies(chosen) {
  const image = await createImageBitmap(chosen), scale = Math.min(1,2400/Math.max(image.width,image.height)), canvas = node('canvas')
  canvas.width = Math.max(1,Math.round(image.width*scale)); canvas.height = Math.max(1,Math.round(image.height*scale))
  const pen = canvas.getContext('2d',{willReadFrequently:true})
  pen.drawImage(image,0,0,canvas.width,canvas.height)
  const copyOf = () => canvas.toDataURL('image/png').split(',')[1], plainCopy = copyOf()
  const area = pen.getImageData(0,0,canvas.width,canvas.height), {data} = area
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i+1] = data[i+2] = Math.min(data[i],data[i+1],data[i+2]) > 235 ? 0 : 255
    data[i+3] = 255
  }
  pen.putImageData(area,0,0)
  return [plainCopy,copyOf()]
}
async function readPicture(chosen) {
  const turn = ++pictureTurn, show = state => {pictureState = state; drawPostBox()}
  if (!['image/png','image/jpeg','image/webp'].includes(chosen.type)) return show('type')
  show('working')
  let pictures
  try {pictures = await pictureCopies(chosen)} catch {if (turn === pictureTurn) show('type'); return}
  const reply = await callServer('picture',{pictures})
  if (turn !== pictureTurn) return
  file.value = ''
  if (!reply.text) return show(reply.error === 'setup' ? 'setup' : 'none')
  // Nothing is sent to the AI until the reader has checked this text.
  clearTalk(); post.value = reply.text.slice(0,2000); drawFound(); show('done'); post.focus()
}
file.onchange = () => {if (file.files[0]) readPicture(file.files[0])}
post.onpaste = e => {
  const pasted = [...e.clipboardData?.files || []].find(f => f.type.startsWith('image/'))
  if (pasted) {e.preventDefault(); readPicture(pasted)}
}
// Edited text no longer belongs to the answer on screen.
post.oninput = () => {pictureTurn++; pictureState = null; clearTalk(); showPost()}

// ---- With an answer: how the AI read the post, suggestions, and explaining it back ----
function suggestions() {
  const w = LT().suggest, box = node('div','','part'), {topic,item} = talk.match.search, go = button(w.ask,async () => {
    const turn = talk.turn, asked = lang
    talk.busy = 'suggest'; talk.suggest = talk.suggestError = null; again(true)
    const reply = await callServer('suggest',{post:talk.post,search:talk.match.search,lang:asked})
    if (turn !== talk.turn) return
    talk.busy = null
    if (reply.error) talk.suggestError = reply.error
    else talk.suggest = {...reply,lang:asked}
    again(true)
  })
  // Redraws only this box.
  const again = focus => {if (!box.isConnected && !$('sug')) return; const next = suggestions(); $('sug').replaceWith(next); if (focus) next.focus()}
  box.id = 'sug'; box.tabIndex = -1; go.disabled = Boolean(talk.busy)
  box.append(node('h3',w.title),node('p',w.privacy+' '+[item,topic].filter(Boolean).join(' · '),'small soft'),go)
  // Suggestions are written in one language, so changing it means asking again.
  const found = talk.suggest?.lang === lang ? talk.suggest : null
  const status = talk.busy === 'suggest' ? w.working : talk.suggestError ? problem(talk.suggestError)+' '+LT().emergency : found && !found.points.length && !found.missing ? w.none : ''
  const say = node('p',status); say.setAttribute('role','status'); box.append(say)
  const out = (url,text) => {const a = node('a',text); if (/^https:\/\//.test(url)) a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a}
  if (found?.points.length) {
    box.append(node('b',w.tag))
    for (const p of found.points) {
      const one = node('div','','card'), q = node('p','“'+p.quote+'”','small'); q.lang = 'en'
      one.append(node('p',p.text),q,out(p.source.url,[p.source.publisher,p.source.title,p.source.date].filter(Boolean).join(' · ')+' ↗')); box.append(one)
    }
  }
  if (found?.missing) box.append(node('p',w.missing.replace('{item}',() => found.missing)))
  if (found || talk.suggestError) {
    box.append(node('b',w.more),out(talk.match.read,'IADVL, Indian dermatologists’ association · '+topic+' ↗'))
    if (found?.looked.length) box.append(node('p',w.looked+' '+found.looked.map(s => s.title).join(' · '),'small soft'))
  }
  return box
}
function explainBox(card) {
  const w = LT(), box = node('div','','stack'), label = node('label',w.explainLabel), text = node('textarea'), out = node('div','','stack')
  text.id = 'explain'; label.htmlFor = 'explain'; text.maxLength = 1000; text.value = talk.explain
  text.oninput = () => {talk.explain = text.value; talk.marks = talk.explainError = null; draw()}
  const go = button(w.explainCheck,async () => {
    const answer = text.value.trim(), turn = talk.turn
    talk.marks = null; talk.explainError = looksUrgent(answer) ? 'urgent' : answer ? null : 'empty'
    if (talk.explainError) return draw()
    talk.busy = 'explain'; draw()
    const reply = await callServer('explain',{card:card.id,answer})
    if (turn !== talk.turn) return
    talk.busy = null
    if (text.value.trim() !== answer) return draw() // Edited while the AI was reading.
    if (reply.error) talk.explainError = reply.error
    else talk.marks = {...reply,card:card.id}
    draw()
  })
  out.setAttribute('role','status')
  function draw() {
    const m = talk.marks?.card === card.id ? talk.marks : null, e = talk.explainError
    go.disabled = Boolean(talk.busy)
    if (e === 'urgent') out.innerHTML = eyeHtml(text.value)+`<div class="card alarm"><p>${esc(w.urgent)}</p>${callHtml()}</div>`
    else out.replaceChildren(...(talk.busy === 'explain' ? [node('p',w.checking)] : e ? [node('p',['empty','long'].includes(e) ? w.errors[e] : problem(e)+' '+w.emergency)] :
      m ? [...m.points.map((mark,i) => {const p = node('p'); p.append(node('b',w[mark]+': '),card.points[lang][i]); return p}),node('p',m.points.every(p => p === 'covered') ? w.allGood : w.notAll),...(m.unsupported ? [node('p',w.extra)] : []),node('p',w.ai,'small soft')] : []))
  }
  box.style.paddingBottom = '14px'; box.append(label,text,go,node('p',w.privacy,'small soft'),out); draw()
  return box
}
function liveAnswer(card) {
  const w = LT(), box = $('answer'), m = talk.match, mine = card ? m?.card?.id === card.id : m?.route === 'unknown'
  if (expired) return
  if (card && mine) {
    const p = node('p',w[m.stance]+(m.otherClaims ? ' '+w.others : '')); p.id = 'stance'
    if (m.stance === 'corrects') p.style.fontWeight = 700
    box.querySelector('.host').after(p)
  }
  if (mine && m.search) (box.querySelector('.asks') || box.lastElementChild).before(suggestions())
  if (card) box.querySelector('#tell .stack').replaceWith(explainBox(card))
}

// ---- Weeks later: the reason in the person's own words ----
const saidBox = $('said').parentElement, readIt = button('',readSaid,), saidOut = node('div','','stack'), saidTry = node('div','','row small')
readIt.id = 'readIt'; readIt.className = 'go'; saidOut.id = 'saidOut'
{
  const band = $('stillBox').parentElement, danger = band.querySelector('.help')
  saidBox.classList.add('stack'); $('said').after(saidTry); saidBox.append(readIt); band.prepend(danger,saidBox,$('early'),saidOut)
  saidOut.setAttribute('role','status')
}
function forgetReading() {Object.assign(reading,{turn:reading.turn+1,busy:false,stop:null,found:[],others:[],note:null}); drawReading()}
function drawReading() {
  const w = LT()
  readIt.textContent = w.read; readIt.disabled = reading.busy
  saidTry.replaceChildren(node('span',w.try),...EXAMPLES.said.map(([name,text]) => button(name,() => {$('said').value = text; $('said').oninput(); $('said').focus()})))
  const box = node('div','','card')
  if (reading.busy) box.append(node('p',w.reading))
  else if (reading.note) box.append(...(reading.note === 'unclear' ? [node('p',w.unclearReason)] : ['empty','long','routine'].includes(reading.note) ? [node('p',reading.note === 'routine' ? w.routine : w.errors[reading.note])] : [node('p',problem(reading.note)),node('p',w.emergency)]))
  else if (reading.found.length) {
    box.append(node('p',w.found))
    for (const r of reading.found) {const p = node('p'); p.append(node('q',r.quote),' → '+reasonText(r.reason)); box.append(p)}
    if (step === null) box.append(node('b',w.which))
    for (const n of [...new Set(reading.others.map(r => r.step))]) box.append(button(w.also.replace('{p}',() => named()[n-1].name),() => useReasons(n)))
  }
  saidOut.replaceChildren(...(box.childNodes.length ? [box] : []))
}
// Fills in the same buttons the person could press, so they can see and change what the AI chose.
function useReasons(n) {
  const all = [...reading.found,...reading.others], mine = all.filter(r => r.step === n || r.step === 0)
  reading.others = all.filter(r => r.step !== n && r.step !== 0)
  reading.found = mine
  if (n && n !== step) {step = n; resetTime()}
  picked = [...new Set(mine.map(r => r.reason))].slice(0,3)
  if (still !== 'some') still = 'no'
  drawShelf(); drawChoices(); drawFit(); changed(); drawReading()
}
async function readSaid() {
  const said = $('said').value.trim(), list = named(), own = warning()
  forgetReading(); hideResult()
  // Warning words are handled here and are never sent.
  if (own) {reading.stop = own; $('show').click(); return}
  if (!said) {reading.note = 'empty'; return drawReading()}
  const turn = reading.turn
  reading.busy = true; drawReading()
  const reply = await callServer('reason',{steps:list,said})
  if (turn !== reading.turn) return
  reading.busy = false
  if (reply.error) reading.note = reply.error
  else if (reply.route === 'unclear') reading.note = 'unclear'
  else if (reply.route !== 'reasons') {reading.stop = reply.route; drawReading(); $('show').click(); return}
  else {
    reading.others = reply.reasons
    const numbers = reply.reasons.map(r => r.step)
    return useReasons(numbers.includes(step) ? step || 0 : numbers.find(Boolean) || 0)
  }
  drawReading()
}

live = {
  found:liveFound, answer:liveAnswer, stop:() => reading.stop, forget:forgetReading,
  later:drawReading,
  // A changed product list makes the AI's step numbers out of date. A stop stays until the words change.
  steps:() => {const {stop} = reading; forgetReading(); reading.stop = stop},
  clearPost:() => {clearTalk(); post.value = ''; pictureState = null},
  reset:() => {clearTalk(); post.value = ''; pictureState = null; forgetReading()}
}
$('shelf').addEventListener('click',() => {if (reading.found.length) drawReading()})
