'use strict'
// Finds passages for AI suggestions. Only these two US National Library of
// Medicine services are read automatically. Both are free and need no key:
// MedlinePlus health topics, and PubMed limited to the journals below. The journals
// in REVIEWS belong to dermatology societies and are used only for systematic reviews.
const topics = require('./topics.json')
const TOOL = 'skincare-education-demo'
const JOURNALS = {'Cochrane Database Syst Rev':'Cochrane review', 'Indian J Dermatol Venereol Leprol':'IJDVL, the IADVL journal'}
const REVIEWS = {'J Am Acad Dermatol':'Journal of the American Academy of Dermatology', 'Br J Dermatol':'British Journal of Dermatology',
  'J Eur Acad Dermatol Venereol':'Journal of the European Academy of Dermatology and Venereology', 'Int J Dermatol':'International Journal of Dermatology'}
// Other names that mean the same product. Keep them exact, because a near match
// would bring in evidence about something else.
const ALSO = {'aloe vera':['aloe'], 'vitamin c':['ascorbic acid'], niacinamide:['nicotinamide'], 'onion juice':['onion'], 'lemon juice':['lemon'],
  "fuller's earth":['multani mitti'], 'multani mitti':["fuller's earth"], sunscreen:['sunscreens'], moisturiser:['moisturizer','moisturisers','moisturizers','emollient','emollients'],
  moisturizer:['moisturiser','moisturisers','moisturizers','emollient','emollients'], 'steroid cream':['topical steroid','topical steroids','topical corticosteroid','topical corticosteroids']}
const names = item => [item,...(Object.hasOwn(ALSO,item) ? ALSO[item] : [])]
const MEDLINE = 'https://wsearch.nlm.nih.gov/ws/query'
const PUBMED = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/'
const KEEP = 12*60*60*1000 // NLM asks callers to reuse results for 12 to 24 hours.
const cache = new Map()

const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}
const decode = text => text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi,(all,hex,dec,name) => {
  const code = hex ? parseInt(hex,16) : dec ? Number(dec) : null
  if (code !== null) return code <= 0x10ffff ? String.fromCodePoint(code) : ' '
  return entities[name] ?? all
})
// List items and headings often have no full stop, so a dot keeps them apart.
const plain = html => decode(html.replace(/<\/(?:li|h\d)>/g,' · ').replace(/<\/(?:p|ul)>/g,' ').replace(/<[^>]+>/g,'')).replace(/\s+/g,' ').trim()

// Cuts at the end of a sentence so a quote cannot come from half of one.
function trim(text, limit) {
  if (text.length <= limit) return text
  const cut = text.slice(0,limit)
  const end = Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('? '))
  return end > 0 ? cut.slice(0,end+1) : ''
}

async function read(base, params) {
  const url = base+'?'+new URLSearchParams({...params,tool:TOOL})
  const kept = cache.get(url)
  if (kept && Date.now()-kept.at < KEEP) return kept.text
  const response = await fetch(url,{signal:AbortSignal.timeout(10000)})
  if (!response.ok) throw new Error('Source replied '+response.status)
  const text = await response.text()
  if (cache.size >= 200) cache.clear()
  cache.set(url,{at:Date.now(),text})
  return text
}

async function medline(term) {
  const xml = await read(MEDLINE,{db:'healthTopics',term,retmax:'5'})
  const found = Array.from(xml.matchAll(/<document\b[^>]*\burl="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g),([,url,body]) => {
    // The summary is HTML escaped inside XML, so it is decoded twice.
    const field = name => plain(decode(body.match(new RegExp('<content name="'+name+'">([\\s\\S]*?)</content>'))?.[1] || ''))
    return {publisher:'MedlinePlus, US National Library of Medicine',title:field('title'),url:decode(url),date:'',text:trim(field('FullSummary'),3000)}
  }).filter(p => p?.url.startsWith('https://medlineplus.gov/') && p.title && p.text)
  // The search also returns topics that only mention the words in passing.
  return found.filter(p => p.title.toLowerCase().includes(term)).slice(0,1)
}

// The problem has to be in the title, or the search finds reviews of unrelated ones.
async function pubmed(problems, item) {
  if (!problems.length) return []
  const any = (list,field) => list.map(name => `"${name}"[${field}]`).join(' OR ')
  const journals = `${any(Object.keys(JOURNALS),'ta')} OR (("systematic review"[pt] OR "meta-analysis"[pt]) AND (${any(Object.keys(REVIEWS),'ta')}))`
  const term = `(${any(problems,'ti')}) AND (${any(names(item),'tiab')}) AND (${journals}) AND hasabstract NOT ("retracted publication"[pt] OR "case reports"[pt])`
  const found = JSON.parse(await read(PUBMED+'esearch.fcgi',{db:'pubmed',term,retmode:'json',retmax:'4',sort:'relevance'}))
  const ids = (found.esearchresult?.idlist || []).filter(id => /^\d+$/.test(id))
  if (!ids.length) return []
  const xml = await read(PUBMED+'efetch.fcgi',{db:'pubmed',id:ids.join(','),retmode:'xml'})
  return Array.from(xml.matchAll(/<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/g),([,body]) => {
    if (/RefType="(?:UpdateIn|RetractionIn)"/.test(body)) return null // A newer version replaces it.
    const one = pattern => plain(body.match(pattern)?.[1] || '')
    const parts = Array.from(body.matchAll(/<AbstractText\b([^>]*)>([\s\S]*?)<\/AbstractText>/g),([,label,text]) => ({
      text:plain(text), first:/Label="[^"]*CONCLUSION/i.test(label)}))
    const title = one(/<ArticleTitle\b[^>]*>([\s\S]*?)<\/ArticleTitle>/)
    if (/^withdrawn/i.test(title)) return null
    const id = one(/<PMID\b[^>]*>(\d+)<\/PMID>/)
    const known = [/<ISOAbbreviation>([\s\S]*?)<\/ISOAbbreviation>/,/<MedlineTA>([\s\S]*?)<\/MedlineTA>/].map(p => one(p).replace(/\./g,''))
    const journal = known.map(name => JOURNALS[name] || (REVIEWS[name] && 'Systematic review, '+REVIEWS[name])).find(Boolean)
    const text = trim([...parts.filter(p => p.first),...parts.filter(p => !p.first)].map(p => p.text).join(' '),1500)
    return id && journal && text ? {publisher:journal,title,
      url:'https://pubmed.ncbi.nlm.nih.gov/'+id+'/',date:one(/<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/),text} : null
  }).filter(Boolean).slice(0,2)
}

// The topic is a name from topics.json, and item is one product or ingredient or ''.
async function findPassages({topic,item}) {
  const {medline:term,pubmed:problems} = topics[topic]
  // Without the product, these journals mostly return reviews of prescription medicines.
  const results = await Promise.allSettled([medline(term),...(item ? [pubmed(problems,item)] : [])])
  if (results.every(r => r.status === 'rejected')) throw results[0].reason
  return results.flatMap(r => r.status === 'fulfilled' ? r.value : [])
}

module.exports = {findPassages, names}
