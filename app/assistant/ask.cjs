'use strict'
// Boond's live AI on this computer. What it asks and checks is in core.cjs.
const Groq = require('groq-sdk')
const {MODEL} = require('../claim/ai.cjs')
const core = require('./core.cjs')

const sendWith = client => async request => {
  try {return await client.chat.completions.create(request)} catch (error) {
    const code = error instanceof Groq.AuthenticationError || error instanceof Groq.PermissionDeniedError ? 'setup'
      : error instanceof Groq.RateLimitError ? core.limited(error.headers?.get?.('retry-after'))
      : error instanceof Groq.InternalServerError ? 'busy' : error instanceof Groq.APIConnectionError ? 'network' : 'output'
    throw core.problem(code,error)
  }
}
const askBoond = (client,question,before,lang,find) => core.askBoond({send:client && sendWith(client),model:MODEL,question,before,lang,find})
module.exports = {askBoond}
