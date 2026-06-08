import axios from "axios";
import axiosRetry from "axios-retry";

import logger from "../utils/logger.js";
import limiters from "../utils/rateLimiter.js";
import { withRetry } from "../utils/retry.js";
import { saveCsv } from "../utils/csv.js";
import config from "../config/env.js";

// ── HTTP Client ──────────────────────────────────────────────────────────────
const client = axios.create({
  baseURL: "https://api.ocean.io/v3",
  headers: {
    "X-Api-Token": config.OCEAN_API_KEY,
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 20_000,
});

axiosRetry(client, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) =>
    axiosRetry.isNetworkOrIdempotentRequestError(error) ||
    error?.response?.status === 429,
});

// ── Main Function ────────────────────────────────────────────────────────────

/**
 * Finds lookalike companies for a seed domain.
 * @param {string} seedDomain
 * @returns {Promise<string[]>}
 */
export async function runOcean(seedDomain) {
  logger.stage(1, "Ocean.io — Lookalike Company Discovery");
  logger.info(`Seed domain: ${seedDomain}`);

  const domains = await limiters.ocean.schedule(() =>
    withRetry(
      () => fetchLookalikes(seedDomain),
      {
        retries: 3,
        label: `Ocean.io lookalikes(${seedDomain})`,
      }
    )
  );

  if (domains.length === 0) {
    logger.warn(
      "Ocean.io returned 0 lookalike companies. Check your seed domain or API key."
    );
  } else {
    logger.success(`Found ${domains.length} lookalike companies:`);

    domains.forEach((domain) => {
      logger.info(` • ${domain}`);
    });
  }

  await saveCsv(
    "stage1_domains.csv",
    ["domain"],
    domains.map((domain) => ({
      domain,
    }))
  );

  logger.info("Saved → output/stage1_domains.csv");

  return domains;
}

// ── Internal Helper ──────────────────────────────────────────────────────────

async function fetchLookalikes(seedDomain) {
  const { data } = await client.post("/search/companies", {
    size: config.OCEAN_MAX_RESULTS || 50,
    companiesFilters: {
      lookalikeDomains: [seedDomain],
    },
  });
  
  const companies = data?.companies ?? [];


  if (!Array.isArray(companies)) {
    throw new Error(
      `Unexpected Ocean.io response shape: ${JSON.stringify(data).slice(
        0,
        200
      )}`
    );
  }

  const seen = new Set([seedDomain.toLowerCase()]);
  const domains = [];

  for (const item of companies) {
    const company = item.company;
    const domain = (company?.domain ?? company?.website ?? "")
      .replace(/^https?:\/\//, "")
      .replace(/\/$/, "")
      .toLowerCase();

    if (domain && !seen.has(domain)) {
      seen.add(domain);
      domains.push(domain);
    }
  }

  return domains;
}
