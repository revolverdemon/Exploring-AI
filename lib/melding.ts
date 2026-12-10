// Een fout die de bezoeker mag lezen.
export class Melding extends Error {}

export type Status = { fout?: string; waarden?: Record<string, string> };

// Voert werk uit en maakt van een Melding een nette fouttekst.
export async function metMelding(werk: () => Promise<void>): Promise<Status> {
  try { await werk(); return {}; } catch (e) {
    if (e instanceof Melding) return { fout: e.message };
    throw e;
  }
}
