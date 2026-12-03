// Travel Assistant: answers questions using the destinations in the database.
// If ANTHROPIC_API_KEY is set, it uses an LLM (REST API call). Otherwise it uses simple keyword rules.

const express = require('express');
const { body } = require('express-validator');
const { check, wrap } = require('../middleware/auth');
const router = express.Router();

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const CATEGORIES = {
  Waterfall: 'water|falls|waterfall|river|nature',
  Wildlife: 'wild|safari|tiger|animal|forest|elephant',
  Hill: 'hill|trek|mountain|peace|sunset|view',
  Heritage: 'temple|heritage|history|pilgrim|religious',
  Culture: 'culture|cultur|festival|tribal|art|dance|tradition'
};

// Is month number m inside a range like "Jul - Nov"?
function inSeason(range, m) {
  const [start, end] = range.toLowerCase().split('-').map(s => MONTHS.indexOf(s.trim().slice(0, 3)));
  return start <= end ? (m >= start && m <= end) : (m >= start || m <= end);
}

function ruleReply(message, list) {
  const text = message.toLowerCase();

  if (/^(hi|hello|hey|namaste)/.test(text))
    return `Hello! I am JharYatra Travel Assistant 🌿

I can help you explore Jharkhand:
• Destinations by month
• Waterfalls and nature places
• Wildlife spots
• Religious places
• Cultural experiences
• Trip planning

Try asking:
"Places to visit in December"
"Best waterfalls"
"Wildlife places"
"Plan a 3 day trip"`;

  let result = list;

  const month = MONTHS.findIndex(m => new RegExp('\\b' + m).test(text));
  if (month >= 0) result = result.filter(d => inSeason(d.bestTime, month));

  for (const cat in CATEGORIES) {
    if (new RegExp(CATEGORIES[cat]).test(text)) {
      result = result.filter(d => d.category === cat);
    }
  }

  const district = list.find(d => text.includes(d.district.toLowerCase()));
  if (district) {
    result = result.filter(d => d.district === district.district);
  }

  const plan = text.match(/(\d+)\s*day/);

  if (result.length === list.length && !plan && !/best|suggest|recommend/.test(text))
    return 'I can help you explore Jharkhand 🌿 Try asking about destinations, months, categories, districts, or trip plans. Example: "Best places in winter" or "Plan a 4 day trip".';

  if (result.length === 0)
    return 'No destination matches that. Try another month, category, or location.';

  if (plan)
    return 'Suggested plan:\n' +
      result.slice(0, Number(plan[1]))
        .map((d, i) => 'Day ' + (i + 1) + ': ' + d.name + ' (' + d.district + ')')
        .join('\n');

  return 'You can visit:\n' +
    result.slice(0, 4)
      .map(d => '- ' + d.name + ' (' + d.district + '), best time: ' + d.bestTime)
      .join('\n');
}

async function aiReply(message, list) {
  const info = list.map(d =>
    d.name + ' - ' + d.category + ', ' + d.district + ', best time ' + d.bestTime
  ).join('\n');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 300,
      system: 'You are a tourism guide for Jharkhand. Answer in under 100 words. Prefer these places:\n' + info,
      messages: [{ role: 'user', content: message }]
    })
  });

  const data = await response.json();
  return data.content[0].text;
}

router.post('/',
  body('message').trim().isLength({ min: 1, max: 300 }),
  check,
  wrap(async (req, res) => {

    const list = await req.app.locals.db
      .collection('destinations')
      .find()
      .toArray();

    let reply;

    try {
      reply = process.env.ANTHROPIC_API_KEY
        ? await aiReply(req.body.message, list)
        : ruleReply(req.body.message, list);

    } catch {
      reply = ruleReply(req.body.message, list);
    }

    res.json({ reply });
  })
);

module.exports = router;