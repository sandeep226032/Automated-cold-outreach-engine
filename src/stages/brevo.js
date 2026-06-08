import nodemailer from 'nodemailer';

import logger from '../utils/logger.js';
import limiters from '../utils/rateLimiter.js';
import { withRetry } from '../utils/retry.js';
import { saveCsv } from '../utils/csv.js';

import {
  buildEmailBody,
  buildSubject,
} from '../config/prompts.js';

import config from '../config/env.js';

const limiter = limiters.brevo;

// ── SMTP Transporter ─────────────────────────────────────────────────────────

const transporter = nodemailer.createTransport({
  host: config.SMTP_HOST,
  port: config.SMTP_PORT,
  secure: config.SMTP_PORT === 465,
  auth: {
    user: config.SMTP_USER,
    pass: config.SMTP_PASS,
  },
});

// ── Main export ───────────────────────────────────────────────────────────────
/**
 * @param {any[]} contacts
 * @returns {Promise<any[]>}
 */
export async function runBrevo(contacts) {
  logger.stage(4, 'Brevo — Personalized Outreach (SMTP)');

  if (config.DRY_RUN) {
    logger.warn('DRY RUN MODE — emails will be composed but NOT sent.');
  }

  // Verify connection at the start
  if (!config.DRY_RUN) {
    try {
      await transporter.verify();
      logger.success('Brevo SMTP — Connection verified');
    } catch (err) {
      logger.error(`Brevo SMTP — Connection failed: ${err.message}`);
      throw err;
    }
  }

  logger.info(`Sending to ${contacts.length} contacts...`);

  const results = [];

  for (const contact of contacts) {
    if (!contact.email) {
      logger.warn(`  Skipping ${contact.name} — no email address`);
      continue;
    }

    const subject  = buildSubject({ firstName: contact.firstName });
    const textBody = buildEmailBody({
      firstName:   contact.firstName,
      title:       contact.title,
      company:     contact.company,
      senderName:  config.SENDER_NAME,
      senderEmail: config.SENDER_EMAIL,
    });

    if (config.DRY_RUN) {
      logger.info(`  [DRY RUN] Would send to ${contact.name} <${contact.email}>`);
      logger.debug(`  Subject: ${subject}`);
      results.push({ name: contact.name, email: contact.email, company: contact.company, sent: true, dryRun: true });
      continue;
    }

    try {
      const info = await limiter.schedule(() =>
        withRetry(
          () => sendViaSmtp({ contact, subject, textBody }),
          { retries: 3, label: `SMTP(${contact.email})` }
        )
      );

      logger.success(`  ✓ Sent → ${contact.name} <${contact.email}>`);
      results.push({ name: contact.name, email: contact.email, company: contact.company, sent: true, messageId: info.messageId });
    } catch (err) {
      logger.error(`  ✗ Failed → ${contact.name} <${contact.email}>: ${err.message}`);
      results.push({ name: contact.name, email: contact.email, company: contact.company, sent: false, error: err.message });
    }
  }

  const sentCount   = results.filter((r) => r.sent).length;
  const failedCount = results.filter((r) => !r.sent && !r.dryRun).length;
  logger.success(`Sent: ${sentCount} | Failed: ${failedCount}`);

  await saveCsv(
    'stage4_results.csv',
    ['name', 'email', 'company', 'sent', 'messageId', 'error'],
    results
  );
  logger.info('Saved → output/stage4_results.csv');

  return results;
}

// ── Internal: SMTP Send ───────────────────────────────────────────────────────
async function sendViaSmtp({ contact, subject, textBody }) {
  return await transporter.sendMail({
    from: `"${config.SENDER_NAME}" <${config.SENDER_EMAIL}>`,
    to: contact.email,
    subject: subject,
    text: textBody,
  });
}

