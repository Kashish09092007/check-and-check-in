'use strict'
// Runs the real local server with stand-ins for the AI service. No key, network or cost.
// The details of each AI part are tested in its own demo. This checks that both work through one server.
const assert = require('node:assert/strict')
const http = require('node:http')
const {createServer} = require('./server.cjs')
const {goals,used,allowed,defaults} = require('./timing.json')

let claimReply, reasonReply, calls = 0
const clients = {
  claim:{chat:{completions:{create:async () => {
    calls++
    if (claimReply instanceof Error) throw claimReply
    return {choices:[{finish_reason:'stop',message:{content:JSON.stringify(claimReply)}}]}
  }}}},
  follow:{key:'stand-in',fetch:async () => {
    calls++
    if (reasonReply.status) return new Response('{}',reasonReply)
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(reasonReply)}}]})
  }}
}
const POST = 'Bro water resistant matlab waterproof, pool mein tension nahi!'
const matched = {route:'match',card_id:'W1',quote:'water resistant matlab waterproof',stance:'repeats',other_claims:false,search_topic:'none',search_item:''}
const steps = [{type:'cleanser',name:'Face wash',time:'both'},{type:'moisturizer',name:'Cream',time:'evening'}]
const PNG = Buffer.from('89504e470d0a1a0a','hex').toString('base64')

async function start(using, read, find) {
  const server = createServer(using,read,find)
  await new Promise(done => server.listen(0,'127.0.0.1',done))
  const {port} = server.address(), origin = 'http://127.0.0.1:'+port
  const send = (path,body,headers = {},method = 'POST') => new Promise((resolve,reject) => {
    const req = http.request({host:'127.0.0.1',port,path,method,agent:false,headers:{origin,'content-type':'application/json',...headers}},res => {
      let text = ''
      res.on('data',chunk => {text += chunk})
      res.on('end',() => resolve({status:res.statusCode,headers:res.headers,text}))
    })
    req.on('error',reject)
    req.end(method === 'POST' ? JSON.stringify(body) : undefined)
  })
  return {server,send,post:async (path,body) => JSON.parse((await send(path,body)).text)}
}

async function main() {
  // Times: each has a source, and an order that makes sense.
  for (const [name,g] of Object.entries(goals)) {
    if (g.early) assert(g.early <= g.late && g.checkIn >= g.early && /^https:/.test(g.source.url) && g.source.quote,name)
    for (const at of [g.early,g.late].filter(Boolean)) assert(Object.values(used).some(([from]) => from === at),name+' needs a choice that starts at '+at)
  }
  assert(Object.values(allowed).flat().concat(Object.values(defaults.types),Object.values(defaults.cards)).every(g => goals[g]))

  const texts = ['Rub lemon','Rub lemon on dark spots']
  let searched = null
  const PASSAGE = {publisher:'MedlinePlus',title:'Hair Loss',url:'https://medlineplus.gov/hairloss.html',date:'',text:'You lose up to 100 hairs from your scalp every day. That is normal. Hair loss may come from stress.'}
  const find = async search => {searched = search; if (search.topic === 'warts') throw new Error('offline'); return [PASSAGE]}
  const {server,send,post} = await start(clients,async () => texts.shift(),find)
  const off = await start({claim:null,follow:{key:''}})
  const quiet = console.error
  console.error = () => {}
  try {
    // Page and access rules
    const page = await send('/','',{},'GET')
    assert.equal(page.status,200)
    assert.match(page.headers['content-security-policy'],/connect-src 'self'/)
    for (const path of ['/.env','/server.cjs','/claim/ai.cjs','/../.env','/constructor']) assert.equal((await send(path,'',{},'GET')).status,404)
    for (const path of ['/api/match','/api/reason','/api/ask','/api/picture']) {
      assert.equal((await send(path,{},{origin:'https://example.com'})).status,403)
      assert.equal((await send(path,{},{host:'example.com'})).status,403)
      assert.equal((await send(path,{},{'content-type':'text/plain'})).status,403)
    }
    assert.equal(calls,0)

    // Both AI parts answer
    claimReply = matched
    assert.equal((await post('/api/match',{post:POST})).card.id,'W1')
    claimReply = {point_1:'covered',point_2:'missed',unsupported:false}
    assert.deepEqual(await post('/api/explain',{card:'W1',answer:'It is not waterproof'}),{points:['covered','missed'],unsupported:false})
    reasonReply = {route:'reasons',sensitive:false,reasons:[{step:2,reason:'feel',quote:'too sticky'},{step:1,reason:'cost',quote:'not in their words'}]}
    assert.deepEqual(await post('/api/reason',{steps,said:'The cream is too sticky'}),{route:'reasons',reasons:[{step:2,reason:'feel',quote:'too sticky'}]})
    assert.deepEqual(await post('/api/picture',{pictures:[PNG,PNG]}),{text:'Rub lemon on dark spots'})

    // Boond picks our own answers, or restates a source in words that its quote supports
    const ask = (question,more = {}) => post('/api/ask',{question,lang:'en',...more})
    const good = {source:1,quote:'You lose up to 100 hairs from your scalp every day.',english:'You lose up to 100 hairs from your scalp every day.'}
    const answer = (...points) => ({route:'answer',help:'none',picks:['N13','N13','X9'],points})
    claimReply = answer(good)
    const said = await ask('Mere baal jhad rahe hain')
    assert.deepEqual(said.picks,['N13'])
    assert.equal(said.points[0].source.url,PASSAGE.url)
    assert.deepEqual(searched,{topic:'hair loss',item:''}) // Fixed words only, never the question.
    for (const bad of [{source:2},{quote:'You never lose any hairs at all'},{english:'Losing 200 hairs from your scalp every day is fine.'},{english:'Buy an expensive serum for quick regrowth now.'},{quote:'Hair loss may come from stress',english:'Hair loss comes from stress.'},{english:'You lose up to 100 hairs, see www.example.com'}]) {
      claimReply = answer({...good,...bad})
      assert.deepEqual((await ask('Mere baal jhad rahe hain')).points,[],JSON.stringify(bad))
    }
    claimReply = answer({...good,hindi:'सिर से रोज़ 100 तक बाल गिरते हैं।'})
    assert.match((await ask('बाल झड़ रहे हैं',{lang:'hi'})).points[0].text,/रोज़/)
    claimReply = answer(good)
    assert.deepEqual((await ask('Does niacinamide help with hair loss?')).points,[]) // The source never names the product.
    assert.deepEqual(await ask('How do warts spread?'),{route:'answer',picks:['N13'],points:[]}) // A source that is offline is not an error.
    claimReply = {route:'page',help:'none',picks:[],points:[]}
    assert.deepEqual(await ask('Where is that button?'),{route:'page',help:'use'})
    calls = 0
    assert.deepEqual(await ask('my lips are swelling'),{route:'urgent'})
    assert.deepEqual(await ask('which cream is safe for my baby'),{route:'personal'})
    assert.deepEqual(await ask('x'.repeat(401)),{error:'long'})
    assert.deepEqual(await off.post('/api/ask',{question:'dandruff'}),{error:'setup'})
    assert.equal(calls,0)
    // Without AI
    const {answerFinder,asksAboutOne} = require('./assistant/find.js'), {notes} = require('./assistant/notes.json')
    const finder = answerFinder(require('./cards-data.cjs')('./claim/').cards,notes)
    for (const [text,id] of [['mere baal safed ho rahe hain','N19'],['कम उम्र में सफेद बाल','N19'],['how do I remove lice','N17'],['rusi kaise hataye','N18'],['itchy scalp','N16'],['dry frizzy hair','N14'],['do white patches spread by touch','C45'],['does onion juice regrow hair','C16'],['can water resistant sunscreen survive a pool','W1'],['do I need sunscreen every day','N22'],['sunscreen in winter','N22'],['kya sunscreen roz lagana chahiye','N22'],['सर्दियों में सनस्क्रीन','N22'],['Do I need sunscreen on a cloudy day?','C6'],['which sunscreen should I choose','N3'],['how often should I reapply sunscreen','N3'],['what is the capital of France',undefined],['skin',undefined]]) assert.equal(finder(text)[0],id,text)
    assert(!asksAboutOne('how often should I shampoo') && asksAboutOne('cream for my baby') && asksAboutOne('is it safe for me'))

    // Warning words in a reason never reach the AI
    calls = 0
    for (const [said,route] of [["I can't breathe",'urgent'],['jalan ho rahi hai','reaction'],['my doctor prescribed it','medicine']]) assert.deepEqual(await post('/api/reason',{steps,said}),{route})
    assert.equal(calls,0)

    // Errors keep their kind, from both parts
    assert.deepEqual(await post('/api/reason',{steps,said:' '}),{error:'empty'})
    assert.deepEqual(await post('/api/reason',{steps:[],said:'x'}),{error:'routine'})
    assert.deepEqual(await post('/api/match',{post:'x'.repeat(2001)}),{error:'long'})
    for (const [status,wait,error] of [[401,'','setup'],[429,'20','busy'],[429,'5400','daily'],[400,'','output']]) {
      reasonReply = {status,headers:wait ? {'retry-after':wait} : {}}
      assert.deepEqual(await post('/api/reason',{steps,said:'I forget it'}),{error})
    }
    // Without a key both say so
    assert.deepEqual(await off.post('/api/match',{post:POST}),{error:'setup'})
    assert.deepEqual(await off.post('/api/reason',{steps,said:'I forget it'}),{error:'setup'})

    // One limit for the whole run, and pictures do not use it
    claimReply = matched
    let last
    for (let i = 0; i < 101; i++) last = await post('/api/match',{post:POST})
    assert.deepEqual(last,{error:'limit'})
    assert.deepEqual(await post('/api/reason',{steps,said:'I forget it'}),{error:'limit'})
    texts.push('a','b')
    assert.equal((await post('/api/picture',{pictures:[PNG,PNG]})).text,'a')
  } finally {
    console.error = quiet
    server.close(); off.server.close()
  }
  console.log('PASS · one server for both AI parts: local-only access, claims, reasons, pictures, Boond, warning words, errors, no key, call limit, times')
}
main().catch(error => {console.error(error); process.exitCode = 1})
