// The card wording comes from the PC demo's own files, so the two versions say the same.
module.exports = src => {
  const {cards:all} = require(src+'cards.json'), w1 = require(src+'evidence.json'), {points} = require(src+'cards.json').w1
  const text = (v,p) => ({claim:v.claim, answer:v.answer, limit:v.limit, points:p || v.points})
  const both = (en,hi) => Object.fromEntries(['claim','answer','limit','points'].map(k => [k,{en:en[k],hi:hi[k]}]))
  const cards = [{id:'W1', verdict:w1.verdict, source:{title:'US FDA · Sunscreen: How to Help Protect Your Skin from the Sun',
      section:w1.source.section, url:w1.source.url, quote:w1.source.quote, asOf:w1.source.asOf},
      ...both(text(w1.variants.simple,points.en),text(w1.variants.hi,points.hi))},
    ...all.filter(c => c.status === 'internal-draft').map(c => ({id:c.id, verdict:c.verdict, source:c.source, ...both(text(c.variants.en),text(c.variants.hi))}))]
  return {cards, until:[require(src+'cards.json').previewUntil,w1.previewUntil].sort()[0]}
}
