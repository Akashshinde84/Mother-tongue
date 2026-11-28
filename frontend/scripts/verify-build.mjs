// Synthetic canaries only: no provider/database connection or real secret inspection.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
if (!process.env.npm_execpath) throw new Error('Run this check with npm run verify:build.');
const canary = 'phase8-backend-only-synthetic-canary';
const build = spawnSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], {
  stdio: 'inherit', env: {...process.env, VITE_API_URL: process.env.VITE_API_URL || '/',
    ANTHROPIC_API_KEY: canary, JWT_SECRET: canary, MONGO_URI: canary},
});
if (build.status !== 0) process.exit(build.status || 1);
function inspect(directory) {
  for (const entry of fs.readdirSync(directory, {withFileTypes:true})) {
    const location = path.join(directory,entry.name);
    if (entry.isDirectory()) inspect(location);
    else if (entry.isFile()) {
      const bytes = fs.readFileSync(location);
      if ([canary,'ANTHROPIC_API_KEY','JWT_SECRET','MONGO_URI'].some(value=>bytes.includes(Buffer.from(value)))) {
        throw new Error('Backend-only configuration appeared in frontend output. Build rejected.');
      }
    }
  }
}
inspect('dist');
console.log('PASS: no synthetic canary or backend secret variable names in built assets.');
