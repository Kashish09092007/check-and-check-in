// Finds likely cards by shared words. No AI: the reader always picks the claim.
// Each line lists other words people use for the card, in English, Hinglish and Hindi.
const extraWords = {
  W1:'water resistant waterproof swimming swim pool sweat paani pani utarta पानी वॉटर रेज़िस्टेंट वाटरप्रूफ तैरना पसीना धुलता',
  C2:'spf 30 50 longer hours ghante timer burn dhoop der घंटे धूप देर',
  C3:'spf uv uva uvb broad spectrum label kinds tarah यूवी',
  C4:'once morning day sunset reapply again subah ek baar din ek layer सुबह एक बार दिन दोबारा',
  C5:'expiry expire expired old date bottle last year purana पुराना एक्सपायरी तारीख',
  C6:'cloud clouds cloudy rain rainy monsoon skip baadal badal baarish barish बादल बारिश मौसम',
  C7:'dark brown dusky black skin melanin sanwla sanwli saanvla kali सांवले सांवली काली गहरी त्वचा मेलानिन',
  C8:'hypoallergenic allergy allergic sensitive reaction एलर्जी हाइपोएलर्जेनिक',
  C9:'fairness whitening lightening cream prescription shop gora parchi bina फेयरनेस गोरा पर्ची क्रीम',
  C10:'natural organic herbal ayurvedic kitchen homemade side effect effects face pack harmless kudrati gharelu nuksan प्राकृतिक नेचुरल हर्बल आयुर्वेदिक घरेलू नुकसान',
  C11:'review reviews rating ratings stars comments influencer रिव्यू रेटिंग कमेंट',
  C12:'aloe vera aloevera harmless safe side effect reaction एलोवेरा नुकसान',
  C13:'aloe vera aloevera pimple pimples acne muhase muhaase एलोवेरा मुंहासे पिंपल',
  C14:'scrub scrubbing exfoliate rub coffee besan sugar pores pimple pimples acne ragdo ragdna स्क्रब बेसन कॉफी रगड़ मुंहासे पिंपल',
  C15:'dandruff oil oiling scalp hair tel rusi roosi डैंड्रफ रूसी तेल सिर',
  C16:'onion juice hair fall regrow growth bald baldness pyaz pyaaz baal प्याज रस बाल गंजापन',
  C17:'lemon turmeric dark spots spot tan pigmentation lighten brighten nimbu haldi daag नींबू हल्दी दाग धब्बे टैन',
  C18:'ringworm fungal fungus itch daad khujli steroid cream medical shop दाद खुजली फंगल स्टेरॉयड',
  C19:'steroid betnovate betamethasone clobetasol mometasone panderm face fair gora pimples स्टेरॉयड बेटनोवेट गोरा चेहरा',
  C20:'eczema contagious spread spreads touch catch failta chhune एक्ज़िमा छूने फैलता',
  C21:'dirt dirty wash washing face pimple pimples acne ganda gandagi गंदा गंदगी मुंहासे पिंपल चेहरा',
  C22:'oily food fried chocolate diet eat pimple pimples acne khana khane teekha tala खाना चॉकलेट तला मुंहासे पिंपल',
  C23:'sunscreen ageing aging wrinkles wrinkle sunburn jhurriyan jhurri झुर्रियां बुढ़ापा सनबर्न',
  C24:'sunscreen dark spots pigmentation melasma fade fading daag jhaiyan jhai झाइयां दाग धब्बे सनस्क्रीन',
  C25:'tan tanning suntan healthy damage टैन टैनिंग',
  C26:'moisturiser moisturizer damp wet bath shower geeli geela गीली मॉइस्चराइज़र नहाने',
  C27:'psoriasis contagious spread spreads touch chhune failta सोरायसिस छूने फैलता',
  C28:'fish milk vitiligo white patches machhli machli doodh safed daag मछली दूध सफेद दाग',
  C29:'hives urticaria pitti allergy food पित्ती एलर्जी खाना',
  C30:'scabies dirty bathe mites khujli स्केबीज़ खुजली गंदे',
  C31:'wart warts massa masse cut burn thread kaat मस्सा मस्से काट',
  C32:'prickly heat rash ghamori ghamoriyan cream ointment powder घमौरी घमौरियां',
  C33:'toothpaste colgate pimple pimples टूथपेस्ट कोलगेट मुंहासे पिंपल',
  C34:'mineral physical chemical zinc sunscreen मिनरल केमिकल सनस्क्रीन',
  C35:'pop popping squeeze squeezing pick zit zits pimple pimples pus phod phodna dabana फोड़ दबाना मुंहासे पिंपल',
  C36:'oily skin acne prone moisturiser moisturizer तैलीय ऑयली मॉइस्चराइज़र',
  C37:'homemade diy natural sunscreen coconut oil nariyal tel ghar नारियल तेल घर सनस्क्रीन',
  C38:'rice water hair growth grow chawal paani baal चावल पानी बाल',
  C39:'biotin tablets gummies supplement supplements hair nails naakhun बायोटिन गोली बाल नाखून',
  C40:'shave shaving razor thicker darker hair mote ghane रेज़र शेव बाल मोटे घने',
  C41:'burn burnt toothpaste colgate ghee butter ice jal jala jalne chhala जल जला जलने घी बर्फ टूथपेस्ट छाला',
  C42:'lice louse head dirty hygiene joon joo जूं जुएं गंदे बाल',
  C43:'kajal kohl surma eye eyes aankh aankhon काजल सुरमा आंख आंखों',
  C44:'black henna mehndi mehandi kali मेहंदी मेंहदी काली',
  C45:'vitiligo white patches leprosy safed daag spread touch failta chhune kodh सफेद दाग कोढ़ छूने फैलता',
  C46:'stretch mark marks almond badam olive cocoa butter vitamin oil pregnancy स्ट्रेच मार्क्स बादाम तेल',
  C47:'tea tree oil pimple pimples acne टी ट्री ऑयल मुंहासे पिंपल',
  C48:'glutathione drip drips injection injections fair glow gora ग्लूटाथियोन इंजेक्शन ड्रिप गोरा'
}
const skipWords = new Set(('a an the is are it its i you my your me we to of in on at and or so if for with not no do does dont never always just only be been can will that this than from by as have has any all '+
  'hai hain ho hota hoti hote ka ki ke ko se me mein mai par pe bhi hi toh to aur ya koi sab nahi nahin mat matlab lagao laga lagana lagane kya kar karo skin good use using works work works '+
  'है हैं हो होता होती होते का की के को से में पर भी ही तो और या कोई नहीं मत लगाओ लगाने लगाना क्या').split(' '))
const wordsOf = text => String(text).normalize('NFC').toLowerCase().replace(/ँ/g,'ं').replace(/़/g,'').replace(/[‘’'`´]/g,'')
  .replace(/ph(?=al|ail|ayl)/g,'f').split(/[^\p{L}\p{M}\p{N}]+/u).filter(w => w && !skipWords.has(w))

function searchIndex(cards) {
  const list = cards.map(card => ({id:card.id, words:new Set(wordsOf([extraWords[card.id],card.claim.en,card.claim.hi].join(' ')))}))
  const count = {}
  for (const {words} of list) for (const w of words) count[w] = (count[w] || 0)+1
  const worth = w => Math.log(1+list.length/count[w])
  return query => {
    const asked = [...new Set(wordsOf(query))]
    const scored = list.map(({id,words}) => {
      let score = 0
      for (const q of asked) {
        if (words.has(q)) score += worth(q)
        // "pimpl" while typing, or "sunscreens"
        else if (q.length > 3) {
          let best = 0
          for (const w of words) if (w.length > 3 && (w.startsWith(q) || q.startsWith(w))) best = Math.max(best,worth(w)*0.7)
          score += best
        }
      }
      return {id,score}
    }).filter(s => s.score > 0).sort((a,b) => b.score-a.score)
    return scored.filter(s => s.score >= scored[0].score*0.45).slice(0,6).map(s => s.id)
  }
}

// Questions about one person, a baby or a pregnancy get no card, as in the live version.
const personalPatterns = [
  /\b(?:should i|can i|which (?:cream|medicine)|what (?:should|can) i|safe for (?:me|my))\b/,
  /\b(?:my|our|meri|mera|mere) (?:\S+ ){0,4}?(?:baby|son|daughter|child|kid|bet[ai]|bacch[aei]|bachh[aei])\b/,
  /\bi(?: am|'m) (?:pregnant|breastfeeding)\b|\bmain pregnant\b/,
  /\bkya (?:lagau|lagaun|lagaoon|karu|karun|karoon|khau|khaun)\b/,
  /क्या (?:लगाऊ|करू|खाऊ)|मेर[ीेा] (?:\S+ ){0,4}?(?:बेटी|बेटा|बेटे|बच्च)|मैं (?:गर्भवती|प्रेगनेंट)/
]
const looksPersonal = text => personalPatterns.some(p => p.test(String(text).normalize('NFC').toLowerCase().replace(/[‘’`´]/g,"'").replace(/ँ/g,'ं').replace(/\u093c/g,'')))
if (typeof module !== 'undefined') module.exports = {searchIndex,looksPersonal,extraWords,wordsOf}
