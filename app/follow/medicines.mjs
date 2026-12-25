// A backstop in case the AI does not recognise a medicine. It cannot catch every one. A false alarm only means "Ask first".
// Compiled on 25 December 2026. No doctor or pharmacist has checked it. Sources are in docs/live-ai.md.
const start = '(?<![\\p{L}\\p{M}\\p{N}])', end = '(?![\\p{L}\\p{M}\\p{N}])';

// Ingredients and drug classes. Parts of words are used where a whole drug family shares them: "metasone" and
// "methasone" cover mometasone and betamethasone, "conazole" covers luliconazole and ketoconazole.
const INGREDIENTS = new RegExp([
  'steroid','met(?:h)?asone','cortisone','prednis','prednicarbate','clobetas','halobetasol','desonide','fluocino','fluticasone','diflorasone','triamcinolone','halcinonide',
  'tretinoin','adapalene','tazarotene','trifarotene','acitretin','hydroquinone',
  // Not a bare "azole": climbazole is in ordinary dandruff shampoos.
  'conazole','trimazole','fonazole','tolnaftate','nystatin','terbinafine','butenafine','amorolfine','ciclopirox','griseofulvin','clioquinol',
  'antibiotic','m[yi]cin','oxacin','cycline','mupirocin','fusidic','fusidate','framycetin','polymyxin','bacitracin','sulfadiazine','sulphadiazine','metronidazole','dapsone','acyclovir','aciclovir',
  'crolimus','calcipotri','imiquimod','crisaborole','permethrin','ivermectin','crotamiton','dithranol','methoxsalen','trioxsalen','eflornithine','cyclosporin','ciclosporin','azathioprine',
  'coal ?tar(?! (?:dye|colou?r))','podophyllotoxin','methotrexate','minoxidil',
  // Not a bare "benzoyl", which is also inside the names of common sunscreen filters.
  start+'benzoyl'+end+'(?! \\p{L}*ate)',
  'स्टेर[ॉोा]?[यइ]ड','एंटीबायोटिक'
].join('|'),'giu');

// Brands sold in India whose ingredients are on the list above.
const BRANDS = new RegExp(start+'(?:'+[
  // With a steroid, often with an antifungal or antibiotic
  'betnovate','betnederm','panderm','quadriderm','fourderm','lobate','tenovate','cosvate','clobetamil','zincoderm','topisal','dipsalic','diprovate','lotriderm','candid[ -]?b','momate','elocon','eumosone','flutivate',
  // Skin lightening creams with hydroquinone, tretinoin and a steroid
  'skinlite','melacare','skinshine','melalite','cosmelite','lomela','melabest','melamet','elosone','no scars cream',
  // Acne
  'retino[ -]?a','retin-a','a-ret','adaferin','epiduo','deriva','faceclin','clindac','acnovate','persol','benzac','aziderm','ezanic',
  // Fungal and bacterial infection, eczema
  'candid(?: 1%?)? (?:cream|powder|lotion|gel)','onabet','terbicip','luli(?:fin|can|z|bet|tec|act|derm|con)','t[ -]?bact','mupicip','fucidin','soframycin','neosporin','tacroz','tacrotor','talimus',
  'बेटनोवेट','पैंडर्म','पैनडर्म','पैन्डर्म','पेनडर्म'
].join('|')+')'+end,'iu');

const PRESCRIPTION = /(?<!non[- ]?|\bno )prescription|schedule h1?\b|\brx\b/i;

// These acids are also in ordinary cosmetics, so only a medicine's strength counts.
const STRENGTHS = [{name:'salicylic acid',from:3},{name:'azelaic acid',from:10}];
function strong(text) {
  return STRENGTHS.some(({name,from}) => {
    const amount = '(\\d+(?:\\.\\d+)?) ?%(?: ?\\(?w ?/ ?w\\)?)?';
    const found = [...text.matchAll(new RegExp(`${amount} ?${name}|${name}[ :(-]{0,3}${amount}`,'gi'))];
    return found.some(match => Number(match[1] ?? match[2]) >= from);
  });
}

// "Steroid free" and "free from parabens and hydroquinone" say that the medicine is absent.
function absent(text, from, to) {
  if (/^s?[ -]free(?!\p{L})/iu.test(text.slice(to))) return true;
  // A strength after the name means that it is in the product.
  if (/^[^,.;]{0,12}?\d ?%/u.test(text.slice(to))) return false;
  const before = text.slice(0,from).split(/[.;:\n।]/).pop();
  const said = [...before.matchAll(/(?<!\p{L})(?:free (?:from|of)|no|without|zero)(?!\p{L})/giu)].pop();
  // Anything the packet says it contains after that point is present again.
  return !!said && !/(?<!\p{L})(?:with|contains?|containing|has|plus|but)(?!\p{L})|\d ?%/iu.test(before.slice(said.index+said[0].length));
}

export function looksMedicinal(text) {
  text = String(text).normalize('NFC').replace(/\s+/g,' ');
  return BRANDS.test(text) || PRESCRIPTION.test(text) || strong(text)
    || [...text.matchAll(INGREDIENTS)].some(match => !absent(text,match.index,match.index+match[0].length));
}
