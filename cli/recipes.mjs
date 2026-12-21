import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, writeFileSafe } from './lib/safety.mjs';

const RECIPES_DIR = path.join(ROOT_DIR, 'recipes');

export function listRecipes() {
  return JSON.parse(fs.readFileSync(path.join(RECIPES_DIR, 'index.json'), 'utf8')).recipes;
}

export function copyRecipe(id, outDir = 'src/components') {
  const recipes = listRecipes();
  const match = recipes.find((r) => r.id === id);
  if (!match) {
    throw new Error(`Unknown recipe "${id}". Available: ${recipes.map((r) => r.id).join(', ')}`);
  }
  const source = fs.readFileSync(path.join(RECIPES_DIR, match.file), 'utf8');
  const dest = path.join(outDir, match.file);
  writeFileSafe(dest, source);
  return { id: match.id, file: match.file, deps: match.deps, written: dest };
}

export function runRecipes(flags, subArgs = []) {
  const action = subArgs[0] || 'list';
  if (action === 'list') {
    const recipes = listRecipes();
    if (flags.json) {
      console.log(JSON.stringify({ tool: 'colopha recipes', recipes }, null, 2));
    } else {
      console.log('Colopha React/TSX Production Recipes:');
      for (const r of recipes) {
        const depNote = r.deps.length ? ` (deps: ${r.deps.join(', ')})` : ' (zero deps)';
        console.log(`  - ${r.id.padEnd(16)} ${r.file}${depNote} — ${r.summary}`);
      }
    }
    return recipes;
  }
  if (action === 'add') {
    const id = subArgs[1];
    if (!id) throw new Error('Usage: colopha recipes add <id> [--out src/components]');
    const res = copyRecipe(id, flags.out || 'src/components');
    console.log(JSON.stringify(res, null, 2));
    return res;
  }
  throw new Error(`Unknown recipes action: ${action}. Use "list" or "add <id>".`);
}
