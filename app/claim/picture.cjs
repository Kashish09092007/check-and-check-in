'use strict'
// Reads the text in a screenshot on this computer. The picture is not sent
// anywhere or saved. The reader checks the text before anything else happens.
const fs = require('node:fs')
const path = require('node:path')
const LANGS = ['eng','hin']
const MIN_SURE = 60 // Out of 100. Lines made mostly of less sure words are usually icons or photos.

// The language files come with npm install, so nothing is downloaded here. The
// reader software wants them in one folder.
function languageFolder() {
  const folder = path.join(__dirname,'node_modules','.cache','picture-languages')
  fs.mkdirSync(folder,{recursive:true})
  for (const code of LANGS) {
    const from = path.dirname(require.resolve('@tesseract.js-data/'+code+'/package.json'))
    fs.copyFileSync(path.join(from,'4.0.0_best_int',code+'.traineddata.gz'),path.join(folder,code+'.traineddata.gz'))
  }
  return folder
}

// PNG, JPEG or WebP, checked by content and not by file name.
function isPicture(bytes) {
  const hex = bytes.subarray(0,4).toString('hex')
  return hex === '89504e47' || hex.startsWith('ffd8ff') || (hex === '52494646' && bytes.toString('latin1',8,12) === 'WEBP')
}

let ready = null
function reader() {
  if (!ready) {
    ready = (async () => require('tesseract.js').createWorker(LANGS,1,{langPath:languageFolder(),cacheMethod:'none',errorHandler() {}}))()
    ready.catch(() => {ready = null})
  }
  return ready
}

// Whole lines are kept or left out. Dropping single words could lose a “not”.
function tidy(blocks) {
  const lines = (blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines)
  return lines.map(line => line.words.filter(w => /[\p{L}\p{N}]/u.test(w.text)))
    .filter(words => words.length && words.filter(w => w.confidence >= MIN_SURE).length > words.length/2)
    .map(words => words.map(w => w.text).join(' ')).filter(text => /\p{L}{2}/u.test(text)).join('\n').trim()
}

async function readPicture(bytes) {
  const worker = await reader()
  const {data} = await worker.recognize(bytes,{},{blocks:true,text:false})
  return tidy(data.blocks)
}

module.exports = {isPicture, readPicture, tidy}
