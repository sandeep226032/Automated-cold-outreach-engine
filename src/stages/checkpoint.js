import inquirer from 'inquirer';
import chalk from 'chalk';

import config from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * Displays a summary table and prompts the user to confirm before sending.
 *
 * @param {Array} contacts
 * @param {string} seedDomain
 * @returns {Promise<boolean>}
 */
async function checkpoint(
  contacts,
  seedDomain
) {
  if (config.SKIP_CHECKPOINT) {
    logger.warn(
      'Safety checkpoint skipped (SKIP_CHECKPOINT=true)'
    );
    return true;
  }

  console.log(
    '\n' +
      chalk.bold.yellow(
        '━━━  SAFETY CHECKPOINT  ━━━'
      )
  );

  console.log(
    chalk.gray(
      `Seed domain: ${seedDomain}`
    )
  );

  console.log(
    chalk.gray(
      `Sender:      ${config.SENDER_NAME} <${config.SENDER_EMAIL}>`
    )
  );

  console.log(
    chalk.gray(
      `Mode:        ${
        config.DRY_RUN
          ? 'DRY RUN (no emails sent)'
          : 'LIVE'
      }`
    )
  );

  console.log('');
  console.log(
    chalk.bold(
      `About to send ${contacts.length} email(s):`
    )
  );
  console.log('');

  const maxName = Math.max(
    4,
    ...contacts.map(
      (contact) => contact.name.length
    )
  );

  const maxTitle = Math.max(
    5,
    ...contacts.map(
      (contact) => contact.title.length
    )
  );

  const maxCompany = Math.max(
    7,
    ...contacts.map(
      (contact) =>
        contact.company.length
    )
  );

  const header = [
    chalk.gray('#'.padEnd(4)),
    chalk.gray(
      'NAME'.padEnd(maxName + 2)
    ),
    chalk.gray(
      'TITLE'.padEnd(maxTitle + 2)
    ),
    chalk.gray(
      'COMPANY'.padEnd(maxCompany + 2)
    ),
    chalk.gray('EMAIL'),
  ].join('');

  console.log(header);

  console.log(
    chalk.gray(
      '─'.repeat(
        header.replace(
          /\x1b\[[0-9;]*m/g,
          ''
        ).length
      )
    )
  );

  contacts.forEach(
    (contact, index) => {
      console.log(
        [
          chalk.white(
            String(index + 1).padEnd(4)
          ),

          chalk.white(
            contact.name.padEnd(
              maxName + 2
            )
          ),

          chalk.gray(
            contact.title.padEnd(
              maxTitle + 2
            )
          ),

          chalk.gray(
            contact.company.padEnd(
              maxCompany + 2
            )
          ),

          chalk.cyan(contact.email),
        ].join('')
      );
    }
  );

  console.log('');

  const { confirmed } =
    await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirmed',

        message: config.DRY_RUN
          ? 'Proceed with DRY RUN (no emails will actually be sent)?'
          : `Send ${contacts.length} outreach email(s)? THIS IS IRREVERSIBLE.`,

        default: false,
      },
    ]);

  if (!confirmed) {
    logger.warn(
      'Cancelled by user. No emails sent.'
    );
    return false;
  }

  logger.info(
    'Confirmed. Proceeding to send...'
  );

  return true;
}

export { checkpoint };