// Spots likely emergencies by their wording, without the AI or the internet.
// All three demos (claim-to-evidence, routine-passport, barrier-aware-routine) use this same list: keep the copies
// the same except for the last line. It runs before any text is sent. It cannot catch every case, and a false alarm
// is possible. The wordings are a draft. A fluent Hindi speaker on the team checked sample phrases on 25 December 2026,
// not the whole list. No health professional has checked it.
const {urgentPatterns,eyePatterns} = (() => {
  const start = '(?<![\\p{L}\\p{M}\\p{N}])'
  const end = '(?![\\p{L}\\p{M}\\p{N}])'
  const near = '[^.!?।\\n]{0,40}?'
  const word = (text,flags = 'u') => new RegExp(start+'(?:'+text+')'+end,flags)
  const either = (a,b) => word(`(?:${a})${near}${start}(?:${b})|(?:${b})${near}${start}(?:${a})`)
  // "My skin can't breathe" is about pores, not breathing.
  const notSkin = '(?<!(?:skin|pores?|face|twacha|chehr[ae]|त्वचा|स्किन|चेहर[ाे])[^.!?।,\\n]{0,15})'
  const no = '(?:nahi+n?|nahee|nhi|nai|नहीं|नही)'
  const hard = 'dikk?at|takl?[ei]+f|problem|pareshani|mushkil|दिक्कत|तकलीफ|परेशानी|मुश्किल|समस्या'
  // Not "sans fragrance". Not suji (semolina) or soojh (an idea).
  const breath = 'saa+n+s|sans(?= (?:l[ei]|la|na|nhi|me|ph|ful|ruk|atak|bhi|hi) ?)|saas(?= (?:na|nhi|lene|phool|ruk|ghut))|सांस'
  const swollen = '(?<!no |reduces (?:face |facial )?)swell\\p{L}*|swollen|(?:soo?j|suj)(?!h|i(?! h[ua]i))\\p{L}*|सूज[\\p{L}\\p{M}]*'
  const product = 'sunscreen|cream|lotion|serum|face ?wash|cleanser|shampoo|perfume|nail polish|remover|bleach|acid|chemical|toner|peel'
  // A product in the eye. The claim checker also shows the advice to rinse it.
  const eyeProduct = product+'|sun ?block|conditioner|soap|body ?wash|mask|moisturi[sz]er|gel|oil|hair (?:dye|colou?r)|dye|cleaner|glue|alcohol|sanitizer|toothpaste|lemon(?: juice)?|nimbu|haldi|turmeric|pyaa?z|onion(?: juice)?|tel|sabun|te[jz]aa?b|क्रीम|लोशन|सीरम|सनस्क्रीन|शैंपू|शैम्पू|साबुन|जेल|तेल|केमिकल|एसिड|तेजाब|ब्लीच|हेयर डाई|फेस ?वॉश|फेस ?पैक|मास्क|नींबू|हल्दी|प्याज'
  const whose = '(?:my|his|her|their|the|your|one|both)(?: (?:left|right))?'
  const notCare = '(?! (?:cream|gel|serum|area|care|routine|mask|patch|patches|contour|corner))'
  const wentIn = '(?:got|gotten|went|gone|splashed|spilled|spilt|squirted|dripped|dropped|fell|flew|rubbed|sprayed|poured|put|touched)'
  const eyeHindi = '(?:aa?nkh\\p{L}*|आंख[\\p{L}\\p{M}]*) (?:mein|me|mai|में|मे)'
  const wentHindi = '(?:chal[aie]|gir|ghus|pad|lag|चल[ाीे]|गिर|घुस|पड़?|लग) (?:ga[iy]\\p{L}*|ग[\\p{L}\\p{M}]*)'
  const eyePatterns = [
    word(`(?:${eyeProduct})(?: (?!never |not )\\p{L}+){0,2}? ${wentIn}${near} in(?:to)? (?:${whose} )?eyes?${notCare}`),
    word(`(?<!(?:never|not|n't) (?:\\p{L}+ )?)${wentIn}${near}${start}(?:${eyeProduct})(?: \\p{L}+){0,2}? in(?:to)? (?:${whose} )?eyes?${notCare}`),
    word(`(?:${eyeProduct})(?: \\p{L}+){0,2}? touched ${whose} eyes?${notCare}`),
    word(`(?:${eyeProduct}) in(?:to)? eyes?${notCare}`),
    word('(?:chemical|acid|bleach|cleaner|face ?wash|hair dye|peel)[^.!?।\\n]{0,40}? in(?:to)? (?:my|his|her|their|the|your|one|both)(?: \\p{L}+)? eyes?'+notCare),
    word(`(?:${eyeProduct})${near}${start}${eyeHindi} (?:[\\p{L}\\p{M}]+ ){0,4}${wentHindi}`),
    word(`${eyeHindi} (?:[\\p{L}\\p{M}]+ ){0,3}(?:${eyeProduct}) (?:[\\p{L}\\p{M}]+ ){0,3}${wentHindi}`)
  ]
  // "Koi farak nahi dikh raha" means the product shows no result, not lost sight.
  const notResult = '(?<!(?:fa?ra?k|asar|change|result|difference|फर्क|असर|बदलाव) (?:[\\p{L}\\p{M}]+ )?)'
  const urgentPatterns = [
    ...eyePatterns,
    // Breathing
    word(`${notSkin}(?:can'?t|can ?not|could ?n'?t|could not|unable to|not able to|struggling to|hard to|difficult to|barely) (?:\\p{L}+ )?breathe?`),
    word("(?:trouble|difficulty|problems?|hard time|struggling)(?: with| in| for)? (?:breathing|breath)|(?:short|shortness) of breath|breathless\\p{L}*|gasping|wheez\\p{L}*|anaphyla\\p{L}*"),
    word(`${notSkin}(?:breathing (?:trouble|problems?|difficulty|difficulties|${no})|(?:not|stopped) breathing)`),
    word("(?:i am|i'm|he is|he's|she is|she's|started) choking(?! (?:my|the|your))|chok(?:ed|ing) on"),
    word(`${notSkin}(?:${breath})${near}${start}(?:${no}|${hard}|ruk\\p{L}*|ghut\\p{L}*|phool\\p{L}*|atak\\p{L}*|रुक[\\p{L}\\p{M}]*|घुट[\\p{L}\\p{M}]*|फूल[\\p{L}\\p{M}]*|अटक[\\p{L}\\p{M}]*)`),
    word('d[au]m ghut\\p{L}*|दम घुट[\\p{L}\\p{M}]*'),
    // Swallowing. "Hard to swallow" is also said of prices and pills.
    word("(?:can'?t|can ?not|trouble|difficulty|unable to|struggling to|(?<!(?:price|cost|pills?|tablets?|capsules?|truth)[^.!?\\n]{0,15})hard to) swallow(?:ing)?"),
    /(?<!\p{L})(?:nigal|nigla)\p{L}* .{0,12}(?:nahi|nahin|dikkat|takleef|pareshani)|निगल\S* .{0,12}(?:नहीं|दिक्कत|तकलीफ|परेशानी)/u,
    // Swelling of the face, mouth or throat
    either('throat|tongue|lips?|mouth|face|airway|gal[ae]|hon?th|hon?ton|jee?bh|zu?baan|mu+n?h|chehr[ae]|गला|गले|होंठ[\\p{L}\\p{M}]*|होठ[\\p{L}\\p{M}]*|जीभ|मुंह|चेहर[ाे]',
      swollen),
    word("(?:face|lips?|tongue|eyes?|eyelids?)[^.!?\\n]{0,15}(?:(?<!no |reduces (?:face |facial )?)swell(?:ed|ing)|swollen|puffed|(?<!less )puffy)|(?:swelling|swollen)[^.!?\\n]{0,12} (?:eyes?|eyelids?)"),
    word('(?:chehr[ae]|mu+n?h|hon?th|aa?nkh(?:e|en|ein)?|zu?baan|jee?bh) (?:\\p{L}+ ){0,2}(?:(?:phoo?l|phul) (?:ga|gy|ra)\\p{L}*|(?:soo?j|suj) (?:ga|gy|ra)\\p{L}*)'),
    word('(?:चेहर[ाे]|मुंह|होंठ|आंख(?:ें)?|जीभ) (?:[\\p{L}\\p{M}]+ ){0,2}(?:फूल|सूज) (?:ग|रह)[\\p{L}\\p{M}]*'),
    // "Gale par" is on the neck, as in "gale par lagana band kar diya".
    word(`throat${near}${start}(?:clos(?:ed|ing|es)|tight\\p{L}*|block\\p{L}*)|(?:tight\\p{L}*|closing|blocked)[^.!?\\n]{0,12} throat|gal[ae] (?!par |pe |pr )[^.!?\\n]{0,12}?(?:band|ghut\\p{L}*|jakad\\p{L}*|tight)|(?:गला|गले) (?!पर |पे )[^.!?।\\n]{0,12}?(?:बंद|घुट|जकड|टाइट)[\\p{L}\\p{M}]*`),
    // Chest pain, a racing heart, trouble speaking
    /chest(?! (?:acne|pimples?|hair|area|of)).{0,15}(?:pain|hurt|tight|heav|pressure)|pain.{0,12} chest(?! (?:acne|pimples?|hair))|heart (?:is |was |started |keeps )?(?:racing|pounding)|palpitation/u,
    /(?<!\p{L})(?:seene|sine|chhati|chati) .{0,12}(?:dard|jakad|bhari)|(?:सीने|छाती) ?.{0,12}(?:दर्द|जकड|भारी)/u,
    /(?<!\p{L})dil .{0,10}(?:tez|zor).{0,8}dhadak|dhadkan .{0,8}(?:tez|badh)|दिल .{0,10}(?:तेज|जोर).{0,8}धडक|धडकन .{0,8}(?:तेज|बढ)/u,
    /(?:trouble|difficulty|hard to|hardly|barely|struggl\p{L}+ to) ?(?:speak|talk)(?! (?:about|to|highly|hindi|english))|can(?:'|no)?t (?:speak|talk) (?:properly|clearly)/u,
    /(?<!\p{L})bolne .{0,6}(?:dikkat|takleef|pareshani)|बोलने ?.{0,6}(?:दिक्कत|तकलीफ|परेशानी)/u,
    // Dizziness or a fall. "Chakkar" also means a trip or a muddle, and "chakkar aa gaya" is a joke about prices,
    // so those uses are left out.
    /(?<!\p{L})(?:dizzy|dizziness)(?!\p{L})|light-? ?headed|black(?:ed|ing) out/u,
    /(?<!(?<!\p{L})(?:price|daam|dam|kimat|keemat|qeemat|rate|bill|mrp) (?:dekh|sun)\p{L}* (?:kar |ke |hi )?(?:mujhe |mera |to |toh )?)(?<!\p{L})(?:cha(?:k|kk)ar (?:sa |se |jaisa |bhi )?(?:aa(?!(?:j|p|dh|s|m|khir)\p{L}*)|a ?(?:raha|rahe|gaya|gaye|gya)|kha ?(?:kar|ke)|mehsoos)|(?:sar|sir|ser) (?:ghoom|ghum|chakra)\p{L}*)/u,
    /(?<!(?:दाम|कीमत|रेट|बिल) (?:देख|सुन)\S* (?:कर |के |ही )?(?:मुझे |मेरा |तो )?)(?:चक्कर (?:सा |से |जैसा |भी )?(?:आ(?!ज|प|ध|स|म|ख)|खा ?(?:कर|के)|महसूस)|(?:सिर|सर) (?:घूम|चकरा))/u,
    /(?<!\p{L})(?:main|mai) (?:gir|behos) ?(?:gaya|gayi|gya|gyi|pada|padi)|(?<![\p{L}\p{M}])मैं गिर ?(?:गया|गई|गयी|पड)/u,
    // Eyes and sight
    word("(?<!(?:label|print|text|change|difference|results?)[^.!?\\n]{0,30})(?:can'?t|can ?not|could ?n'?t) see(?: anything| properly| clearly| at all| from| out|(?= *(?:[.!?,;\n]|$)))|(?:lost|losing) (?:my |his |her |their )?(?:vision|sight|eyesight)|gone blind|going blind|(?:vision|sight) (?:is |has )?(?:gone|lost|blurr\\p{L}*)|blurr(?:y|ed) (?:vision|sight)"),
    either('aa?nkh\\p{L}*|आंख[\\p{L}\\p{M}]*',`${notResult}(?:dikh\\p{L}*(?: \\p{L}+)? ${no}|${no} dikh\\p{L}*|दिख[\\p{L}\\p{M}]*(?: [\\p{L}\\p{M}]+)? ${no}|${no} दिख[\\p{L}\\p{M}]*)|dikhna band|दिखना बंद`),
    word(`(?:aa?nkh\\p{L}*|आंख[\\p{L}\\p{M}]*) (?:mein|me|mai|में|मे) (?:[\\p{L}\\p{M}]+ ){0,4}(?:chal[aie]|gir|ghus|pad|चल[ाीे]|गिर|घुस|पड़?) (?:ga[iy]\\p{L}*|ग[\\p{L}\\p{M}]*)`),
    /(?<!(?<!\p{L})(?:label|likha|likhai|print|pack)(?!\p{L}).{0,12})(?<!\p{L})dhun?dh?la .{0,8}(?:dikh|nazar)|aankhon ke (?:saamne|samne|aage) andhera/u,
    /(?<!(?:लेबल|लिखा|लिखावट|पैक).{0,12})धुंधला .{0,8}(?:दिख|नजर)|आंखों के (?:सामने|आगे) अंधेरा/u,
    /(?:can(?:'|no)?t|unable to) open (?:my|his|her|their|the) eyes?|eyes? (?:won't|will not|can(?:'|no)?t|not) open|aankh(?:ein|en) .{0,12}(?:khul.{0,8}nahi|nahi.{0,8}khul)|आंखें ?.{0,12}(?:खुल.{0,8}नहीं|नहीं.{0,8}खुल)/u,
    // Skin coming off. Not sunscreen "on my skin", and not dead skin after a scrub.
    /(?<!(?:on|from) (?:my |the )?|(?:dead|dry|old) )(?<!\p{L})skin (?:is |was |has |started )?(?:came|com(?:e|ing)|fell|fall(?:en|ing)) off/u,
    /(?<!(?:dead|dry|mari|hui) )(?<!\p{L})(?:skin|chamdi|twacha) (?:utar|udhad)|(?<!(?:डेड|मृत|रूखी|हुई) )(?:त्वचा|चमडी|स्किन) ?(?:उतर|उधड)/u,
    // Burns, poisoning, collapse and heavy bleeding. "The acid burns a little" is not a burn.
    word("(?:chemical|acid|severe|serious|(?:2nd|3rd|second|third)[ -]degree) burns?(?! (?:my|a little|a bit|slightly|when|so))|burn(?:t|ed) (?:by|with|from) (?:\\p{L}+ )?(?:acid|chemical|bleach)|acid attack"),
    word('te[jz]aa?b\\p{L}*|तेजाब'),
    word(`(?:swallowed|drank|drunk|drinking|ingested)${near}${start}(?:${product})|(?:baby|child|toddler|son|daughter|kid)(?: has| just)? (?:ate|eaten)${near}${start}(?:${product})`),
    word(`(?:${product}|क्रीम|लोशन|शैंपू|केमिकल|फेस ?वॉश)(?: \\p{L}+)? (?:pi|pee|nigal|kha|पी|निगल|खा) (?:li|ga|l)\\p{L}*|(?:क्रीम|लोशन|शैंपू|केमिकल|फेस ?वॉश) (?:पी|निगल|खा) (?:ल|ग)[\\p{L}\\p{M}]*`),
    word("overdosed?|poisoned|zeha?r (?:kha|pi)\\p{L}*|जहर"),
    word("passed out|faint(?:ed|ing)|feel(?:s|ing)? faint|unconscious|unresponsive|collapsed|seizures?|be+ho+sh\\p{L}*|बेहोश[\\p{L}\\p{M}]*"),
    word("(?:won'?t|will not|does ?n'?t|not|can'?t) stop bleeding|bleeding (?:heavily|badly|a lot|(?:won'?t|will not|does ?n'?t|is not|isn'?t) stop\\p{L}*)"),
    word(`(?:khoo?n|खून)${near}${start}(?:${no} (?:ruk|band|रुक|बंद)[\\p{L}\\p{M}]*|(?:band|बंद) ${no})`),
    // Self-harm. Not a shaving cut, and not killing germs ("ko marna").
    word("suicid\\p{L}*|kill(?:ing)? my ?self|end(?:ing)? my life|(?:want|going) to die|self[ -]harm\\p{L}*|(?:hurt|cut|harm)(?:ting|ing)? my ?self(?![^.!?\\n]{0,15}shav)|khud ?ku?sh?i|khud ?khushi|aa?tmaha?tya|(?<!ko )mar(?:na|ne) (?:chah|ka man)\\p{L}*|jeena nahi\\p{L}*|jaan de\\p{L}*|आत्महत्या|खुदकुशी|(?<!को )मरना चाह[\\p{L}\\p{M}]*|जीना नहीं|जान दे[\\p{L}\\p{M}]*")
  ]
  return {urgentPatterns,eyePatterns}
})()

const plainWords = text => String(text).normalize('NFC').toLowerCase().replace(/[‘’`´]/g,"'").replace(/ँ/g,'ं').replace(/़/g,'')
  .replace(/[^\S\n]+/g,' ')
const looksUrgent = text => urgentPatterns.some(pattern => pattern.test(plainWords(text)))
const productInEye = text => eyePatterns.some(pattern => pattern.test(plainWords(text)))
if (typeof module !== 'undefined') module.exports = {looksUrgent,productInEye}
