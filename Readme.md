# Outreach Pipeline

Automated cold-outreach engine. One domain in → lookalike companies → decision-makers → verified emails → personalized outreach sent.

```
company.domain  →  Ocean.io  →  Prospeo  →  Eazyreach  →  Brevo
     (seed)        lookalikes   contacts     emails       sent ✓
```

---

## Prerequisites

- Node.js 18+
- Accounts + API keys for: Ocean.io, Prospeo,  Brevo
- A verified sender email in Brevo (must match `SENDER_EMAIL` in `.env`)

---

## Setup

```bash
# 1. Clone and install
git clone <repo>
cd outreach-pipeline
npm install

# 2. Configure environment
cp .env.example .env
# Open .env and fill in all API keys

# 3. Run tests (no API calls, all mocked)

```

---

## Usage

```bash
# Full pipeline — will prompt for confirmation before sending
node src/index.js run --seed stripe.com

# Dry run — compose emails but don't send
node src/index.js run --seed stripe.com --dry-run

# Skip the safety checkpoint (not recommended)
node src/index.js run --seed stripe.com --skip-checkpoint
```

---

## Output files

Every stage saves a CSV to `./output/` so a crash at any point doesn't lose work:

| File | Contents |
|---|---|
| `output/stage1_domains.csv` | Lookalike company domains from Ocean.io |
| `output/stage2_contacts.csv` | Decision-makers with LinkedIn URLs |
| `output/stage3_emails.csv` | Contacts with verified emails |
| `output/stage4_results.csv` | Send status per contact |

---

## Project structure

```
outreach-pipeline/
├── src/
│   ├── index.js              # CLI entry point + orchestrator
│   ├── config/
│   │   ├── env.js            # Zod-validated env config
│   │   └── prompts.js        # Email copy (subject + body templates)
│   ├── stages/
│   │   ├── ocean.js          # Stage 1: lookalike discovery
│   │   ├── prospeo.js        # Stage 2: decision-maker surfacing and email finding
│   │       
│   │   ├── checkpoint.js     # Safety confirmation prompt
│   │   └── brevo.js          # Stage 4: email sending
│   └── utils/
│       ├── logger.js         # Coloured console logger
│       ├── retry.js          # Exponential backoff retry
│       ├── rateLimiter.js    # Per-API Bottleneck limiters
│       └── csv.js            # Intermediate result saves
├
├── output/                   # Auto-created on first run
├── .env.example
├── .gitignore
└── package.json
```

---

## Customising the email copy

Edit `src/config/prompts.js`. The `buildEmailBody()` function receives:
- `firstName`, `title`, `company` — from the contact
- `senderName`, `senderEmail` — from `.env`

---

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `OCEAN_API_KEY` | ✓ | — | Ocean.io API key |
| `PROSPEO_API_KEY` | ✓ | — | Prospeo API key |

| `BREVO_API_KEY` | ✓ | — | Brevo API key |
| `SENDER_EMAIL` | ✓ | — | Verified sender email in Brevo |
| `SENDER_NAME` | ✓ | — | Sender display name |
| `OCEAN_MAX_RESULTS` | | `10` | Max lookalike companies |
| `PROSPEO_MAX_PER_COMPANY` | | `3` | Max contacts per domain |

| `SKIP_CHECKPOINT` | | `false` | Skip safety prompt |
| `DRY_RUN` | | `false` | Don't actually send emails |