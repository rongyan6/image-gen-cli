import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { ensureProviderConfig, setupProviderConfig } from './config.js';
import { generateImage } from './providers/minimax.js';
import { resolveOutputPath, saveImage } from './output.js';

const SUPPORTED_PROVIDERS = ['minimax'];
const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3'];

export function run() {
  const program = new Command();

  program
    .name('image-gen')
    .description('适配多个模型厂商的图片生成命令行工具')
    .version('1.0.0');

  // Main generate command (default)
  program
    .argument('[prompt]', '图片描述文字')
    .option('-p, --provider <provider>', '图片生成服务商', 'minimax')
    .option('-o, --output <path>', '输出路径（目录或完整文件路径）')
    .option('-r, --aspect-ratio <ratio>', `宽高比 (${ASPECT_RATIOS.join(', ')})`, '1:1')
    .option('-m, --model <model>', '模型名称（minimax 默认: image-01）')
    .option('-W, --width <px>', '图片宽度（像素，需为 8 的倍数，范围 512-2048，仅 image-01）', parseInt)
    .option('-H, --height <px>', '图片高度（像素，需为 8 的倍数，范围 512-2048，仅 image-01）', parseInt)
    .action(async (prompt, options) => {
      const { provider, output, aspectRatio, model, width, height } = options;

      if (!SUPPORTED_PROVIDERS.includes(provider)) {
        console.error(chalk.red(`✗ 不支持的 provider: ${provider}`));
        console.error(chalk.gray(`  支持的 provider: ${SUPPORTED_PROVIDERS.join(', ')}`));
        process.exit(1);
      }

      if (!prompt) {
        console.error(chalk.red('✗ 请提供图片描述文字'));
        console.error(chalk.gray('  用法: image-gen "a beautiful sunset"'));
        program.help();
        process.exit(1);
      }

      if ((width && !height) || (!width && height)) {
        console.error(chalk.red('✗ --width 和 --height 需同时设置'));
        process.exit(1);
      }

      if (width && height) {
        for (const [name, val] of [['--width', width], ['--height', height]]) {
          if (val < 512 || val > 2048 || val % 8 !== 0) {
            console.error(chalk.red(`✗ ${name} 必须在 512-2048 范围内且为 8 的倍数`));
            process.exit(1);
          }
        }
      }

      let providerConfig;
      try {
        providerConfig = await ensureProviderConfig(provider);
      } catch (err) {
        console.error(chalk.red(`✗ 配置失败: ${err.message}`));
        process.exit(1);
      }

      const outputPath = resolveOutputPath(output);

      const spinner = ora(`正在生成图片 (${provider})...`).start();

      try {
        let buffers;

        if (provider === 'minimax') {
          buffers = await generateImage({
            apiKey: providerConfig.apiKey,
            prompt,
            aspectRatio,
            model,
            width,
            height,
          });
        }

        spinner.succeed('图片生成成功');

        buffers.forEach((buf, i) => {
          const filePath = buffers.length > 1
            ? outputPath.replace(/(\.\w+)$/, `-${i + 1}$1`)
            : outputPath;
          saveImage(buf, filePath);
          console.log(chalk.green(`✓ 已保存: ${filePath}`));
        });
      } catch (err) {
        spinner.fail('图片生成失败');
        console.error(chalk.red(`✗ ${err.message}`));
        process.exit(1);
      }
    });

  // Config subcommand
  program
    .command('config')
    .description('配置 API Key')
    .option('-p, --provider <provider>', '服务商', 'minimax')
    .action(async (options) => {
      const { provider } = options;
      if (!SUPPORTED_PROVIDERS.includes(provider)) {
        console.error(chalk.red(`✗ 不支持的 provider: ${provider}`));
        process.exit(1);
      }
      try {
        await setupProviderConfig(provider);
      } catch (err) {
        console.error(chalk.red(`✗ ${err.message}`));
        process.exit(1);
      }
    });

  program.parse();
}
