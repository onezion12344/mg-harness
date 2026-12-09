/**
 * CLI: node scripts/compile.ts [input] [outDir]
 *
 * Defaults to demos/ai-history/VIDEO-SCRIPT.md and build/. Run from the repo
 * root; all paths in the script are resolved relative to it.
 */
import {compile} from '../src/compiler/compile.ts';

const args = process.argv.slice(2);
const inputPath = args[0] ?? 'demos/ai-history/VIDEO-SCRIPT.md';
const outDir = args[1] ?? 'build';

try {
  const result = compile({inputPath, outDir, rootDir: process.cwd()});
  console.log(result.summary);
  for (const warning of result.warnings) {
    console.warn(`warning: ${warning}`);
  }
} catch (error) {
  console.error(`compile failed: ${(error as Error).message}`);
  process.exit(1);
}
