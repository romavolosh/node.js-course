import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

test('CI publishes an image and deploys to Render, not a laptop tunnel', () => {
  assert.equal(existsSync('scripts/stage-watch.js'), false);
  assert.ok(existsSync('render.yaml'));
  const blueprint = readFileSync('render.yaml', 'utf8');
  assert.match(blueprint, /runtime:\s*image/);
  assert.match(blueprint, /ghcr\.io\/.*\/hold/);
  assert.equal(/dockerfilePath|runtime:\s*docker/.test(blueprint), false);
  const workflow = readFileSync('.github/workflows/stage.yml', 'utf8');
  assert.match(workflow, /ghcr\.io/);
  assert.match(workflow, /docker push/);
  assert.match(workflow, /RENDER_DEPLOY_HOOK/);
  assert.match(workflow, /imgURL/);
  assert.match(workflow, /GIT_SHA/);
  const adr = readFileSync('adr/0005-release.md', 'utf8');
  assert.match(adr, /Render/);
  assert.match(adr, /imgURL|GHCR/i);
  assert.match(adr, /trycloudflare|stage-watch|тунел/i);
  const readme = readFileSync('README.md', 'utf8');
  assert.equal(readme.includes('stage-watch.js'), false);
});
