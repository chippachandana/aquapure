// Checks the exported workflow without n8n: structure, schedule, secrets and code.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const text = readFileSync(new URL('./instagram-workflow.json', import.meta.url), 'utf8');
const workflow = JSON.parse(text);
const byName = new Map(workflow.nodes.map((node) => [node.name, node]));

test('every connection and node reference exists', () => {
  assert.equal(byName.size, workflow.nodes.length);
  for (const [from, { main }] of Object.entries(workflow.connections)) {
    assert.ok(byName.has(from), from);
    main.flat().forEach((link) => assert.ok(byName.has(link.node), link.node));
  }
  for (const [, name] of text.matchAll(/\$\('([^']+)'\)/g)) assert.ok(byName.has(name), name);
});
test('runs once a day in India time, publishing off by default, nothing pinned', () => {
  assert.equal(workflow.settings.timezone, 'Asia/Kolkata');
  assert.deepEqual(byName.get('Schedule Trigger').parameters.rule.interval, [{ field: 'days', daysInterval: 1, triggerAtHour: 10, triggerAtMinute: 0 }]);
  assert.equal(JSON.parse(byName.get('Config').parameters.jsonOutput).publishEnabled, false);
  assert.deepEqual(workflow.pinData, {});
});
test('contains no tokens and never retries publishing', () => {
  assert.doesNotMatch(text, /Bearer|access_token|IGAA|AIza|eyJ/);
  assert.equal(byName.get('Publish Post').retryOnFail, undefined);
});
test('expressions are valid JavaScript', () => {
  const visit = (value) => {
    if (typeof value === 'string' && value.startsWith('=')) {
      for (const [, code] of value.matchAll(/\{\{([\s\S]+?)\}\}/g)) new Function('$', '$json', '$execution', '$runIndex', `return (${code})`);
    } else if (value && typeof value === 'object') Object.values(value).forEach(visit);
  };
  workflow.nodes.forEach((node) => visit(node.parameters));
});
test('Build Caption reads the Gemini output, adds missing hashtags and rejects empty text', () => {
  const run = (json) => new Function('$input', '$', byName.get('Build Caption').parameters.jsCode)(
    { first: () => ({ json }) },
    () => ({ first: () => ({ json: { product: { name: 'AquaPure Pro RO + UV', category: 'RO + UV', description: 'Purifier.' } } }) }),
  )[0].json;
  assert.match(run({ content: { parts: [{ text: 'Pure water!' }] } }).caption, /#AquaPure .*#ROUV$/);
  assert.equal(run({ content: { parts: [{ text: 'Hi ' }, { text: '#Pure' }] } }).caption, 'Hi #Pure');
  assert.match(run({ content: { parts: [{ text: '#x' }] } }).imagePrompt, /AquaPure Pro RO \+ UV/);
  assert.throws(() => run({ content: {} }), /no caption/);
});
