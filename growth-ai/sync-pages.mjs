import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(path, 'utf8');
const sha256 = text => 'sha256-' + createHash('sha256').update(text).digest('base64');
let worker = read('worker.js');

function binding(name) {
  const pattern = new RegExp('^const ' + name + '=(.+);\\r?$', 'm');
  const match = worker.match(pattern);
  if (!match) throw new Error('Missing Worker binding: ' + name);
  return {
    value: JSON.parse(match[1]),
    set(value) {
      worker = worker.replace(pattern, () => 'const ' + name + '=' + JSON.stringify(value) + ';');
    }
  };
}

const policies = binding('securityCSP');
const upload = read('upload-support.js');
binding('uploadSupportJs').set(upload);
for (const [page, file] of Object.entries({dashboard:'app.html', privacy:'privacy.html', terms:'terms.html'})) {
  const html = read(file);
  const hashes = new Set();
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (/\bsrc\s*=/i.test(attrs)) {
      if (/\bupload-support\.js\b/.test(attrs) && !attrs.includes(sha256(upload))) {
        throw new Error('Update the upload-support.js integrity hash in ' + file);
      }
    } else {
      hashes.add("'" + sha256(body.replace(/\r\n?/g, '\n')) + "'");
    }
  }
  const policy = policies.value[page];
  if (!/script-src [^;]+;/.test(policy)) throw new Error('Missing script policy for ' + page);
  policies.value[page] = policy.replace(/script-src ([^;]+);/, (_, old) => {
    const retained = old.split(/\s+/).filter(word => word && !word.startsWith("'sha256-"));
    return 'script-src ' + [...retained, ...hashes].join(' ') + ';';
  });
  binding(page + 'Html').set(html);
}
policies.set(policies.value);
const icons = binding('mobileIconAssets');
for (const [url, asset] of Object.entries(icons.value)) {
  const sourcePath = url.replace(/^\//, '');
  // Keep the already embedded, known-good icon when a standalone source asset
  // is not present in the checkout. Missing optional favicons must not fail deploys.
  if (!existsSync(sourcePath)) {
    console.warn('Optional icon source missing; keeping embedded asset:', sourcePath);
    continue;
  }
  asset.data = readFileSync(sourcePath).toString('base64');
}
icons.set(icons.value);
writeFileSync('worker.js', worker);
