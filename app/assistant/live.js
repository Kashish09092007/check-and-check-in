// Boond's live AI, in the PC version and, once switched on, on the public website. Never in the phone page. The server looks for sources, and the AI may only pick answers or restate a source.
async function askServer(body) {
  try {return await (await fetch(DATA.boond.ask,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})).json()}
  catch {return {error:'network'}}
}
askAI = async (text,before) => {
  const got = await askServer({question:text,before,lang}), at = lang
  const found = lookUp(text), w = () => B().live
  if (got.error) {
    const line = {setup:'off',network:'network',daily:'daily',limit:'daily'}[got.error] || 'busy'
    // Not read by the AI, so an emergency could have been missed.
    return {draw:() => [says(w()[line]),...found.draw(),says(w().emergency,'small')]}
  }
  if (got.route === 'urgent') return {draw:() => sayUrgent(text),mood:'serious'}
  if (got.route === 'personal') return {draw:() => [says(T().personal),goTo('no-card',B().find)],mood:'serious'}
  if (got.route === 'other') return {draw:() => [says(w().other)]}
  if (got.route === 'page' && Object.hasOwn(B().help,got.help)) return {draw:() => sayHelp(got.help)}
  const picks = got.picks || [], points = got.points || []
  if (!picks.length && !points.length) return {draw:nothingFor(text)}
  return {draw:() => {
    const out = points.map(p => {
      const box = node('div','','found'), text = says(p.text)
      text.lang = at; box.append(text)
      box.insertAdjacentHTML('beforeend',`<p lang="en" class="small">“${esc(p.quote)}”</p>`+link(p.source.url,p.source.publisher+' · '+p.source.title+(p.source.date ? ', '+p.source.date : '')+' ↗'))
      box.append(says(w().byAi,'small')); return box
    })
    return [...(picks.length ? [says(w().picked,'small')] : []),...sayPicks(picks),...out,...(onlyItch(text) ? [says(B().itch,'small')] : [])]
  }}
}
