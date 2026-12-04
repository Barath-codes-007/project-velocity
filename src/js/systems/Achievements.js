// Achievement definitions + evaluator. ctx: { run, done } where done=true when a stage was completed.
export const LIST = [
  { id: 'first', name: 'First Steps', desc: 'Finish your first run', test: (d) => d.stats.runs >= 1 },
  { id: 'jumper', name: 'Spring Loaded', desc: 'Jump 200 times', test: (d) => d.stats.jumps >= 200 },
  { id: 'collector', name: 'Shard Collector', desc: 'Collect 150 crystals', test: (d) => d.stats.crystals >= 150 },
  { id: 'hoarder', name: 'Shard Hoarder', desc: 'Collect 1,500 crystals', test: (d) => d.stats.crystals >= 1500 },
  { id: 'marathon', name: 'Marathoner', desc: 'Run 5,000 m in total', test: (d) => d.stats.distance >= 5000 },
  { id: 'clear1', name: 'Graduate', desc: 'Clear Training Grounds', test: (d) => !!d.levels.training && d.levels.training.clears > 0 },
  { id: 'clear4', name: 'Frost Walker', desc: 'Clear Frozen Frontier', test: (d) => !!d.levels.frozen && d.levels.frozen.clears > 0 },
  { id: 'clear8', name: 'Velocity Master', desc: 'Clear Final Velocity', test: (d) => !!d.levels.final && d.levels.final.clears > 0 },
  { id: 'untouch', name: 'Untouchable', desc: 'Clear a stage without taking a hit', test: (d, c) => c.done && c.run.hits === 0 },
  { id: 'threestar', name: 'Perfectionist', desc: 'Earn 3 stars on a stage', test: (d) => Object.values(d.levels).some(l => l.stars >= 3) },
  { id: 'combo8', name: 'Combo King', desc: 'Reach the x8 combo', test: (d) => d.stats.bestCombo >= 8 },
  { id: 'close', name: 'Razor Edge', desc: 'Make 5 near misses in a single run', test: (d, c) => c.run && c.run.near >= 5 },
  { id: 'endless', name: 'Endless Runner', desc: 'Run 1,500 m in Endless mode', test: (d) => d.stats.endlessBest >= 1500 },
  { id: 'daily', name: 'Daily Driver', desc: 'Play a Daily Challenge', test: (d) => Object.keys(d.daily).length > 0 },
  { id: 'roster', name: 'Squad Goals', desc: 'Own two runners', test: (d) => d.owned.chars.length >= 2 },
  { id: 'style', name: 'Fresh Look', desc: 'Own a skin', test: (d) => d.owned.skins.length >= 2 }
];
export function evaluate(d, ctx = {}) {
  const got = [];
  for (const a of LIST) { if (d.achievements[a.id]) continue; let ok = false; try { ok = !!a.test(d, ctx); } catch (e) { ok = false; } if (ok) { d.achievements[a.id] = Date.now(); got.push(a); } }
  return got;
}
