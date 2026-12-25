// Fixed rules and fixed replies. The AI only sorts words into reasons; this file decides what the page may say.
// Both the local server and the page use this file. No professional has reviewed the replies.
import {looksUrgent} from './urgent.mjs';

export const TYPES = {cleanser:'Cleanser', moisturizer:'Moisturizer', sunscreen:'Sunscreen', treatment:'Serum or active', other:'Other product', medicine:'Medicine'};
export const TIMES = {morning:'Morning', evening:'Evening', both:'Morning and evening', unsure:'Not sure'};
export const REASONS = {
  noresult:'I see no change yet', improved:'My skin already looks better', forgot:'I forget', toomany:'Too many steps or too little time',
  unsure:'I am not sure when or in what order', cost:'It costs too much', unavailable:'I cannot find it near me', place:'It does not fit where I am now, such as a hostel or travel', feel:'I dislike how it feels, smells or looks',
  pack:'The pack is hard to use', conflict:'I was told two different things', other:'Something else'
};
// Backstops in case the AI misses something. A false alarm only sends the person to a professional.
const MEDICINE = /tretinoin|adapalene|hydroquinone|clindamycin|erythromycin|benzoyl|ketoconazole|clotrimazole|steroid|cortisone|betamethasone|mometasone|clobetasol|fluticasone|minoxidil|antibiotic|prescription|prescribed|\brx\b/i;
const REACTION = /\bburn(s|ed|ing|t)?\b|\bsting(s|ing)?\b|\bstung\b|\bitch|\brash(es)?\b|redness|(gone|went|turned|turns|goes|got) red|swell|swollen|blister|peeling|bleed|allerg|irritat|breakouts?|jal(an|ne|ta|ti|raha|rahi)\b|khujli|sujan|soojan|\blaal\b|(^|[^\u0900-\u0963])(जल(न|ता|ती|ने|\s?रह)|लाल(िमा|ी)?(?![\u0900-\u0963]))|खुजली|सूजन|छाले|एलर्जी/i;
const plain = text => String(text).normalize('NFC').replace(/[\u2018\u2019]/g,"'");
export const squash = text => plain(text).replace(/\s+/g,' ').trim().toLowerCase();
export const quoted = (part, whole) => squash(part).length > 1 && squash(whole).includes(squash(part));

export function validRoutine(steps) {
  return Array.isArray(steps) && steps.length > 0 && steps.length <= 8 && steps.every(step => step && typeof step.name === 'string' &&
    step.name.trim() && step.name.length <= 80 && Object.hasOwn(TYPES,step.type) && Object.hasOwn(TIMES,step.time));
}

export const isMedicine = step => step.type === 'medicine' || MEDICINE.test(plain(step.name));

// Safety comes first and does not depend on the AI. Returns a route, or null when a normal reply is allowed.
export function safety(steps, said) {
  const words = plain(said);
  if (looksUrgent(said)) return 'urgent';
  if (REACTION.test(words)) return 'reaction';
  if (MEDICINE.test(words)) return 'medicine';
  return null;
}

// Turns the AI's sorting into reasons a person can confirm. Anything without words to prove it is dropped.
export function sortReading(steps, said, read) {
  const own = safety(steps,said);
  if (own === 'urgent' || read.route === 'urgent') return {route:'urgent'};
  if (own === 'reaction' || read.route === 'reaction') return {route:'reaction'};
  if (own === 'medicine') return {route:'medicine'};
  if (read.sensitive) return {route:'sensitive'};
  const reasons = [];
  for (const item of read.route === 'reasons' ? read.reasons : []) {
    if (!quoted(item.quote,said) || item.step < 0 || item.step > steps.length) continue;
    if (reasons.some(old => old.step === item.step && old.reason === item.reason)) continue;
    reasons.push({step:item.step, reason:item.reason, quote:item.quote.trim()});
  }
  return reasons.length ? {route:'reasons', reasons:reasons.slice(0,3)} : {route:'unclear'};
}

// Reasons where the person may still manage part of the routine.
export const FITS = ['toomany','unavailable','place'];

// step is 0 for the whole routine, otherwise its number. goBack is false when the person is happy without it.
export function reply(steps, {step, reason}, goBack = true) {
  if (!validRoutine(steps) || !Number.isInteger(step) || step < 0 || step > steps.length || !Object.hasOwn(REASONS,reason)) return {route:'unclear'};
  if (step ? isMedicine(steps[step-1]) : steps.some(isMedicine)) return {route:'medicine'};
  return goBack ? {route:'reply', reason, step} : {route:'done'};
}

// The steps the person says they can still do. They choose; nothing is recommended. A medicine always stays in the list.
// Returns null when nothing was left out.
export function plan(steps, keep) {
  if (!validRoutine(steps)) return null;
  const kept = steps.map((_,i) => i+1).filter(n => keep.includes(n) || isMedicine(steps[n-1]));
  return kept.length === steps.length ? null : {route:'plan', keep:kept};
}

const planLines = (steps, lang) => steps.map((step,i) => `${i+1}. ${step.name.trim()} (${(lang === 'hi' ? TIMES_HI : TIMES)[step.time]})`).join('\n');
export const TIMES_HI = {morning:'सुबह', evening:'रात', both:'सुबह और रात', unsure:'पक्का नहीं'};

// Each entry: title, what to do now, message for an advisor. {p} is the product, {plan} is the routine as entered.
const TEXT = {
  en:{
    noresult:['Find out how long it should take','Check when you started, and look for a time on the packet. Do not use more, or add another product, to speed it up. Ask before you give up or start something new.','I have been using {p} and see no change yet. How long should I give it, and when should I stop?'],
    improved:['Ask if this step was meant to continue','Better-looking skin does not tell you whether the routine is finished. Ask before you stop or buy more.','My skin looks better now. Should I continue with {p}, use it less often, or stop?'],
    forgot:['Put it where you will see it','Keep it beside something you use at the same time, such as your toothbrush. If you miss a time, do not use extra to make up for it.','I often forget {p}. Is there a simpler way to fit it into my day?'],
    toomany:['Ask which step matters most','A shorter routine you can keep may suit you better than dropping everything. Your advisor can say which step to keep on a busy day.','I cannot manage every step on busy days. Which of these matter most?\n{plan}'],
    unsure:['This is the routine you entered','{plan}\n\nCheck it against your packet or advice note. If they do not settle it, ask.','I am not sure when to use {p}, or in what order. Can you check this?\n{plan}'],
    cost:['Use what you have, then ask for a cheaper option','If your pack is in date and suits you, there is no need to buy another yet. Ask about a smaller pack or a cheaper product before it runs out.','{p} costs too much for me. Is there a smaller pack or a cheaper product that would do the same job?'],
    unavailable:['Ask before you replace it','Do not guess from a similar-looking pack. If someone advised it, ask them which other products would do, and keep the names. If you chose it yourself, ask a pharmacist what to look for.','I cannot find {p} near me. Which other products would do the same job?'],
    place:['Keep what works where you are','Ask whether this can wait until you are back, or be done in a simpler way. You do not have to drop everything else.','I cannot use {p} where I am living or staying now. Can it wait, or is there a simpler way to do the same job?'],
    feel:['Say what feels wrong','Describe it: sticky, heavy, strong smell, white marks. That helps someone suggest a texture you will use, so the next pack is not wasted.','I do not like how {p} feels, smells or looks on my skin. Is there another texture that would do the same job?'],
    pack:['Ask for help with the pack','Ask the shop to show you how it opens, or whether it comes with a pump or an easier cap.','The pack of {p} is hard for me to use. Is there one that is easier to open or hold?'],
    conflict:['Ask one person to settle it','Show both instructions to the person who knows your skin best. This demo cannot choose between them.','I was told two different things about {p}. Which should I follow?'],
    other:['Ask a pharmacist or skin specialist','This demo has no reply for this reason, so it will not guess.','I am having trouble with {p}. Can you help me decide what to do?'],
    whole:'my skincare routine'
  },
  hi:{
    noresult:['पूछें कि असर दिखने में कितना समय लगता है','देखें कि आपने कब शुरू किया था और पैक पर कोई समय लिखा है या नहीं। जल्दी असर के लिए ज़्यादा न लगाएं और कोई नया प्रोडक्ट न जोड़ें। छोड़ने या कुछ नया शुरू करने से पहले पूछें।','मैं {p} इस्तेमाल कर रहा/रही हूं, पर अभी कोई फ़र्क नहीं दिखा। इसे कितना समय दूं, और कब बंद करूं?'],
    improved:['पूछें कि क्या इसे जारी रखना था','त्वचा बेहतर दिखने से यह पता नहीं चलता कि रूटीन पूरा हो गया। बंद करने या दोबारा खरीदने से पहले पूछें।','मेरी त्वचा अब बेहतर दिखती है। क्या {p} जारी रखूं, कम करूं, या बंद कर दूं?'],
    forgot:['इसे ऐसी जगह रखें जहां नज़र पड़े','इसे उस चीज़ के पास रखें जो आप उसी समय इस्तेमाल करते हैं, जैसे टूथब्रश। एक बार छूट जाए तो बाद में ज़्यादा न लगाएं।','मैं अक्सर {p} लगाना भूल जाता/जाती हूं। क्या इसे दिन में शामिल करने का कोई आसान तरीका है?'],
    toomany:['पूछें कि सबसे ज़रूरी स्टेप कौन सा है','सब कुछ छोड़ने से बेहतर शायद एक छोटा रूटीन हो जो आप निभा सकें। आपके सलाहकार बता सकते हैं कि व्यस्त दिन में कौन सा स्टेप रखें।','व्यस्त दिनों में मैं सारे स्टेप नहीं कर पाता/पाती। इनमें सबसे ज़रूरी कौन से हैं?\n{plan}'],
    unsure:['यह वही रूटीन है जो आपने लिखा','{plan}\n\nइसे पैक या सलाह वाले नोट से मिलाएं। फिर भी साफ़ न हो तो पूछें।','मुझे पक्का नहीं पता कि {p} कब और किस क्रम में लगाना है। क्या आप इसे देख सकते हैं?\n{plan}'],
    cost:['जो है उसे इस्तेमाल करें, फिर सस्ता विकल्प पूछें','पैक की तारीख ठीक है और वह आपको सूट करता है, तो अभी दूसरा खरीदने की ज़रूरत नहीं। खत्म होने से पहले छोटे पैक या सस्ते प्रोडक्ट के बारे में पूछें।','{p} मेरे लिए महंगा है। क्या कोई छोटा पैक या सस्ता प्रोडक्ट है जो यही काम करे?'],
    unavailable:['बदलने से पहले पूछें','मिलता-जुलता पैक देखकर अंदाज़ा न लगाएं। अगर किसी ने सलाह दी थी, तो उनसे पूछें कि और कौन से प्रोडक्ट चलेंगे, और नाम लिख लें। अगर आपने खुद चुना था, तो फ़ार्मासिस्ट से पूछें कि क्या देखना है।','मुझे आसपास {p} नहीं मिल रहा। यही काम करने वाले और कौन से प्रोडक्ट चलेंगे?'],
    place:['जहां हैं, वहां जो हो सके वह जारी रखें','पूछें कि क्या यह लौटने तक रुक सकता है, या किसी आसान तरीके से हो सकता है। बाकी सब छोड़ना ज़रूरी नहीं।','मैं अभी जहां रह रहा/रही हूं, वहां {p} इस्तेमाल नहीं हो पाता। क्या यह रुक सकता है, या यही काम करने का कोई आसान तरीका है?'],
    feel:['बताएं कि क्या अच्छा नहीं लगता','साफ़ बताएं: चिपचिपा, भारी, तेज़ खुशबू, सफ़ेद निशान। इससे ऐसा प्रोडक्ट चुनना आसान होगा जो आप सच में लगाएं, और अगला पैक बेकार न जाए।','मुझे त्वचा पर {p} का एहसास, खुशबू या रंग पसंद नहीं। क्या यही काम करने वाला कोई दूसरा टेक्सचर है?'],
    pack:['पैक के लिए मदद मांगें','दुकान पर पूछें कि यह कैसे खुलता है, या क्या यह पंप या आसान ढक्कन के साथ आता है।','{p} का पैक इस्तेमाल करना मेरे लिए मुश्किल है। क्या कोई ऐसा पैक है जिसे खोलना या पकड़ना आसान हो?'],
    conflict:['एक ही व्यक्ति से तय करवाएं','दोनों सलाह उस व्यक्ति को दिखाएं जो आपकी त्वचा को सबसे अच्छी तरह जानता है। यह डेमो दोनों में से चुन नहीं सकता।','मुझे {p} के बारे में दो अलग बातें बताई गईं। किसे मानूं?'],
    other:['फ़ार्मासिस्ट या त्वचा विशेषज्ञ से पूछें','इस वजह के लिए डेमो में कोई जवाब नहीं है, इसलिए यह अंदाज़ा नहीं लगाएगा।','मुझे {p} में दिक्कत आ रही है। क्या आप तय करने में मदद कर सकते हैं?'],
    whole:'अपना स्किनकेयर रूटीन'
  }
};
// Shown instead of any tip.
const STOP = {
  en:{
    urgent:['Get help now','Call 112 or go to the nearest hospital. This demo cannot tell how serious it is.'],
    reaction:['Do not push through this','Trouble breathing, speaking or seeing, a swollen face or throat, eyes that will not open, chest pain, feeling faint, or skin coming off? Call 112 now.\n\nIf not, check the warning on the packet, and speak to a pharmacist or dermatologist before you use it again. This demo cannot tell what caused it, so it gives no routine tips.'],
    medicine:['Ask the doctor or pharmacist who gave it','This involves a medicine. Do not stop, change or replace it because of this demo.'],
    sensitive:['Ask a doctor or pharmacist first','You mentioned pregnancy, breastfeeding, a child or a recent procedure. This demo gives no tips for that.'],
    done:['You do not have to go back','Stopping something does not mean you must restart it. If a doctor, pharmacist or skin specialist advised it, ask them before you stop for good. Also ask someone if your skin gets worse.'],
    unclear:['We could not sort this','Pick the closest reason yourself, or say a little more.']
  },
  hi:{
    urgent:['अभी मदद लें','112 पर कॉल करें या सबसे पास के अस्पताल जाएं। यह डेमो नहीं बता सकता कि यह कितना गंभीर है।'],
    reaction:['इसे सहते हुए जारी न रखें','सांस लेने, बोलने या देखने में दिक्कत, चेहरे या गले में सूजन, आंखें न खुलना, सीने में दर्द, चक्कर या बेहोशी, या त्वचा उतरना? अभी 112 पर कॉल करें।\n\nअगर ऐसा नहीं है, तो पैक पर लिखी चेतावनी देखें, और दोबारा लगाने से पहले फ़ार्मासिस्ट या त्वचा विशेषज्ञ से बात करें। यह डेमो नहीं बता सकता कि ऐसा क्यों हुआ, इसलिए कोई टिप नहीं देता।'],
    medicine:['जिस डॉक्टर या फ़ार्मासिस्ट ने दी, उनसे पूछें','इसमें दवा शामिल है। इस डेमो की वजह से उसे बंद न करें, न बदलें।'],
    sensitive:['पहले डॉक्टर या फ़ार्मासिस्ट से पूछें','आपने गर्भावस्था, स्तनपान, बच्चे या हाल की किसी प्रक्रिया का ज़िक्र किया। इसके लिए यह डेमो कोई टिप नहीं देता।'],
    done:['दोबारा शुरू करना ज़रूरी नहीं','कुछ छोड़ने का मतलब यह नहीं कि उसे फिर शुरू करना ही है। अगर डॉक्टर, फ़ार्मासिस्ट या त्वचा विशेषज्ञ ने सलाह दी थी, तो पूरी तरह बंद करने से पहले उनसे पूछें। त्वचा खराब होने लगे, तब भी किसी से पूछें।'],
    unclear:['हम इसे समझ नहीं पाए','सबसे नज़दीकी वजह खुद चुनें, या थोड़ा और बताएं।']
  }
};
const PLAN = {
  en:{title:'Your routine for now', note:'You chose these steps. Nobody has checked that they are enough.', medicine:'A medicine stays in the list. Ask the person who gave it before you skip it.',
    message:'For now I can only do these steps. Is that enough, or should I change something?', none:'You said no step works right now. Ask which one to start with.', ask:'I cannot do any of my routine right now. Which one step should I start with?'},
  hi:{title:'अभी के लिए आपका रूटीन', note:'ये स्टेप आपने चुने हैं। किसी ने जांचा नहीं है कि ये काफ़ी हैं।', medicine:'दवा सूची में रहेगी। उसे छोड़ने से पहले जिसने दी, उनसे पूछें।',
    message:'अभी मैं सिर्फ़ ये स्टेप कर सकता/सकती हूं। क्या इतना काफ़ी है, या कुछ बदलूं?', none:'आपने कहा कि अभी कोई स्टेप नहीं हो पाएगा। पूछें कि किससे शुरू करें।', ask:'अभी मैं अपने रूटीन का कोई स्टेप नहीं कर पा रहा/रही। किस एक स्टेप से शुरू करूं?'}
};
export function wording(steps, answer, lang = 'en') {
  lang = lang === 'hi' ? 'hi' : 'en';
  if (answer.route === 'plan') {
    const say = PLAN[lang], kept = answer.keep.map(n => steps[n-1]), lines = planLines(kept,lang);
    if (!kept.length) return {title:say.title, now:say.none, message:say.ask};
    return {title:say.title, now:lines+'\n\n'+say.note+(kept.some(isMedicine) ? ' '+say.medicine : ''), message:say.message+'\n'+lines};
  }
  if (answer.route !== 'reply') {
    const [title,now] = STOP[lang][Object.hasOwn(STOP.en,answer.route) ? answer.route : 'unclear'];
    return {title, now, message:''};
  }
  const name = answer.step ? '"'+steps[answer.step-1].name.trim()+'"' : TEXT[lang].whole;
  // Function replacements keep a "$" in a product name from being read as a pattern.
  const put = text => text.replace(/\{p\}/g,() => name).replace(/\{plan\}/g,() => planLines(steps,lang));
  const [title,now,message] = TEXT[lang][answer.reason].map(put);
  return {title, now, message:message[0].toUpperCase()+message.slice(1)};
}

// The brand view holds a product type and a reason, never the person's words or product.
export const MIN_GROUP = 20;
export function brandView(counts, type) {
  const rows = Object.entries(counts[type] || {}).filter(([,n]) => n > 0).sort((a,b) => b[1]-a[1]);
  const shown = rows.filter(([,n]) => n >= MIN_GROUP);
  // The total covers shown groups only, so the size of a hidden one cannot be worked out.
  return {total:shown.reduce((sum,[,n]) => sum+n,0), rows:shown, hidden:shown.length < rows.length};
}
