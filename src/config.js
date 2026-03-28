import fs from 'fs';
import path from 'path';
import os from 'os';
import inquirer from 'inquirer';
import chalk from 'chalk';

const CONFIG_DIR = path.join(os.homedir(), '.@rongyan');
const CONFIG_FILE = path.join(CONFIG_DIR, 'image-gen-env.json');

export function loadConfig() {
  if (!fs.existsSync(CONFIG_FILE)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
  } catch {
    return null;
  }
}

export function saveConfig(config) {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
}

export function getProviderConfig(config, provider) {
  return config?.[provider] ?? null;
}

const PROVIDER_FIELDS = {
  minimax: [
    {
      type: 'password',
      name: 'apiKey',
      message: 'MiniMax API Key:',
      validate: (v) => v.trim().length > 0 || 'API Key 不能为空',
    },
  ],
};

export async function setupProviderConfig(provider) {
  const fields = PROVIDER_FIELDS[provider];
  if (!fields) {
    throw new Error(`不支持的 provider: ${provider}`);
  }

  console.log(chalk.cyan(`\n配置 ${provider} API Key`));
  console.log(chalk.gray(`配置将保存到: ${CONFIG_FILE}\n`));

  const answers = await inquirer.prompt(fields);

  const existing = loadConfig() ?? {};
  existing[provider] = answers;
  saveConfig(existing);

  console.log(chalk.green(`\n✓ ${provider} 配置已保存\n`));
  return answers;
}

export async function ensureProviderConfig(provider) {
  const config = loadConfig();
  const providerConfig = getProviderConfig(config, provider);

  if (providerConfig?.apiKey) {
    return providerConfig;
  }

  console.log(chalk.yellow(`\n⚠ 未找到 ${provider} 的 API Key 配置`));
  return setupProviderConfig(provider);
}
