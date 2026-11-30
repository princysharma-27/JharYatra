// Travel Assistant: answers questions using the destinations in the database.
// If ANTHROPIC_API_KEY is set, it uses an LLM (REST API call). Otherwise it uses simple keyword rules.
const express = require('express');
const { body } = require('express-validator');
const { check, wrap } = require('../middleware/auth');
const router = express.Router();

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const CATEGORIES = { Waterfall: 'water', Wildlife: 'wild|safari|tiger', Hill: 'hill|trek|mountain', Heritage: 'temple|heritage|pilgrim', Culture: 'cultur|festival|tribal|art' };

// Is month number m inside a range like "Jul - Nov"?
function inSeason(range, m) {
  const [start, end] = range.toLowerCase().split('-').map(s => MONTHS.indexOf(s.trim().slice(0, 3)));
  return start <= end ? (m >= start && m <= end) : (m >= start || m <= end);
}

function ruleReply(message, list) {
  const text = message.toLowerCase();
  if (/^(hi|hello|hey|namaste)/.test(text))
    return 'Hello. I can suggest places by month ("places in December"), by type ("waterfalls"), by district ("Ranchi"), or plan a trip ("plan 3 days").';
  let result = list;
  const month = MONTHS.findIndex(m => new RegExp('\\b' + m).test(text));
  if (month >= 0) result = result.filter(d => inSeason(d.bestTime, month));
  for (const cat in CATEGORIES) if (new RegExp(CATEGORIES[cat]).test(text)) result = result.filter(d => d.category === cat);
  const district = list.find(d => text.includes(d.district.toLowerCase()));
  if (district) result = result.filter(d => d.district === district.district);

  const plan = text.match(/(\d+)\s*day/);
  if (result.length === list.length && !plan && !/best|suggest|recommend/.test(text))
    return 'Sorry, I did not understand. Try: "places in October", "wildlife", "Latehar" or "plan 3 days".';
  if (result.length === 0) return 'No destination matches that. Try a different month or category.';
  if (plan) return 'Suggested plan:\n' + result.slice(0, Number(plan[1])).map((d, i) => 'Day ' + (i + 1) + ': ' + d.name + ' (' + d.district + ')').join('\n');
  return 'You can visit:\n' + result.slice(0, 4).map(d => '- ' + d.name + ' (' + d.district + '), best time: ' + d.bestTime).join('\n');
}

async function aiReply(message, list) {
  const info = list.map(d => d.name + ' - ' + d.category + ', ' + d.district + ', best time ' + d.bestTime).join('\n');
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 300,
      system: 'You are a tourism guide for Jharkhand. Answer in under 100 words. Prefer these places:\n' + info,
      messages: [{ role: 'user', content: message }] })
  });
  const data = await response.json();
  return data.content[0].text;
}

router.post('/', body('message').trim().isLength({ min: 1, max: 300 }), check, wrap(async (req, res) => {
  const list = await req.app.locals.db.collection('destinations').find().toArray();
  let reply;
  try { reply = process.env.ANTHROPIC_API_KEY ? await aiReply(req.body.message, list) : ruleReply(req.body.message, list); }
  catch { reply = ruleReply(req.body.message, list); }      // fallback if the API fails
  res.json({ reply });
}));

module.exports = router;
