import { createHash } from 'node:crypto';

export const ENGINE_VERSION = 'yincorp-editorial-v1';
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const blocked = /https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?55\s*)?\(?\d{2}\)?[\s.-]*9?\d{4}[\s.-]*\d{4}|<[^>]+>/i;
const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim();
const textHash = text => createHash('sha256').update(text).digest('hex');
const formatter = new Intl.NumberFormat('pt-BR');
const approvedFeatures = new Map([
  ['AGUA_QUENTE','água quente'],['AREA_SERVICO','área de serviço'],['CLOSET','closet'],
  ['GAS_ENCANADO','gás encanado'],['SACADA','sacada'],['MOVEIS_PLANEJADOS','móveis planejados'],
  ['AR_CONDICIONADO_CENTRAL','ar-condicionado central'],['HALL_PRIVATIVO','hall privativo'],
]);
const stringFields = new Set(['city','neighborhood']);
const numberFields = new Set(['area','bedrooms','bathrooms','suites','parking_spaces']);
const safeLabel = value => typeof value==='string' && /^[\p{L}\p{M}\d .'-]{2,80}$/u.test(value.trim()) && !blocked.test(value);

function verifiedFacts(input) {
  const seen = new Set();
  const facts = [];
  for (const item of input) {
    const { field, value, source, sourcePath, observedAt } = item;
    if (seen.has(field) || !source?.trim() || !sourcePath?.trim() || !Number.isFinite(Date.parse(observedAt))) continue;
    if (stringFields.has(field) && safeLabel(value)) facts.push({field,value:value.trim(),source,sourcePath,observedAt});
    else if (numberFields.has(field) && typeof value==='number' && Number.isFinite(value) && value>0 && (field==='area'||Number.isInteger(value))) facts.push({field,value,source,sourcePath,observedAt});
    else if (field==='features' && Array.isArray(value)) {
      const values = [...new Set(value.filter(key=>approvedFeatures.has(key)))].sort();
      if (values.length) facts.push({field,value:values,source,sourcePath,observedAt});
    }
    if (facts.at(-1)?.field===field) seen.add(field);
  }
  return facts.sort((left,right)=>left.field.localeCompare(right.field));
}

function compose(facts) {
  const r=Object.fromEntries(facts.map(fact=>[fact.field,fact.value]));
  if (!r.area || !r.city || !r.neighborhood) return '';
  const count = (value,singular,plural) => value ? formatter.format(value)+' '+(value===1?singular:plural) : '';
  const rooms = [
    count(r.bedrooms,'dormitório','dormitórios'),count(r.bathrooms,'banheiro','banheiros'),
    r.suites && r.bedrooms && r.suites<=r.bedrooms ? count(r.suites,'suíte','suítes') : '',
    count(r.parking_spaces,'vaga','vagas')
  ].filter(Boolean);
  const features = (r.features||[]).map(key=>approvedFeatures.get(key));
  if (rooms.length<2 && !features.length) return '';
  const list = values => new Intl.ListFormat('pt-BR').format(values);
  return [`Imóvel de ${formatter.format(r.area)} m² em ${r.neighborhood}, ${r.city}.`,
    rooms.length ? `O cadastro registra ${list(rooms)}.` : '',
    features.length ? `Entre os itens informados estão ${list(features)}.` : ''].filter(Boolean).join(' ');
}

export function proposeRevision({ uuid, operation, originalLookup, facts=[], previous, priorTexts=[] }) {
  if (!UUID.test(uuid||'') || !['sale','rent'].includes(operation)) throw Error('invalid_identity');
  if (previous && (previous.uuid!==uuid || previous.operation!==operation || !Number.isInteger(previous.revision) || previous.revision<1 || !/^[a-f0-9]{64}$/.test(previous.hash))) throw Error('invalid_previous_revision');
  if (!['found','checked_absent'].includes(originalLookup?.status) || !originalLookup.source?.trim() ||
    !originalLookup.sourcePath?.trim() || !Number.isFinite(Date.parse(originalLookup.observedAt))) {
    return {uuid,operation,status:'source_review_needed'};
  }
  const evidence = {source:originalLookup.source,sourcePath:originalLookup.sourcePath,observedAt:originalLookup.observedAt,
    lookup:originalLookup.status};
  const original = originalLookup.status==='found' ? originalLookup.text : undefined;
  if (originalLookup.status==='found' && (typeof original!=='string'||!original.trim()||blocked.test(original))) return {uuid,operation,status:'original_review_needed'};
  const provenance = original===undefined ? verifiedFacts(facts) : [];
  const text = original===undefined ? compose(provenance) : original.trim();
  if (!text) return {uuid,operation,status:'insufficient_verified_facts'};
  const fingerprint = textHash(normalize(text));
  const duplicate = priorTexts.some(entry=>entry.uuid!==uuid && typeof entry.text==='string' && (entry.fingerprint || textHash(normalize(entry.text)))===fingerprint);
  const originalHash = original===undefined ? null : textHash(original);
  const edition = {uuid,operation,engine:ENGINE_VERSION,kind:original===undefined?'enrichment':'original_recovery',text,
    fingerprint,originalHash,evidence,provenance};
  const hash = textHash(JSON.stringify(edition));
  if (hash===previous?.hash) return {uuid,operation,status:'unchanged',hash};
  return {...edition,hash,revision:(previous?.revision??0)+1,previousHash:previous?.hash??null,
    status:duplicate?'duplicate_review_needed':'editorial_review_needed'};
}
