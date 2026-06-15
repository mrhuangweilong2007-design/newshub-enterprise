/**
 * sample-articles.js — Bundled fallback dataset
 * ---------------------------------------------
 * Used when no GNews key is configured, when the API is rate-limited, or when
 * the user is offline. Shape matches the normalized Article model in api.js.
 */
const IMG = (seed) =>
  `https://picsum.photos/seed/${seed}/800/450`;

const LOREM =
  'Industry leaders gathered this week to discuss the road ahead, weighing ' +
  'opportunities against the structural challenges that have defined the past ' +
  'year. Analysts described the mood as cautiously optimistic. "We are at an ' +
  'inflection point," one delegate noted, pointing to shifts in demand and a ' +
  'wave of new entrants reshaping competitive dynamics. The coming quarters ' +
  'will test whether momentum can be sustained as conditions normalize and ' +
  'attention turns from recovery toward durable, long-term growth strategies.';

const make = (i, o) => ({
  id: `sample-${i}`,
  title: o.title,
  description: o.description,
  content: `${o.description} ${LOREM} ${LOREM}`,
  url: o.url || `https://example.com/article/${i}`,
  image: IMG(o.seed || i),
  publishedAt: o.publishedAt,
  source: { name: o.source, url: 'https://example.com' },
  author: o.author,
  category: o.category,
});

export const SAMPLE_ARTICLES = [
  make(1, { title: 'AI Chips Enter a New Era as Demand Outpaces Supply', description: 'Semiconductor makers race to expand capacity as artificial-intelligence workloads strain the global supply chain.', source: 'TechWire', author: 'Dana Okafor', category: 'technology', publishedAt: '2026-06-14T09:12:00Z', seed: 'aichip' }),
  make(2, { title: 'Markets Steady After Central Bank Holds Rates', description: 'Investors welcomed a measured tone from policymakers as equities edged higher across major indices.', source: 'Global Finance', author: 'Marcus Lee', category: 'business', publishedAt: '2026-06-14T07:40:00Z', seed: 'market' }),
  make(3, { title: 'Breakthrough Battery Promises Week-Long Phone Life', description: 'Researchers unveil a solid-state cell that could dramatically extend the runtime of everyday devices.', source: 'Science Today', author: 'Priya Nair', category: 'science', publishedAt: '2026-06-13T18:05:00Z', seed: 'battery' }),
  make(4, { title: 'Underdogs Stun Champions in Overtime Thriller', description: 'A last-second goal sealed one of the biggest upsets of the season in front of a roaring home crowd.', source: 'SportsDesk', author: 'Tom Alvarez', category: 'sports', publishedAt: '2026-06-13T22:30:00Z', seed: 'sports' }),
  make(5, { title: 'New Study Links Sleep Quality to Long-Term Heart Health', description: 'A decade-long analysis suggests consistent rest may matter as much as diet and exercise.', source: 'HealthLine', author: 'Dr. Amara Cole', category: 'health', publishedAt: '2026-06-13T11:15:00Z', seed: 'health' }),
  make(6, { title: 'Streaming Wars Heat Up With Surprise Studio Merger', description: 'Two major players announced a deal that could redraw the entertainment landscape overnight.', source: 'ScreenReport', author: 'Lena Ortiz', category: 'entertainment', publishedAt: '2026-06-12T16:50:00Z', seed: 'stream' }),
  make(7, { title: 'Coastal Cities Pilot Ambitious Climate Resilience Plans', description: 'Local governments are testing flood barriers, green roofs, and smarter drainage to adapt to rising seas.', source: 'World Affairs', author: 'Kwame Mensah', category: 'world', publishedAt: '2026-06-12T08:00:00Z', seed: 'climate' }),
  make(8, { title: 'Startups Bet Big on the Return of Personal Robotics', description: 'A fresh wave of funding is reviving the dream of helpful household machines.', source: 'TechWire', author: 'Dana Okafor', category: 'technology', publishedAt: '2026-06-11T13:25:00Z', seed: 'robot' }),
  make(9, { title: 'Small Businesses See Lift From New Tax Incentives', description: 'Owners report renewed confidence as relief measures take effect nationwide.', source: 'Nation Desk', author: 'Robert Kim', category: 'nation', publishedAt: '2026-06-11T10:10:00Z', seed: 'biz' }),
  make(10, { title: 'Astronomers Capture Sharpest Image Yet of Distant Galaxy', description: 'A new observatory delivers stunning detail, opening fresh questions about cosmic evolution.', source: 'Science Today', author: 'Priya Nair', category: 'science', publishedAt: '2026-06-10T20:45:00Z', seed: 'galaxy' }),
  make(11, { title: 'Global Summit Yields Cautious Trade Agreement', description: 'Negotiators reached a framework deal after marathon talks stretched into the weekend.', source: 'World Affairs', author: 'Kwame Mensah', category: 'world', publishedAt: '2026-06-10T15:30:00Z', seed: 'summit' }),
  make(12, { title: 'Wearables Push Into Clinical-Grade Health Monitoring', description: 'The latest generation of devices blurs the line between consumer gadget and medical tool.', source: 'HealthLine', author: 'Dr. Amara Cole', category: 'health', publishedAt: '2026-06-09T09:55:00Z', seed: 'wearable' }),
  make(13, { title: 'Indie Film Sweeps Awards, Defying Box-Office Odds', description: 'A modestly budgeted drama became the unexpected story of the festival circuit.', source: 'ScreenReport', author: 'Lena Ortiz', category: 'entertainment', publishedAt: '2026-06-08T19:20:00Z', seed: 'film' }),
  make(14, { title: 'Quantum Computing Reaches Key Error-Correction Milestone', description: 'Engineers demonstrate a more stable qubit, a step toward practical machines.', source: 'TechWire', author: 'Sofia Bianchi', category: 'technology', publishedAt: '2026-06-08T12:00:00Z', seed: 'quantum' }),
  make(15, { title: 'League Expands With Two New Franchise Cities', description: 'Officials confirmed the move, promising fresh rivalries and new fan bases.', source: 'SportsDesk', author: 'Tom Alvarez', category: 'sports', publishedAt: '2026-06-07T17:40:00Z', seed: 'league' }),
  make(16, { title: 'Renewable Energy Overtakes Coal in National Grid', description: 'A milestone moment as clean sources supply the majority of power for the first time.', source: 'Nation Desk', author: 'Robert Kim', category: 'nation', publishedAt: '2026-06-07T06:30:00Z', seed: 'energy' }),
  make(17, { title: 'Consumer Spending Rebounds Ahead of Forecasts', description: 'Retail figures surprised analysts, hinting at resilient household confidence.', source: 'Global Finance', author: 'Marcus Lee', category: 'business', publishedAt: '2026-06-06T14:15:00Z', seed: 'spend' }),
  make(18, { title: 'Ocean Cleanup Project Reports Record Plastic Recovery', description: 'Volunteers and autonomous systems hauled in tonnes of debris over the spring season.', source: 'Science Today', author: 'Priya Nair', category: 'science', publishedAt: '2026-06-05T11:05:00Z', seed: 'ocean' }),
];
