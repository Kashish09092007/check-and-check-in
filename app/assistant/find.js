// How Boond finds an answer without AI, and which questions are about one person. Used by the page and by ask.cjs.
if (typeof module !== 'undefined') Object.assign(globalThis,require('../search.js'))
// Words that say how something is asked, not what it is about.
const fillerWords = new Set(('what which who whom when where why how many much often does did should would could may might am was were been get getting got rid remove stop help helps give tell show know want need lot lots very too more most less some '+
  'best good better bad right way ways thing things about there here they them he she his her like really also after before every time times day daily week weeks happen happens cause causes reason treatment treat cure vitamin capital use used '+
  'kaise kyu kyon kaun kab kahan kitna kitne kitni raha rahe rahi rahu hu hoon mujhe mera mere meri mujhko kare karna karne karte batao bataye chahiye sakta sakte sakti zyada bahut baar roz jata jati wala wale hatana hataye hataun hataaye ilaj upay '+
  'कैसे क्यों कौन कब कहां कितना कितने कितनी रहा रहे रही हूं मुझे मेरा मेरे मेरी करें करना करने करते बताओ बताएं चाहिए सकता सकते सकती ज्यादा बहुत बार रोज जाता जाती वाला हटाना हटाएं इलाज उपाय हों तब').split(' '))
// Too general to choose an answer by themselves.
const weakWords = new Set('hair hairs baal baalon bal skin twacha face chehra cream shop medical oil tel head sir scalp eye eyes white dark safed kali black home ghar coconut nariyal नारियल natural safe lagana rub बाल बालों त्वचा चेहरा चेहरे क्रीम तेल सिर सफेद काली घर'.split(' '))

function answerFinder(cards, notes) {
  const list = [...notes.map(n => [n.id,n.about]),...cards.map(c => [c.id,extraWords[c.id]])].map(([id,words]) => ({id,words:new Set(wordsOf(words))}))
  const count = {}
  for (const {words} of list) for (const w of words) count[w] = (count[w] || 0)+1
  const worth = w => Math.log(1+list.length/count[w])*(weakWords.has(w) ? 0.3 : 1)
  // The best answer first, then others that come close. Nothing when only general words match.
  return text => {
    // White hair means greying. White or dark patches do not.
    const said = String(text).replace(/(?:white|safed|सफ़?ेद) (?:hairs?|baal|bal|बाल)|(?:hairs?|baal|bal|बाल) .{0,8}(?:white|safed|सफ़?ेद)/iu,m => m+' greying')
      // "Every day" says nothing by itself, but with sunscreen it is a question of its own.
      .replace(/^(?=.*(?:sun ?screen|sun ?block|सनस्क्रीन))(?=.*(?:every ?day|daily|all year|year.round|\broz|har din|रोज|हर दिन))(?!.*(?:cloud|rain|ba+dal|ba+rish|बादल|बारिश)).*$/isu,m => m+' yearround')
    const asked = [...new Set(wordsOf(said))].filter(w => !fillerWords.has(w))
    const scored = list.map(({id,words}) => {
      let score = 0, clear = false
      for (const q of asked) {
        const near = words.has(q) ? [q] : q.length > 3 ? [...words].filter(w => w.length > 3 && (w.startsWith(q) || q.startsWith(w))) : []
        if (!near.length) continue
        score += Math.max(...near.map(worth))*(words.has(q) ? 1 : 0.7)
        if (near.some(w => !weakWords.has(w))) clear = true
      }
      return {id,score:clear ? score : 0}
    }).filter(s => s.score > 0).sort((a,b) => b.score-a.score)
    return scored.filter(s => s.score >= scored[0].score*0.6).slice(0,4).map(s => s.id)
  }
}

// "Should I wash my face twice?" is a general question put in the first person. A child, a pregnancy or
// "is it safe for me" is not.
const firstPerson = /\b(?:should|can|what (?:should|can)) i\b|\bkya (?:lagau|lagaun|lagaoon|karu|karun|karoon)\b|क्या (?:लगाऊ|करू)[\p{M}]*/gu
const oneChild = /pregnan|breast ?feed|newborn|infant|\b(?:my|our|meri|mera|mere) (?:baby|son|daughter|child|kid)|गर्भ|स्तनपान|शिशु/
const asksAboutOne = text => {
  const words = String(text).normalize('NFC').toLowerCase().replace(/[‘’`´]/g,"'").replace(/ँ/g,'ं').replace(/\u093c/g,'')
  return oneChild.test(words) || looksPersonal(words.replace(firstPerson,' '))
}
if (typeof module !== 'undefined') module.exports = {answerFinder,asksAboutOne}
