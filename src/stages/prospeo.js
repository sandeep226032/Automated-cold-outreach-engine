import axios from 'axios';
import axiosRetry from 'axios-retry';

import logger from '../utils/logger.js';
import limiters from '../utils/rateLimiter.js';
import { withRetry } from '../utils/retry.js';
import { saveCsv } from '../utils/csv.js';
import config from '../config/env.js';

const limiter = limiters.prospeo;

// ── HTTP Client ──────────────────────────────────────────────────────────────

const client = axios.create({
  baseURL: 'https://api.prospeo.io',
  headers: {
    'X-KEY': config.PROSPEO_API_KEY,
    'Content-Type': 'application/json',
  },
  timeout: 20_000,
});

// axiosRetry(client, {
//   retries: 3,
//   retryDelay: axiosRetry.exponentialDelay,
//   retryCondition: (err) =>
//     axiosRetry.isNetworkOrIdempotentRequestError(err) ||
//     err?.response?.status === 429,
// });

// ── Seniority Filter ─────────────────────────────────────────────────────────





// ── Main Export ──────────────────────────────────────────────────────────────

export async function runProspeo(domains) {
  logger.stage(
    2,
    'Prospeo — Decision-Maker Surfacing'
  );

  logger.info(
    `Processing ${domains.length} domains...`
  );

  const allContacts = [];

  for (const domain of domains) {
    logger.info(
      `  Searching ${domain}...`
    );

    try {
      const contacts =
        await limiter.schedule(() =>
          withRetry(
            () =>
              fetchContactsForDomain(
                domain
              ),
            {
              retries: 3,
              label: `Prospeo(${domain})`,
            }
          )
        );

      logger.success(
        `  └─ ${contacts.length} decision-maker(s) found at ${domain}`
      );

      allContacts.push(...contacts);
    } catch (err) {
      const apiError = err.response?.data;
      const errorMsg = apiError?.filter_error || apiError?.error_code || err.message;
      
      logger.error(
        `  └─ Failed for ${domain}: ${errorMsg}`
      );
    }
  }

  if (allContacts.length === 0) {
    logger.warn(
      'No contacts found across any domain.'
    );
  } else {
    logger.success(
      `Total: ${allContacts.length} decision-makers across ${domains.length} companies`
    );
  }

  await saveCsv(
    'stage2_contacts.csv',
    [
      'name',
      'title',
      'company',
      'domain',
      'email',
      'linkedinUrl',
    ],
    allContacts
  );

  logger.info(
    'Saved → output/stage2_contacts.csv'
  );

  return allContacts;
}

// ── Internal ────────────────────────────────────────────────────────────────

async function fetchContactsForDomain(
  domain
) {
  const { data } = await client.post(
    '/search-person',
    {
      page: 1,
      filters: {
        person_search: {
          include: [domain],
          match_mode: 'SMART',
        },
        person_seniority: {
          include: [
            'Founder/Owner',
            'C-Suite',
            'Vice President',
            'Partner',
            'Director',
            'Head',
          ],
        },
        max_person_per_company: config.PROSPEO_MAX_PER_COMPANY || 5,
      },
    }
  );

  if (data?.error) {
    const errorMsg = data.filter_error || data.error_code || 'Unknown Prospeo API error';
    throw new Error(`Prospeo API Error (${data.error_code}): ${errorMsg}`);
  }

  const people = data?.results ?? [];

  if (!Array.isArray(people))
    return [];

  const contacts = [];

  for (const item of people) {
    const person = item.person;
    if (!person) continue;

    const title = person.current_job_title ?? '';

    // No need to manually check title seniority here as we use Prospeo filters
    const fullName = person.full_name ??
      `${person.first_name ?? ''} ${person.last_name ?? ''}`.trim();

    contacts.push({
      firstName: person.first_name ?? '',
      lastName: person.last_name ?? '',
      name: fullName,
      title,
      company: item.company?.name ?? domain,
      domain,
      linkedinUrl: person.linkedin_url || '',
    });
  }

  // ── Step 2: Enrich contacts with emails ──
  const enrichedContacts = [];
  if (contacts.length > 0) {
    logger.info(`    Found ${contacts.length} leads. Enriching with emails...`);

    for (const contact of contacts) {
      try {
        const enriched = await withRetry(
          () => enrichContact(contact),
          { retries: 2, label: `Enrich(${contact.name})` }
        );

        if (enriched.email) {
          logger.success(`    ✓ ${contact.name} → ${enriched.email}`);
          enrichedContacts.push(enriched);
        } else {
          logger.warn(`    ✗ ${contact.name} — no email found`);
        }
      } catch (err) {
        logger.error(`    ! Failed to enrich ${contact.name}: ${err.message}`);
      }
    }
  }

  return enrichedContacts;
}

async function enrichContact(contact) {
  const { data } = await client.post('/enrich-person', {
    data: {
      linkedin_url: contact.linkedinUrl,
      first_name: contact.firstName,
      last_name: contact.lastName,
      company_name: contact.company,
      company_website: contact.domain
    }
  });

  if (data?.error) {
    return { ...contact, email: null };
  }

  return {
    ...contact,
    email: data.person?.email?.email || null,
    emailStatus: data.person?.email?.status || null
  };
}

function normaliseLinkedinUrl(url) {
  if (!url) return '';

  if (url.startsWith('http'))
    return url;

  return `https://linkedin.com/in/${url}`;
}
