#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';

import logger from './utils/logger.js';

import { runOcean } from './stages/ocean.js';
import { runProspeo } from './stages/prospeo.js';
import { checkpoint } from './stages/checkpoint.js';
import { runBrevo } from './stages/brevo.js';

// ── CLI Definition ───────────────────────────────────────────────────────────

const program = new Command();

program
  .name('outreach-pipeline')
  .description(
    'Automated cold-outreach pipeline: seed domain → outreach emails'
  )
  .version('1.0.0');

program
  .command('run')
  .description('Run the full pipeline end-to-end')
  .requiredOption(
    '-s, --seed <domain>',
    'Seed company domain, e.g. stripe.com'
  )
  .option(
    '--dry-run',
    'Compose but do not send emails'
  )
  .option(
    '--skip-checkpoint',
    'Skip safety confirmation prompt'
  )
  .action(async (options) => {

    if (options.dryRun) {
      process.env.DRY_RUN = 'true';
    }

    if (options.skipCheckpoint) {
      process.env.SKIP_CHECKPOINT = 'true';
    }

    await runPipeline(options.seed);
  });

program.parse(process.argv);

// ── Main Pipeline ────────────────────────────────────────────────────────────

async function runPipeline(seedDomain) {

  const startTime = Date.now();

  printBanner(seedDomain);

  let domains;
  let contacts; // Now contains emails from Prospeo
  let sendResults;

  // Stage 1: Ocean.io - Find lookalike companies
  try {
    domains = await runOcean(seedDomain);
  } catch (err) {
    logger.error('Stage 1 (Ocean.io) failed fatally:', err.message);
    process.exit(1);
  }

  if (domains.length === 0) {
    logger.warn('No lookalike companies found.');
    process.exit(0);
  }

  // Stage 2: Prospeo - Find decision-makers & resolve emails
  try {
    contacts = await runProspeo(domains);
  } catch (err) {
    logger.error('Stage 2 (Prospeo) failed fatally:', err.message);
    process.exit(1);
  }

  if (contacts.length === 0) {
    logger.warn('No decision-makers with emails found.');
    process.exit(0);
  }

  // Safety Checkpoint
  const proceed = await checkpoint(contacts, seedDomain);
  if (!proceed) {
    process.exit(0);
  }

  // Stage 3: Brevo - Send personalized emails
  try {
    sendResults = await runBrevo(contacts);
  } catch (err) {
    logger.error('Stage 3 (Brevo) failed fatally:', err.message);
    process.exit(1);
  }

  printSummary({
    seedDomain,
    domains,
    contacts,
    sendResults,
    startTime,
  });
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function printBanner(
  seedDomain
) {
  console.log(
    '\n' +
      chalk.bold.white(
        '╔══════════════════════════════════════════════╗'
      )
  );

  console.log(
    chalk.bold.white(
      '║      AUTOMATED COLD-OUTREACH PIPELINE        ║'
    )
  );

  console.log(
    chalk.bold.white(
      '╚══════════════════════════════════════════════╝'
    )
  );

  console.log(
    chalk.gray(
      `  Seed domain : ${chalk.white(
        seedDomain
      )}`
    )
  );

  console.log(
    chalk.gray(
      `  Started at  : ${new Date().toLocaleString()}`
    )
  );

  console.log(
    chalk.gray(
      `  Dry run     : ${
        process.env.DRY_RUN ===
        'true'
          ? chalk.yellow('YES')
          : chalk.green('NO')
      }`
    )
  );

  console.log('');
}

function printSummary({
  seedDomain,
  domains,
  contacts,
  sendResults,
  startTime,
}) {

  const elapsed =
    ((Date.now() - startTime) / 1000).toFixed(1);

  const sent =
    sendResults.filter((r) => r.sent).length;

  console.log(
    '\n' + chalk.bold.white('━━━ PIPELINE COMPLETE ━━━')
  );

  console.log(
    chalk.gray(`Seed domain         : ${seedDomain}`)
  );

  console.log(
    chalk.gray(`Lookalike companies : ${domains.length}`)
  );

  console.log(
    chalk.gray(`Leads with emails   : ${contacts.length}`)
  );

  console.log(
    chalk.gray(`Emails sent         : ${sent}`)
  );

  console.log(
    chalk.gray(
      `Time elapsed        : ${elapsed}s`
    )
  );

  console.log(
    chalk.gray(
      `Output files        : ./output`
    )
  );

  console.log('');

  console.log(
    chalk.bold.green(
      '✓ Pipeline finished successfully.'
    )
  );

  console.log('');
}