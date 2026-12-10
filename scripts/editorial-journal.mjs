import { open, readFile, unlink } from 'node:fs/promises';
import { proposeRevision } from './editorial-engine.mjs';

/** Offline dry run. The original data source is never written by this process. */
export async function runEditorialBatch(input, journalPath) {
  const lockPath = journalPath + '.lock';
  const lock = await open(lockPath, 'wx', 0o600);
  try {
    const content = await readFile(journalPath, 'utf8').catch(error => {
      if (error.code === 'ENOENT') return '';
      throw error;
    });
    const revisions = new Map();
    for (const line of content.split('\n').filter(Boolean)) {
      const revision = JSON.parse(line);
      const key = revision.uuid + ':' + revision.operation;
      const previous = revisions.get(key);
      if (revision.revision !== (previous?.revision ?? 0) + 1 || revision.previousHash !== (previous?.hash ?? null)) throw Error('invalid_journal_chain');
      revisions.set(key, revision);
    }
    const result = [];
    const file = await open(journalPath, 'a', 0o600);
    try {
      for (const item of input) {
        const key = item.uuid + ':' + item.operation;
        const proposal = proposeRevision({ ...item, previous: revisions.get(key), priorTexts: [...revisions.values()] });
        if (proposal.revision) {
          await file.appendFile(JSON.stringify(proposal) + '\n', 'utf8');
          revisions.set(key, proposal);
        }
        result.push({ uuid:proposal.uuid, operation:proposal.operation, status:proposal.status, revision:proposal.revision });
      }
      await file.sync();
    } finally {
      await file.close();
    }
    return result;
  } finally {
    try { await lock.close(); } finally { await unlink(lockPath); }
  }
}
