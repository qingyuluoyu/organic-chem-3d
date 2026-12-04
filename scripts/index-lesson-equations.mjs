import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false } });
try {
  const { REACTION_IDS, loadReaction } = await server.ssrLoadModule('/src/data/reactions/index.ts');
  const reactions = await Promise.all(REACTION_IDS.map(loadReaction));
  const index = reactions.flatMap(reaction => [
    { reactionId: reaction.id, equation: reaction.equation },
    ...(reaction.variants ?? []).flatMap(variant => variant.equation ? [
      { reactionId: reaction.id, variantId: variant.id, equation: variant.equation },
    ] : []),
  ]);
  await writeFile(new URL('../src/data/lessonEquations.json', import.meta.url),
    '[\n' + index.map(record => '  ' + JSON.stringify(record)).join(',\n') + '\n]\n', 'utf8');
  console.log('Indexed ' + index.length + ' authored equations.');
} finally {
  await server.close();
}
