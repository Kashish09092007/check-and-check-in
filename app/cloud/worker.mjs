// The small server for Boond on the public website. It keeps the Groq key off the page and limits how often it is used.
// It saves no question. The key is the secret GROQ_API_KEY, which only the owner enters, in Cloudflare.
import {DurableObject} from 'cloudflare:workers'
import core from '../assistant/core.cjs'

const SITE = 'https://kashish09092007.github.io'
const DAILY = 40        // AI requests a day for everyone together. Groq's free limit is about 100, shared with the other demos.
const EACH = 10         // AI requests a day for one visitor.
const GAP = 3000        // Milliseconds between two requests of one visitor.
const MODEL = 'openai/gpt-oss-120b'
const CODES = ['empty','long','setup','busy','daily','network','output','expired']
const day = () => new Date(Date.now()+5.5*3600000).toISOString().slice(0,10) // The day in India.

// The word lists are slow the first time they run, and the free plan gives each request little computing time.
// Running them once here moves that work to the server's start.
for (const text of ['Mere baal bahut jhad rahe hain, kya karu?','मेरे चेहरे पर दाग हैं, कौन सी क्रीम लगाऊँ? '.repeat(4),'Is this sunscreen good for oily skin, and how often should I use it? '.repeat(4)]) core.warmUp(text)

// One counter for the whole site. Only the day and its total are stored. Visitors' addresses stay in memory and are dropped.
export class Counter extends DurableObject {
  visitors = {day:'',seen:new Map()}
  async take(who) {
    const today = day(), now = Date.now(), saved = await this.ctx.storage.get('count')
    const count = saved?.day === today ? saved.n : 0
    if (this.visitors.day !== today) this.visitors = {day:today,seen:new Map()}
    const mine = this.visitors.seen.get(who) || {n:0,at:0}
    if (count >= DAILY || mine.n >= EACH) return 'daily'
    if (now-mine.at < GAP) return 'busy'
    this.visitors.seen.set(who,{n:mine.n+1,at:now})
    await this.ctx.storage.put('count',{day:today,n:count+1})
    return ''
  }
}

const sendWith = env => async request => {
  let response
  try {
    response = await fetch(env.GROQ_URL || 'https://api.groq.com/openai/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(20000),
      headers:{authorization:'Bearer '+env.GROQ_API_KEY,'content-type':'application/json'},body:JSON.stringify(request)})
  } catch (error) {throw core.problem('network',error)}
  if (response.ok) return response.json()
  const {status} = response
  throw core.problem(status === 401 || status === 403 ? 'setup' : status === 429 ? core.limited(response.headers.get('retry-after')) : status >= 500 ? 'busy' : 'output',new Error('AI service replied '+status))
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin'), allowed = origin === SITE || (env.PREVIEW && origin === env.PREVIEW)
    const headers = {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',vary:'Origin',...(allowed ? {'access-control-allow-origin':origin} : {})}
    const json = (status,value) => new Response(JSON.stringify(value),{status,headers})
    // Stops other websites. Someone with their own tools can pretend, so the limits above matter more.
    if (!allowed) return json(403,{error:'output'})
    if (request.method === 'OPTIONS') return new Response(null,{status:204,headers:{...headers,'access-control-allow-methods':'POST','access-control-allow-headers':'content-type','access-control-max-age':'86400'}})
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/') return json(404,{error:'output'})
    try {
      const text = await request.text()
      if (text.length > 4000) throw core.problem('long')
      let body
      try {body = JSON.parse(text)} catch (error) {throw core.problem('output',error)}
      const counter = env.COUNTER.get(env.COUNTER.idFromName('all'))
      return json(200,await core.askBoond({send:env.GROQ_API_KEY ? sendWith(env) : null,model:MODEL,question:body?.question,before:body?.before,lang:body?.lang,
        allow:() => counter.take(request.headers.get('cf-connecting-ip') || 'unknown')}))
    } catch (error) {
      const code = CODES.includes(error.code) ? error.code : 'output'
      // The kind of failure only, never the question.
      console.error('Request failed ('+code+')',error.cause?.message || '')
      return json(code === 'long' || code === 'empty' ? 400 : 502,{error:code})
    }
  }
}
