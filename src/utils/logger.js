import chalk from 'chalk';

const LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel =
  LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;

function ts() {
  return new Date()
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
}

const logger = {
  debug(...args) {
    if (currentLevel <= LEVELS.debug) {
      console.log(
        chalk.gray(`[${ts()}] [DBG]`),
        ...args
      );
    }
  },

  info(...args) {
    if (currentLevel <= LEVELS.info) {
      console.log(
        chalk.cyan(`[${ts()}] [INF]`),
        ...args
      );
    }
  },

  success(...args) {
    if (currentLevel <= LEVELS.info) {
      console.log(
        chalk.green(`[${ts()}] [OK ]`),
        ...args
      );
    }
  },

  warn(...args) {
    if (currentLevel <= LEVELS.warn) {
      console.log(
        chalk.yellow(`[${ts()}] [WRN]`),
        ...args
      );
    }
  },

  error(...args) {
    if (currentLevel <= LEVELS.error) {
      console.error(
        chalk.red(`[${ts()}] [ERR]`),
        ...args
      );
    }
  },

  stage(num, name) {
    console.log(
      '\n' +
        chalk.bold.white(
          `━━━  Stage ${num}: ${name}  ━━━`
        )
    );
  },

  divider() {
    console.log(
      chalk.gray('─'.repeat(60))
    );
  },
};

export default logger;