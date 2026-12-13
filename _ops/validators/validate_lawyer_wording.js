// No public page calls a lawyer or firm "best", "top", "expert", "leading" or "premier"
// (risk R-ADV-03: ABA Model Rules 7.1/7.2, state bar opinions on "expert" and "specialist").
// Same rule as the Accident Guides (local-guides-generator pi_trust_tone_contract.js).
// --self-test proves the check catches a superlative and passes plain wording.
const fs = require('fs');
const { collectRequired, fail, ok } = require('./helpers');

const LAWYER_SUPERLATIVE_RE = /\b(best|top|top-rated|expert|leading|premier)["”]?\s+(?:[a-z-]+\s+){0,2}(lawyers?|attorneys?|law firms?|counsel)\b|\bwho (is|are) the best (lawyer|attorney)s?\b/i;

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script[^>]*>|<style[\s\S]*?<\/style[^>]*>/gi, ' ')
    .replace(/<\/(p|li|td|th|h[1-6]|div|a|button|option|dt|dd|summary|section|tr)\s*>/gi, ' | ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ');
}
function superlative(html) { const m = visibleText(html).match(LAWYER_SUPERLATIVE_RE); return m ? m[0] : null; }

if (process.argv.includes('--self-test')) {
  if (!superlative('<h2>Best horse lawyer near me</h2>')) fail('self-test: "Best horse lawyer" was not caught');
  if (!superlative('<p>Hire a top-rated equine attorney</p>')) fail('self-test: "top-rated equine attorney" was not caught');
  if (superlative('<p>Ask a lawyer licensed in your state.</p><p>Best practice</p>')) fail('self-test: plain wording was flagged');
  ok('lawyer wording self-test');
  process.exit(0);
}

const files = collectRequired('dist', (file) => file.endsWith('index.html'), 'validate:lawyer-wording');
let read = 0;
for (const file of files) {
  if (/[\\/](admin|agency)[\\/]/.test(file)) continue;
  read += 1;
  const hit = superlative(fs.readFileSync(file, 'utf8'));
  if (hit) fail(`Lawyer superlative "${hit}" in ${file}`);
}
if (read < 50) fail(`validate:lawyer-wording read only ${read} public pages`);
ok(`no lawyer superlatives on ${read} public pages`);
