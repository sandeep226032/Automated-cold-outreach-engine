/**
 * Email copy configuration.
 * All outreach content lives here.
 * Available variables:
 * firstName
 * lastName
 * title
 * company
 * senderName
 * senderEmail
 */

const SUBJECT_TEMPLATE =
  'Quick question, {{firstName}}';

/**
 * Build email body.
 *
 * @param {Object} params
 * @param {string} params.firstName
 * @param {string} params.title
 * @param {string} params.company
 * @param {string} params.senderName
 * @param {string} params.senderEmail
 * @returns {string}
 */
function buildEmailBody({
  firstName,
  title,
  company,
  senderName,
  senderEmail,
}) {
  return `Hi ${firstName},

I came across ${company} while researching companies in your space and was impressed by what you're building.

Given your role as ${title}, I thought you'd be the right person to reach out to. We help companies like yours accelerate their growth by solving the exact challenges that teams at your stage face most — faster than building in-house and without the usual integration headaches.

Would you be open to a quick 15-minute call this week to see if there's a fit?

Best,
${senderName}
${senderEmail}`;
}

/**
 * Build email subject.
 *
 * @param {Object} params
 * @param {string} params.firstName
 * @returns {string}
 */
function buildSubject({ firstName }) {
  return SUBJECT_TEMPLATE.replace(
    '{{firstName}}',
    firstName
  );
}

export {
  buildEmailBody,
  buildSubject,
};