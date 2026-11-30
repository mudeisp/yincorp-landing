import { readFile, writeFile } from 'node:fs/promises';

const production = 'https://www.yincorp.com.br';
const [origin = production, output = 'resale-rollout.json', previous] = process.argv.slice(2);
const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const auth = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const headers = auth && origin !== production ? { 'x-vercel-protection-bypass': auth } : {};
const get = async path => fetch(new URL(path, origin), { headers, redirect: 'manual', signal: AbortSignal.timeout(20000) });
const attr = (tag, key) => new RegExp(`\\b${key}=["']([^"']*)["']`, 'i').exec(tag)?.[1] || '';
const loc = body => [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
const xml = async path => {
  const response = await get(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return loc(await response.text());
};
const index = await xml('/sitemap.xml');
const children = index.filter(path => /\/imoveis-\d+\.xml$/.test(path));
if (!children.length) throw new Error('Sitemap de imóveis ausente');
const inventory = new Set((await Promise.all(children.map(xml))).flat());
const portal = new Set(await xml('/sitemap-portal.xml'));
const baseline = previous ? JSON.parse(await readFile(previous, 'utf8')) : null;
const launches = [
  '/sp/sao-paulo/empreendimento/horacio-lafer-autoria--orulo-82914',
  '/sp/sao-paulo/empreendimento/tuca-residencial--orulo-31196',
  '/sp/sao-paulo/empreendimento/neo-estilo--orulo-69893',
  '/sp/sao-paulo/empreendimento/mandarim-the-legend--orulo-46939',
];
const campaign = 'utm_source=google&utm_medium=cpc&utm_campaign=validacao-template&gclid=fixture&gbraid=fixture&wbraid=fixture';
const pilot = [...inventory].find(path => path.endsWith('31b952cf-e3e8-4cd9-a072-64adc1052842'));
const aliases = config.redirects.map(item => item.source).filter(path => !/[:(*]/.test(path));
const routes = [...new Set([...inventory, ...(baseline?.inventory || []), ...launches,
  '/', '/sp', '/es/vitoria/investimento-airbnb', '/sp/empreendimentos/arizona-1002',
  '/sp/empreendimentos/mandarim-the-legend/lucas.schoch', ...aliases, ...[pilot, launches[0]].filter(Boolean).map(path => `${path}?${campaign}`),
  ...(pilot ? [`${pilot.replace(/\/imovel\/.*--/, '/imovel/alias--')}?${campaign}`] : [])])].sort();

const inspect = async path => {
  const request = await get(path);
  const body = await request.text();
  const tags = body.match(/<(?:meta|link)\b[^>]*>/gi) || [];
  const canonical = tags.filter(tag => attr(tag, 'rel') === 'canonical').map(tag => attr(tag, 'href'));
  const meta = key => attr(tags.find(tag => attr(tag, 'name') === key || attr(tag, 'property') === key) || '', 'content');
  const schema = [...body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, value]) => JSON.parse(value));
  const destination = request.headers.get('location');
  const target = destination ? new URL(destination, origin) : new URL(path, origin);
  const final = target.origin === origin && destination ? await fetch(target, { headers, redirect: 'follow', signal: AbortSignal.timeout(20000) }) : null;
  if (final) await final.body?.cancel();
  const local = value => value?.startsWith(origin) ? value.slice(origin.length) : value;
  return { path, status: request.status, destination: destination ? local(target.href) : null, finalStatus: final?.status ?? request.status,
    finalUrl: local(final?.url || target.href), canonical, robots: meta('robots'),
    xrobots: request.headers.get('x-robots-tag') || '', title: /<title>([^<]*)<\/title>/.exec(body)?.[1] || '',
    description: meta('description'), ogUrl: meta('og:url'), schema,
    sitemap: inventory.has(path), sitemapPortal: portal.has(path) };
};
const rows = [];
for (let offset = 0; offset < routes.length; offset += 6) {
  rows.push(...await Promise.all(routes.slice(offset, offset + 6).map(async path => {
    try { return await inspect(path); }
    catch { try { return await inspect(path); } catch (error) { return { path, error: error.message }; } }
  })));
}
const differences = [];
if (baseline) {
  const byPath = new Map(baseline.rows.map(row => [row.path, row]));
  for (const row of rows) {
    const old = byPath.get(row.path);
    if (!old || old.error || row.error) { differences.push({ path: row.path, field: 'coverage', before: old?.error, after: row.error }); continue; }
    for (const field of ['status', 'destination', 'finalStatus', 'finalUrl', 'canonical', 'title', 'description', 'ogUrl', 'schema', 'sitemap', 'sitemapPortal']) {
      if (JSON.stringify(row[field]) !== JSON.stringify(old[field])) differences.push({ path: row.path, field });
    }
    for (const field of ['robots', 'xrobots']) {
      if (row[field] === old[field]) continue;
      if (origin !== production && /noindex/i.test(row[field])) continue;
      differences.push({ path: row.path, field });
    }
  }
}
const errors = rows.filter(row => row.error);
await writeFile(output, JSON.stringify({ origin, checkedAt: new Date().toISOString(), inventory: [...inventory].sort(), rows, differences, errors }, null, 2));
console.log(JSON.stringify({ inventory: inventory.size, checked: rows.length, differences: differences.length, errors: errors.length }));
if (differences.length || errors.length) process.exitCode = 1;
