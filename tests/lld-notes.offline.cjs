const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, expect} = require('@playwright/test');

const root = path.resolve(__dirname, '..');
const build = path.join(root, 'build');
const output = path.join(root, 'test-results/lld-notes-offline');
const origin = 'https://lld-offline.invalid';
const cases = ['parking', 'cases'].flatMap((name) =>
  JSON.parse(fs.readFileSync(path.join(root, `src/data/system-design/${name}.json`), 'utf8')),
);
const contentTypes = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

async function main() {
  assert.equal(cases.length, 15);
  if (process.argv.includes('--playbook-content')) {
    const {compile} = await import('@mdx-js/mdx');
    const directory = path.join(root, 'docs/system-design/case-studies');
    const guides = fs.readdirSync(directory).filter((name) => name.endsWith('.md') && name !== 'parking-lot.md');
    assert.equal(guides.length, 14, 'All remaining case-study guides are covered');
    let lessonWords = 0;
    for (const name of guides) {
      const source = fs.readFileSync(path.join(directory, name), 'utf8');
      const heading = '## Complete worked interview lesson';
      assert.equal(source.split(heading).length, 2, `${name}: one complete worked lesson`);
      assert.ok(source.includes('](#complete-worked-interview-lesson)'), `${name}: linked study entry point`);
      const lesson = source.slice(source.indexOf(heading));
      const sections = [...lesson.matchAll(/^### (\d+)\. /gm)].map((match) => Number(match[1]));
      assert.ok(sections.length >= 9, `${name}: detailed numbered walkthrough`);
      assert.deepEqual(sections, sections.map((_, index) => index + 1), `${name}: sequential study sections`);
      assert.ok(source.includes('```java\n') || source.includes('```java\r\n'), `${name}: critical Java example retained`);
      await compile(source, {format: 'md'});
      const words = lesson.split(/\s+/).length;
      lessonWords += words;
      console.log(`PASS ${name}: Markdown compilation, linked lesson, ${sections.length} study sections, approximately ${words} lesson words`);
    }
    console.log(`PASS: 14 expanded playbooks; approximately ${lessonWords} worked-lesson words; no build, browser or listening port`);
    return;
  }
  assert.ok(fs.existsSync(path.join(build, 'index.html')), 'Run npm run build first');
  fs.mkdirSync(output, {recursive: true});
  const channel = process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined);
  const browser = await chromium.launch(channel ? {channel} : {});
  let diagramCount = 0;
  let pageChecks = 0;
  try {
    const context = await browser.newContext({serviceWorkers: 'block'});
    const missingAssets = [];
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
      let file = path.resolve(build, relative);
      if (file !== build && !file.startsWith(build + path.sep)) return route.abort();
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file) && !path.extname(file)) file += '.html';
      if (!fs.existsSync(file)) {
        missingAssets.push(url.pathname);
        return route.fulfill({status: 404, body: 'Missing local build asset'});
      }
      return route.fulfill({
        status: 200,
        contentType: contentTypes[path.extname(file)] || 'application/octet-stream',
        body: fs.readFileSync(file),
      });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    if (process.argv.includes('--progress-only')) {
      const prefix = 'study:dsa:progress:v1:';
      const duplicate = `${prefix}arrays-and-hashing/contains-duplicate`;
      const twoSum = `${prefix}arrays-and-hashing/two-sum`;
      for (const viewport of [{width: 1280, height: 900}, {width: 375, height: 812}]) {
        await page.setViewportSize(viewport);
        await page.goto(`${origin}/docs/dsa/intro`);
        await page.evaluate(() => localStorage.clear());
        await page.reload();
        const index = page.getByRole('region', {name: 'DSA problem index'});
        const status = index.getByRole('combobox', {name: 'Study status for Contains Duplicate', exact: true});
        await expect(status).toBeEnabled();
        await expect(index.getByRole('status')).toHaveText('Showing 53 of 53 problems');
        await status.selectOption('confident');
        await index.getByRole('combobox', {name: 'Study status for Two Sum', exact: true}).selectOption('revisit');
        await expect(index).toContainText('1 / 53 confident');
        await expect(index.getByRole('link', {name: 'Review: Two Sum'})).toHaveAttribute('href', '/docs/dsa/arrays-and-hashing/two-sum');
        await page.reload();
        await expect(status).toHaveValue('confident');
        await expect(index.getByRole('combobox', {name: 'Study status for Two Sum', exact: true})).toHaveValue('revisit');
        await index.getByRole('combobox', {name: 'Study status', exact: true}).selectOption('revisit');
        await expect(index.getByRole('status')).toHaveText('Showing 1 of 53 problems');
        await index.getByRole('combobox', {name: 'Difficulty', exact: true}).selectOption('Hard');
        await expect(index).toContainText('No problems match your filters.');
        await index.getByRole('button', {name: 'Clear filters', exact: true}).last().click();
        await expect(index.getByRole('status')).toHaveText('Showing 53 of 53 problems');
        await index.getByRole('searchbox', {name: 'Search', exact: true}).fill('  TWO SUM  ');
        await expect(index.getByRole('status')).toHaveText('Showing 2 of 53 problems');
        await index.getByRole('combobox', {name: 'Pattern', exact: true}).selectOption('Arrays & Hashing');
        await expect(index.getByRole('status')).toHaveText('Showing 1 of 53 problems');
        for (const theme of ['light', 'dark']) {
          await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme);
          await index.evaluate((element) => window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - 80));
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Progress controls fit the viewport');
          await page.screenshot({path: path.join(output, `progress-${viewport.width}-${theme}.png`)});
        }
        await index.getByRole('button', {name: 'Clear filters', exact: true}).click();
        await index.getByRole('searchbox', {name: 'Search', exact: true}).fill('Longest Substring Without Repeating Characters');
        await expect(index.getByRole('status')).toHaveText('Showing 1 of 53 problems');
        await expect(index.getByRole('link', {name: 'Study: Longest Substring Without Repeating Characters'})).toBeVisible();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Long problem titles fit the viewport');
        await index.getByRole('button', {name: 'Clear filters', exact: true}).click();
        await status.selectOption('not-started');
        assert.equal(await page.evaluate((key) => localStorage.getItem(key), duplicate), null, 'Reset removes only one progress entry');
        assert.equal(await page.evaluate((key) => localStorage.getItem(key), twoSum), 'revisit');
        console.log(`PASS progress ${viewport.width}px: persistence, combined filters, reset and both themes`);
      }
      const second = await context.newPage();
      second.on('pageerror', (error) => errors.push(error.message));
      await second.goto(`${origin}/docs/dsa/intro`);
      const secondIndex = second.getByRole('region', {name: 'DSA problem index'});
      await secondIndex.getByRole('combobox', {name: 'Study status for Contains Duplicate', exact: true}).selectOption('confident');
      await expect(page.getByRole('combobox', {name: 'Study status for Contains Duplicate', exact: true})).toHaveValue('confident');
      await page.getByRole('combobox', {name: 'Study status for Two Sum', exact: true}).selectOption('confident');
      await expect(secondIndex.getByRole('combobox', {name: 'Study status for Two Sum', exact: true})).toHaveValue('confident');
      await second.evaluate((key) => localStorage.setItem(key, 'invalid-status'), duplicate);
      await expect(page.getByRole('combobox', {name: 'Study status for Contains Duplicate', exact: true})).toHaveValue('not-started');
      await second.close();
      const blocked = await context.newPage();
      blocked.on('pageerror', (error) => errors.push(error.message));
      await blocked.addInitScript((keyPrefix) => {
        for (const method of ['getItem', 'setItem', 'removeItem']) {
          const original = Storage.prototype[method];
          Storage.prototype[method] = function(key, ...args) {
            if (key.startsWith(keyPrefix)) throw new DOMException('Storage denied', 'SecurityError');
            return original.call(this, key, ...args);
          };
        }
      }, prefix);
      await blocked.goto(`${origin}/docs/dsa/intro`);
      const blockedIndex = blocked.getByRole('region', {name: 'DSA problem index'});
      await expect(blockedIndex.getByRole('alert')).toContainText('Saved progress is unavailable');
      await blockedIndex.getByRole('combobox', {name: 'Study status for Two Sum', exact: true}).selectOption('revisit');
      await expect(blockedIndex.getByRole('alert')).toContainText('Progress could not be saved');
      await expect(blockedIndex.getByRole('combobox', {name: 'Study status for Two Sum', exact: true})).toHaveValue('revisit');
      assert.equal(await page.evaluate((key) => localStorage.getItem(key), twoSum), 'confident', 'Failed saves preserve previously stored progress');
      await blocked.close();
      assert.deepEqual(errors, [], 'No browser errors during progress checks');
      assert.deepEqual(missingAssets, [], 'No missing assets during progress checks');
      console.log('PASS: DSA progress, cross-tab sync, invalid storage and blocked storage; no listening port');
      return;
    }
    if (process.argv.includes('--image-only')) {
      const docsDirectory = path.join(root, 'docs');
      const illustrations = fs.readdirSync(docsDirectory, {recursive: true})
        .filter((name) => /\.mdx?$/.test(name))
        .flatMap((name) => {
          const text = fs.readFileSync(path.join(docsDirectory, name), 'utf8');
          return [...text.matchAll(/!\[([^\]]*)\]\((\/img\/concepts\/[^)]+\.svg)\)/g)].map((match) => ({
            slug: `/docs/${name.replaceAll(path.sep, '/').replace(/\.mdx?$/, '')}`,
            alt: match[1], src: match[2],
          }));
        });
      assert.ok(illustrations.length > 0, 'Concept illustrations are embedded in documentation');
      const assets = fs.readdirSync(path.join(root, 'static/img/concepts')).filter((name) => name.endsWith('.svg'));
      assert.deepEqual([...new Set(illustrations.map((image) => path.basename(image.src)))].sort(), assets.sort(), 'Every concept asset is used');
      let checks = 0;
      for (const viewport of [{width: 1280, height: 900}, {width: 375, height: 812}]) {
        await page.setViewportSize(viewport);
        for (const illustration of illustrations) {
          await page.goto(`${origin}${illustration.slug}`);
          const image = page.getByRole('img', {name: illustration.alt, exact: true});
          await image.scrollIntoViewIfNeeded();
          await image.evaluate((element) => element.decode());
          const originalSource = await image.evaluate((element) => element.currentSrc || element.src);
          for (const theme of ['light', 'dark']) {
            await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${illustration.slug}: image contained on ${viewport.width}px`);
            const figure = page.locator('[data-zoomable-visual]').filter({has: page.getByRole('img', {name: illustration.alt, exact: true})});
            const trigger = figure.getByRole('button', {name: `Enlarge ${illustration.alt}`, exact: true});
            await trigger.click();
            const dialog = page.getByRole('dialog');
            await expect(dialog).toBeVisible();
            const enlarged = dialog.getByRole('img');
            await enlarged.evaluate((element) => element.decode());
            const enlargedSource = await enlarged.evaluate((element) => element.currentSrc || element.src);
            assert.equal(enlargedSource, originalSource, 'Zoom retains the exact original image source');
            assert.ok(/^data:image\/svg\+xml[;,]/.test(enlargedSource) || new URL(enlargedSource).pathname.endsWith('.svg'), `Vector source required: ${enlargedSource.slice(0, 90)}`);
            assert.notEqual(await dialog.evaluate((element) => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)', 'Opaque viewer');
            await expect(dialog.getByRole('link', {name: 'Download original image'})).toHaveAttribute('download', '');
            const initialWidth = (await enlarged.boundingBox()).width;
            await dialog.getByRole('button', {name: 'Zoom in', exact: true}).click();
            await expect.poll(async () => (await enlarged.boundingBox()).width).toBeGreaterThan(initialWidth * 1.1);
            if (viewport.width === 375) {
              const before = await enlarged.boundingBox();
              await page.mouse.move(viewport.width / 2, before.y + before.height / 2);
              await page.mouse.down();
              await page.mouse.move(viewport.width / 2 + 30, before.y + before.height / 2, {steps: 8});
              await page.mouse.up();
              await expect.poll(async () => Math.abs((await enlarged.boundingBox()).x - before.x)).toBeGreaterThan(2);
            }
            await page.screenshot({path: path.join(output, `image-${path.basename(illustration.src)}-${viewport.width}-${theme}.png`)});
            await dialog.getByRole('button', {name: 'Fit visual', exact: true}).click();
            await expect(dialog.getByLabel('Zoom level')).toHaveText('100%');
            await page.keyboard.press('Escape');
            await expect(dialog).toHaveCount(0);
            await expect(trigger).toBeFocused();
            checks++;
          }
          console.log(`PASS image ${illustration.slug} ${viewport.width}px: both themes, vector zoom, download and focus`);
        }
      }
      assert.deepEqual(errors, [], 'No browser errors during image checks');
      assert.deepEqual(missingAssets, [], 'No missing image assets');
      console.log(`PASS: ${assets.length} SVG assets, ${illustrations.length} placements, ${checks} image-viewer checks; no listening port`);
      return;
    }
    if (process.argv.includes('--asset-only')) {
      const directory = path.join(root, 'static/img/concepts');
      for (const name of fs.readdirSync(directory).filter((file) => file.endsWith('.svg'))) {
        const source = fs.readFileSync(path.join(directory, name), 'utf8');
        const parserError = await page.evaluate((text) => new DOMParser().parseFromString(text, 'image/svg+xml').querySelector('parsererror')?.textContent, source);
        assert.equal(parserError, undefined, `${name}: valid SVG XML`);
        await page.setContent(source);
        const result = await page.locator('svg').evaluate((svg) => {
          const box = svg.viewBox.baseVal;
          return {
            title: svg.querySelector('title')?.textContent,
            description: svg.querySelector('desc')?.textContent,
            outside: [...svg.querySelectorAll('text')].filter((text) => {
              const bounds = text.getBBox();
              return bounds.x < box.x || bounds.y < box.y || bounds.x + bounds.width > box.x + box.width || bounds.y + bounds.height > box.y + box.height;
            }).map((text) => text.textContent),
          };
        });
        assert.ok(result.title && result.description, `${name}: accessible description`);
        assert.deepEqual(result.outside, [], `${name}: text stays inside canvas`);
        await page.locator('svg').screenshot({path: path.join(output, `asset-${name}.png`)});
        console.log(`PASS ${name}: XML, description, text bounds and screenshot`);
      }
      return;
    }
    if (process.argv.includes('--all-pages')) {
      const docs = [];
      function collect(directory) {
        for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
          const file = path.join(directory, entry.name);
          if (entry.isDirectory()) collect(file);
          else if (/\.mdx?$/.test(entry.name)) {
            const relative = path.relative(path.join(root, 'docs'), file).replaceAll(path.sep, '/');
            const text = fs.readFileSync(file, 'utf8');
            docs.push({slug: `/docs/${relative.replace(/\.mdx?$/, '')}`, diagrams: [...text.matchAll(/^```mermaid\s*$/gm)].length});
          }
        }
      }
      collect(path.join(root, 'docs'));
      const routes = [...docs, ...['/', '/blog', '/blog/welcome', '/404.html'].map((slug) => ({slug}))];
      for (const viewport of [{width: 1280, height: 900}, {width: 375, height: 812}]) {
        await page.setViewportSize(viewport);
        for (const entry of routes) {
          const response = await page.goto(`${origin}${entry.slug}`);
          assert.equal(response.status(), 200, entry.slug);
          await expect(page.locator(entry.slug === '/blog' ? 'main article h2' : 'h1').first()).toBeVisible();
          await expect(page.getByText('This component crashed', {exact: false})).toHaveCount(0);
          if (entry.diagrams !== undefined) {
            const notes = page.locator('#lld-detailed-notes');
            const content = await notes.count() ? notes : page.locator('main .markdown').first();
            await expect(content.locator('.docusaurus-mermaid-container svg')).toHaveCount(entry.diagrams, {timeout: 30000});
            const diagrams = await content.locator('.docusaurus-mermaid-container svg').evaluateAll((elements) => elements.map((element) => ({
              text: element.textContent, width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height,
            })));
            assert.ok(diagrams.every((diagram) => diagram.width > 0 && diagram.height > 0 && !/Syntax error in text/i.test(diagram.text)), `${entry.slug}: nonblank diagrams`);
            diagramCount += diagrams.length;
          }
          for (const theme of ['light', 'dark']) {
            await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${entry.slug}: ${viewport.width}px ${theme} overflow`);
          }
          await page.evaluate(async () => {
            await Promise.all([...document.querySelectorAll('main img')].map(async (image) => {
              image.loading = 'eager';
              await image.decode();
            }));
          });
          assert.deepEqual(errors, [], `${entry.slug}: browser errors`);
          assert.deepEqual(missingAssets, [], `${entry.slug}: missing local assets`);
          if (/two-sum$|promise$|foundations\/solid$|case-studies\/parking-lot$/.test(entry.slug)) {
            const diagram = page.locator('main .docusaurus-mermaid-container').last();
            if (await diagram.count()) await diagram.scrollIntoViewIfNeeded();
            await page.screenshot({path: path.join(output, `site-${entry.slug.replaceAll('/', '-')}-${viewport.width}.png`)});
          }
          pageChecks++;
          console.log(`PASS ${entry.slug} ${viewport.width}px`);
        }
      }
      console.log(`PASS: ${docs.length} documentation pages; ${pageChecks} desktop/mobile page checks; ${diagramCount} rendered diagram instances; no listening port`);
      return;
    }
    if (process.argv.includes('--zoom-only')) {
      for (const viewport of [{width: 1280, height: 900}, {width: 375, height: 812}]) {
        await page.setViewportSize(viewport);
        for (const [slug, selector] of [
          ['dsa/arrays-and-hashing/two-sum', '[aria-roledescription="carousel"] [data-zoomable-visual] > button'],
          ['system-design/case-studies/tic-tac-toe', '#lld-detailed-notes [data-zoomable-visual] > button'],
          ['polyfills/promise', '[data-zoomable-visual] > button'],
        ]) {
          await page.goto(`${origin}/docs/${slug}`);
          if (viewport.width < 996) {
            const brand = await page.locator('.navbar__brand').boundingBox();
            const search = await page.getByRole('combobox', {name: 'Search', exact: true}).boundingBox();
            assert.ok(brand && search && brand.x + brand.width <= search.x, 'Mobile brand must not overlap search');
          }
          const trigger = page.locator(selector).first();
          if (!slug.startsWith('dsa/')) await expect(page.locator('.docusaurus-mermaid-container svg').first()).toBeVisible();
          await trigger.click();
          const dialog = page.getByRole('dialog');
          await expect(dialog).toBeVisible();
          assert.notEqual(await dialog.evaluate((element) => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)', 'Viewer surface must be opaque');
          const image = dialog.locator('img');
          if (await image.count()) {
            await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true);
          }
          await dialog.getByRole('button', {name: 'Zoom in', exact: true}).click();
          await expect(dialog.getByLabel('Zoom level')).not.toHaveText('100%');
          await dialog.getByRole('button', {name: 'Fit visual', exact: true}).click();
          await expect(dialog.getByLabel('Zoom level')).toHaveText('100%');
          for (let press = 0; press < 8; press++) {
            await page.keyboard.press('Tab');
            assert.ok(await dialog.evaluate((element) => element.contains(document.activeElement)), 'Modal retains keyboard focus');
          }
          await page.screenshot({path: path.join(output, `zoom-${slug.split('/').pop()}-${viewport.width}.png`)});
          await page.keyboard.press('Escape');
          await expect(dialog).toHaveCount(0);
          await expect(trigger).toBeFocused();
          if (slug.startsWith('dsa/')) {
            const slider = page.locator('[aria-roledescription="carousel"]').first();
            await slider.getByRole('button', {name: 'Next step', exact: true}).click();
            await expect(slider).toContainText('Step 2 /');
            await slider.getByRole('button', {name: 'Previous step', exact: true}).click();
            await expect(slider).toContainText('Step 1 /');
          }
          console.log(`PASS visual zoom ${slug} ${viewport.width}px`);
        }
      }
      assert.deepEqual(errors, [], 'Zoom must not raise browser errors');
      assert.deepEqual(missingAssets, [], 'All zoom assets resolve');
      return;
    }
    for (const viewport of [{width: 1280, height: 900}, {width: 375, height: 812}]) {
      await page.setViewportSize(viewport);
      for (const topic of cases) {
        const file = path.join(root, `docs/system-design/${topic.slug}.md`);
        const text = fs.readFileSync(file, 'utf8');
        const expectedDiagrams = [...text.matchAll(/^```mermaid\s*$/gm)].length;
        assert.ok(expectedDiagrams >= 2, `${topic.id}: class and runtime diagrams required`);
        const response = await page.goto(`${origin}/docs/system-design/${topic.slug}`);
        assert.equal(response.status(), 200, topic.id);
        const notes = page.locator('#lld-detailed-notes');
        await expect(notes).toBeVisible();
        await expect(notes.locator('.docusaurus-mermaid-container svg')).toHaveCount(expectedDiagrams, {timeout: 30000});
        await expect(page.getByText('This component crashed', {exact: false})).toHaveCount(0);
        const badAnchors = await notes.locator('a[href^="#"]').evaluateAll((links) =>
          links.map((link) => link.getAttribute('href')).filter((href) =>
            href.length > 1 && !document.getElementById(decodeURIComponent(href.slice(1)))),
        );
        assert.deepEqual(badAnchors, [], `${topic.id}: missing note anchors`);
        if (topic.id !== 'parking-lot') {
          await expect(notes.locator('h2#beginner-start-here')).toHaveCount(1);
          await expect(notes.locator('h2#exactly-how-to-present-this')).toHaveCount(1);
          await expect(notes.locator('h2#original-java-critical-method')).toHaveCount(1);
        }
        const diagrams = await notes.locator('.docusaurus-mermaid-container svg').evaluateAll((elements) =>
          elements.map((element) => ({
            width: element.getBoundingClientRect().width,
            height: element.getBoundingClientRect().height,
            text: element.textContent,
          })),
        );
        assert.ok(diagrams.every((diagram) => diagram.width >= 640 && diagram.height > 0 && !/Syntax error in text/.test(diagram.text)), `${topic.id}: readable nonblank diagrams`);
        for (const theme of ['light', 'dark']) {
          await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${topic.id}: ${viewport.width}px ${theme} page overflow`);
        }
        await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
        await notes.locator('table:visible').first().evaluate((table) => {
          table.scrollIntoView({block: 'start'});
          window.scrollBy(0, -80);
        });
        await page.screenshot({path: path.join(output, `${topic.id}-${viewport.width}-roadmap.png`)});
        await notes.locator('.docusaurus-mermaid-container').first().scrollIntoViewIfNeeded();
        await page.screenshot({path: path.join(output, `${topic.id}-${viewport.width}-runtime.png`)});
        assert.deepEqual(errors, [], `${topic.id}: browser errors`);
        diagramCount += expectedDiagrams;
        pageChecks++;
        console.log(`PASS ${topic.id} ${viewport.width}px: ${expectedDiagrams} diagrams, anchors, themes and screenshots`);
      }
    }
    for (const slug of ['intro', 'sources', 'source-access', 'playbook-method']) {
      const response = await page.goto(`${origin}/docs/system-design/${slug}`);
      assert.equal(response.status(), 200, slug);
      await expect(page.locator('main h1').first()).toBeVisible();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${slug}: mobile overflow`);
      pageChecks++;
      console.log(`PASS ${slug}: offline page and mobile width`);
    }
    assert.deepEqual(missingAssets, [], 'All local build assets must resolve');
    assert.deepEqual(errors, [], 'No browser page errors');
    console.log(`PASS: ${pageChecks} page checks, ${diagramCount} rendered diagram instances, no HTTP server or listening port started`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});