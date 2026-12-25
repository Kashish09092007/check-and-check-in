'use strict'
// Serves the combined demo to this computer only and keeps the API key out of the page.
// The AI work itself is in claim/ai.cjs and follow/ai.mjs, copied unchanged from the two separate demos.
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const {spawn} = require('node:child_process')
const envFile = path.join(__dirname,'.env')
if (fs.existsSync(envFile)) process.loadEnvFile(envFile) // Before ai.cjs, which reads the model name.
const Groq = require('groq-sdk')
const {isPicture, readPicture} = require('./claim/picture.cjs')
const {MODEL, LiveError, matchPost, suggest, checkExplanation} = require('./claim/ai.cjs')
const {askBoond} = require('./assistant/ask.cjs')
const follow = import('./follow/ai.mjs')

const MAX_BODY = 20000
const MAX_PICTURE = 30000000
const MAX_CALLS = 100 // Per run, so a stuck page cannot keep sending requests.
const CODES = ['empty','long','routine','setup','limit','busy','daily','network','output','expired','sources']
const POLICY = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

function readBody(req, most = MAX_BODY) {
  return new Promise((resolve,reject) => {
    const chunks = []
    let size = 0
    req.on('data',chunk => {size += chunk.length; if (size <= most) chunks.push(chunk)})
    req.on('end',() => {
      if (size > most) return reject(new LiveError('long'))
      try {resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))} catch (error) {reject(new LiveError('output',error))}
    })
    req.on('error',reject)
  })
}

// The page sends two copies of the same picture. The one with more clear text wins.
async function pictureText(pictures, read) {
  if (!Array.isArray(pictures) || !pictures.length || pictures.length > 2) throw new LiveError('output')
  const files = pictures.map(p => Buffer.from(typeof p === 'string' ? p : '','base64'))
  if (!files.every(isPicture)) throw new LiveError('output')
  const texts = []
  try {for (const file of files) texts.push(await read(file))} catch (error) {
    throw new LiveError(error.code === 'MODULE_NOT_FOUND' ? 'setup' : 'output',error)
  }
  const letters = text => (text.match(/\p{L}/gu) || []).length
  return {text:texts.reduce((best,text) => letters(text) > letters(best)*1.1 ? text : best)}
}

// clients.claim is a Groq client and clients.follow is {key, fetch}. Tests pass stand-ins for both.
function createServer(clients, read = readPicture, find) {
  let calls = 0
  const actions = {
    '/api/match': body => matchPost(clients.claim,body?.post),
    '/api/suggest': body => suggest(clients.claim,body?.post,body?.search,body?.lang),
    '/api/explain': body => checkExplanation(clients.claim,body?.card,body?.answer),
    '/api/ask': body => askBoond(clients.claim,body?.question,body?.before,body?.lang,find),
    '/api/reason': async body => (await follow).readReason(clients.follow,body?.steps,body?.said)
  }
  return http.createServer(async (req,res) => {
    const send = (status,type,body) => {
      res.writeHead(status,{'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':POLICY})
      res.end(body)
    }
    const json = (status,value) => send(status,'application/json; charset=utf-8',JSON.stringify(value))
    // Other websites open in the same browser must not be able to use the key.
    const port = req.socket.localPort
    if (!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)) return json(403,{error:'output'})
    if (req.method === 'GET' && req.url === '/') return send(200,'text/html; charset=utf-8',fs.readFileSync(path.join(__dirname,'index.html')))
    const known = req.url === '/api/picture' || Object.hasOwn(actions,req.url)
    if (!known || req.method !== 'POST') return json(404,{error:'output'})
    if (req.headers.origin !== 'http://'+req.headers.host || !/^application\/json\b/.test(req.headers['content-type'] || '')) return json(403,{error:'output'})
    try {
      // Pictures are read on this computer, so they use none of the AI requests.
      if (req.url === '/api/picture') return json(200,await pictureText((await readBody(req,MAX_PICTURE))?.pictures,read))
      const body = await readBody(req)
      if (calls >= MAX_CALLS) throw new LiveError('limit')
      calls++
      json(200,await actions[req.url](body))
    } catch (error) {
      const code = CODES.includes(error.code) ? error.code : 'output', asked = ['empty','long','routine'].includes(code)
      // API messages can repeat the person's words, so only the kind of error is logged.
      const cause = error.cause || error
      if (!asked) console.error('Request failed ('+code+'): '+(cause instanceof Groq.APIError ? cause.constructor.name+' '+(cause.status || '') : cause.detail || cause.name))
      json(asked ? 400 : 502,{error:code})
    }
  })
}

function makeClients() {
  const key = process.env.GROQ_API_KEY || ''
  return {claim:key ? new Groq({timeout:20000,maxRetries:0}) : null,follow:{key}}
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 8790, url = 'http://127.0.0.1:'+port, clients = makeClients(), server = createServer(clients)
  server.on('error',error => {
    console.error(error.code === 'EADDRINUSE' ? 'The demo is already running. Open '+url : error.message)
    process.exitCode = 1
  })
  server.listen(port,'127.0.0.1',() => {
    console.log('Check & Check-in is running at '+url)
    console.log(clients.claim ? 'Live AI is on, with '+MODEL+'.' : 'Live AI is off, because there is no key in .env. Everything else works. See README.md.')
    console.log('Close this window or press Ctrl+C to stop.')
    if (process.argv.includes('--open') && process.platform === 'win32') {
      const opener = spawn(process.env.ComSpec || 'cmd',['/c','start','',url],{stdio:'ignore',detached:true})
      opener.on('error',() => console.log('Open '+url+' in your browser.'))
      opener.unref()
    }
  })
}
module.exports = {createServer}
