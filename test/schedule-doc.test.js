const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const workflows = path.join(root, '.github/workflows');

test('the schedule document lists every workflow cron', () => {
  const configured = [];
  for (const file of fs.readdirSync(workflows)) {
    if (!/\.ya?ml$/.test(file)) continue;
    const workflow = fs.readFileSync(path.join(workflows, file), 'utf8');
    for (const match of workflow.matchAll(/^[ \t]*(?:-[ \t]+)?cron:[ \t]*(?:"([^"]+)"|'([^']+)'|([^#\r\n]+))/gm)) {
      configured.push(`${file} | ${(match[1] ?? match[2] ?? match[3]).trim()}`);
    }
  }

  const schedule = fs.readFileSync(path.join(root, 'docs/SCHEDULE.md'), 'utf8');
  const documented = Array.from(
    schedule.matchAll(/^\|[^|]+\|\s*`([^`]+\.ya?ml)`\s*\|[^|]+\|\s*`([^`]+)`\s*\|\s*$/gm),
    ([, file, cron]) => `${file} | ${cron}`,
  );

  assert.ok(configured.length, 'Found no workflow schedules');
  assert.deepEqual(documented.sort(), configured.sort());
});
