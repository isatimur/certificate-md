#!/usr/bin/env node
// Entry point for `npx certificate-md`. The engine lives inside the skill folder
// so a skill installed on its own (skills.sh, plugin) carries the same CLI.
import { main } from '../skills/certificate-md/scripts/certificate-md.mjs';

main().catch((e) => {
  process.stderr.write(`${e.stack || e}\n`);
  process.exit(1);
});
