// Generates instagram-workflow.json. Editing here keeps the long expressions readable.
import { writeFileSync } from 'node:fs';

const nodes = [];
const connections = {};
const credential = {
  gemini: { googlePalmApi: { id: 'KoChKS34ukuj19wI', name: 'Google Gemini(PaLM) Api account' } },
  cloudflare: { httpHeaderAuth: { id: 'SYCxYsmHpNT9CjLe', name: 'Header Auth account' } },
};

function node(name, type, typeVersion, [x, y], parameters, extra = {}) {
  const id = `aquapure-${String(nodes.length + 1).padStart(4, '0')}`;
  nodes.push({ parameters, type, typeVersion, position: [x * 220, y * 200], id, name, ...extra });
}
function connect(from, to, output = 0) {
  connections[from] ??= { main: [] };
  while (connections[from].main.length <= output) connections[from].main.push([]);
  connections[from].main[output].push({ node: to, type: 'main', index: 0 });
}
const onError = { onError: 'continueErrorOutput' };
const retry = { retryOnFail: true, maxTries: 3, waitBetweenTries: 5000 };
const headerAuth = { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' };
const post = (url, body) => ({ method: 'POST', url, ...headerAuth, sendBody: true, specifyBody: 'json', jsonBody: `={{ JSON.stringify(${body}) }}`, options: { timeout: 60000 } });
const check = (leftValue) => ({
  conditions: {
    options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 },
    conditions: [{ id: `c${nodes.length}`, leftValue, rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }],
    combinator: 'and',
  },
  options: {},
});
const config = (key) => `$('Config').first().json.${key}`;
const postId = `$('Claim Product').first().json.postId`;
const caption = `$('Build Caption').first().json.caption`;
const imageUrl = `$('Upload to Cloudinary').first().json.secure_url`;
const report = (body) => post(`={{ ${config('apiBaseUrl')} }}/api/automation`, `{ action: 'report', postId: ${postId}, executionId: $execution.id, ${body} }`);
const graph = `={{ 'https://graph.instagram.com/' + ${config('graphVersion')} }}`;

node('Schedule Trigger', 'n8n-nodes-base.scheduleTrigger', 1.3, [0, 0], {
  rule: { interval: [{ field: 'days', daysInterval: 1, triggerAtHour: 10, triggerAtMinute: 0 }] },
});
node('Config', 'n8n-nodes-base.set', 3.4, [1, 0], {
  mode: 'raw',
  jsonOutput: JSON.stringify({
    apiBaseUrl: 'https://YOUR-PROJECT.vercel.app',
    publishEnabled: false,
    instagramUserId: 'YOUR_INSTAGRAM_USER_ID',
    graphVersion: 'v27.0',
    cloudflareAccountId: '88cb35200946bc81263b06e593db9a21',
    cloudinaryCloudName: 'hkbfcwkn',
    cloudinaryUploadPreset: 'califnco_ai_images',
    wahaUrl: 'http://localhost:3000',
  }, null, 2),
  options: {},
});
node('Claim Product', 'n8n-nodes-base.httpRequest', 4.3, [2, 0],
  post('={{ $json.apiBaseUrl }}/api/automation', `{ action: 'claim', publish: $json.publishEnabled === true }`));
node('Should Run?', 'n8n-nodes-base.if', 2.2, [3, 0], check('={{ $json.proceed }}'));
node('Already Posted Today', 'n8n-nodes-base.noOp', 1, [4, 1], {});
node('Message a model', '@n8n/n8n-nodes-langchain.googleGemini', 1, [4, 0], {
  modelId: { __rl: true, value: 'models/gemini-3.5-flash-lite', mode: 'list', cachedResultName: 'models/gemini-3.5-flash-lite' },
  messages: { values: [{ content: `=Act as a professional social media marketing expert.

Write an engaging Instagram caption for this product:

Product Name: {{ $json.product.name }}
Brand: AquaPure
Category: {{ $json.product.category }}
Price: ₹{{ $json.product.price }}
Specification: {{ $json.product.capacity }}
Warranty: {{ $json.product.warranty }}
Description: {{ $json.product.description }}

Requirements:
- Write an attractive opening line.
- Highlight the product features and include the price.
- Use suitable emojis and a call to action.
- End with 5 to 8 relevant hashtags.
- Keep the caption under 120 words.
- Do not invent product claims, health claims or discounts.
- Return only the Instagram caption.` }] },
  options: {},
}, { credentials: credential.gemini, ...retry, ...onError });
node('Build Caption', 'n8n-nodes-base.code', 2, [5, 0], {
  jsCode: `// The Gemini node returns one item per candidate, with the text in content.parts.
const parts = $input.first().json.content?.parts ?? [];
let caption = parts.map((part) => part.text ?? '').join('').trim();
if (!caption) throw new Error('Gemini returned no caption text');

const product = $('Claim Product').first().json.product;
if (!/#\\w/.test(caption)) {
  const tag = product.category.replace(/[^A-Za-z]/g, '');
  caption += '\\n\\n#AquaPure #WaterPurifier #PureWater #HealthyHome #' + tag;
}
// Instagram allows 2200 characters.
if (caption.length > 2200) caption = caption.slice(0, 2200);

const scene = product.description + ' Product name: ' + product.name + '.';
const imagePrompt = 'Photorealistic professional Instagram product photograph. ' + scene
  + ' Bright modern kitchen, fresh water splashes, blue and white theme, professional lighting,'
  + ' square composition, single product in focus. No people, no text, no logos, no watermark.';
return [{ json: { caption, imagePrompt } }];`,
}, onError);
node('Cloudflare Image Generation', 'n8n-nodes-base.httpRequest', 4.3, [6, 0],
  post(`=https://api.cloudflare.com/client/v4/accounts/{{ ${config('cloudflareAccountId')} }}/ai/run/@cf/black-forest-labs/flux-1-schnell`, '{ prompt: $json.imagePrompt, steps: 4 }'),
  { credentials: credential.cloudflare, ...retry, ...onError });
node('Convert to File', 'n8n-nodes-base.convertToFile', 1.1, [7, 0], {
  operation: 'toBinary', sourceProperty: 'result.image', options: { fileName: 'aquapure-daily.jpg', mimeType: 'image/jpeg' },
}, onError);
node('Upload to Cloudinary', 'n8n-nodes-base.httpRequest', 4.3, [8, 0], {
  method: 'POST',
  url: `=https://api.cloudinary.com/v1_1/{{ ${config('cloudinaryCloudName')} }}/image/upload`,
  sendBody: true,
  contentType: 'multipart-form-data',
  bodyParameters: { parameters: [
    { parameterType: 'formBinaryData', name: 'file', inputDataFieldName: 'data' },
    { name: 'upload_preset', value: `={{ ${config('cloudinaryUploadPreset')} }}` },
  ] },
  options: { timeout: 60000 },
}, { ...retry, ...onError });
node('Publishing Enabled?', 'n8n-nodes-base.if', 2.2, [9, 0], check(`={{ ${config('publishEnabled')} === true }}`));
node('Log Test Run', 'n8n-nodes-base.httpRequest', 4.3, [10, 1], report(`status: 'dry_run', caption: ${caption}, imageUrl: ${imageUrl}`));
node('Create Instagram Container', 'n8n-nodes-base.httpRequest', 4.3, [10, 0],
  post(`${graph}/{{ ${config('instagramUserId')} }}/media`, `{ image_url: ${imageUrl}, caption: ${caption} }`), { ...retry, ...onError });
node('Wait for Processing', 'n8n-nodes-base.wait', 1.1, [11, 0], { amount: 60, unit: 'seconds' }, { webhookId: 'aquapure-wait' });
node('Check Container', 'n8n-nodes-base.httpRequest', 4.3, [12, 0], {
  url: `${graph}/{{ $('Create Instagram Container').first().json.id }}`,
  ...headerAuth, sendQuery: true, queryParameters: { parameters: [{ name: 'fields', value: 'status_code' }] }, options: { timeout: 30000 },
}, { ...retry, ...onError });
node('Ready?', 'n8n-nodes-base.if', 2.2, [13, 0], check(`={{ $json.status_code === 'FINISHED' }}`));
node('Still Processing?', 'n8n-nodes-base.if', 2.2, [13, 1], check(`={{ $json.status_code === 'IN_PROGRESS' && $runIndex < 4 }}`));
node('Log Publishing', 'n8n-nodes-base.httpRequest', 4.3, [14, 0],
  report(`status: 'publishing', caption: ${caption}, imageUrl: ${imageUrl}, containerId: $('Create Instagram Container').first().json.id`), onError);
// No automatic retry here: a repeated publish call could create a second post.
node('Publish Post', 'n8n-nodes-base.httpRequest', 4.3, [15, 0],
  post(`${graph}/{{ ${config('instagramUserId')} }}/media_publish`, `{ creation_id: $('Create Instagram Container').first().json.id }`), onError);
node('Get Permalink', 'n8n-nodes-base.httpRequest', 4.3, [16, 0], {
  url: `${graph}/{{ $json.id }}`,
  ...headerAuth, sendQuery: true, queryParameters: { parameters: [{ name: 'fields', value: 'permalink' }] }, options: { timeout: 30000 },
}, { onError: 'continueRegularOutput' });
node('Log Published', 'n8n-nodes-base.httpRequest', 4.3, [17, 0],
  report(`status: 'published', mediaId: $('Publish Post').first().json.id, permalink: $json.permalink ?? ''`), retry);
node('WhatsApp Status (optional)', 'n8n-nodes-base.httpRequest', 4.3, [18, 0],
  post(`={{ ${config('wahaUrl')} }}/api/default/status/image`, `{ file: { mimetype: 'image/jpeg', url: ${imageUrl} }, caption: ${caption} }`),
  { disabled: true, onError: 'continueRegularOutput' });
node('Log Failure', 'n8n-nodes-base.httpRequest', 4.3, [14, 2],
  report(`status: 'failed', error: String($json.error?.message ?? $json.error ?? 'Instagram container status: ' + $json.status_code).slice(0, 500)`), retry);
node('Mark Execution Failed', 'n8n-nodes-base.stopAndError', 1, [15, 2], { errorMessage: 'Daily post failed. See the failed node and the admin Instagram page.' });

const chain = (...names) => names.slice(1).forEach((name, index) => connect(names[index], name));
chain('Schedule Trigger', 'Config', 'Claim Product', 'Should Run?', 'Message a model', 'Build Caption', 'Cloudflare Image Generation',
  'Convert to File', 'Upload to Cloudinary', 'Publishing Enabled?', 'Create Instagram Container', 'Wait for Processing', 'Check Container',
  'Ready?', 'Log Publishing', 'Publish Post', 'Get Permalink', 'Log Published', 'WhatsApp Status (optional)');
connect('Should Run?', 'Already Posted Today', 1);
connect('Publishing Enabled?', 'Log Test Run', 1);
connect('Ready?', 'Still Processing?', 1);
connect('Still Processing?', 'Wait for Processing');
connect('Still Processing?', 'Log Failure', 1);
nodes.filter((item) => item.onError === 'continueErrorOutput').forEach((item) => connect(item.name, 'Log Failure', 1));
chain('Log Failure', 'Mark Execution Failed');

writeFileSync(new URL('./instagram-workflow.json', import.meta.url), `${JSON.stringify({
  name: 'Daily AI Water Purifier Instagram Post',
  nodes, pinData: {}, connections, active: false,
  settings: { executionOrder: 'v1', timezone: 'Asia/Kolkata', saveManualExecutions: true, saveDataSuccessExecution: 'all', saveDataErrorExecution: 'all' },
  tags: [],
}, null, 2)}\n`);
