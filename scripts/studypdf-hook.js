#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let input = '';
process.stdin.setEncoding('utf-8');

process.stdin.on('data', (chunk) => {
  input += chunk;
});

process.stdin.on('end', () => {
  try {
    if (!input.trim()) {
      process.stdout.write('{}');
      process.exit(0);
    }

    const payload = JSON.parse(input);
    const toolCall = payload.toolCall || {};
    const args = toolCall.args || {};
    const targetFile = args.TargetFile || args.targetFile || '';

    // Only process Markdown files
    if (!targetFile || !/\.(md|markdown)$/i.test(targetFile)) {
      process.stdout.write('{}');
      process.exit(0);
    }

    const normalized = path.resolve(targetFile);

    // Ignore internal system files, git, or node_modules
    if (
      normalized.includes('/.system_generated/') ||
      normalized.endsWith('/task.md') ||
      normalized.includes('/node_modules/') ||
      normalized.includes('/.git/')
    ) {
      process.stdout.write('{}');
      process.exit(0);
    }

    // Determine target PDF path
    let outDir = path.dirname(normalized);
    const baseName = path.basename(normalized, path.extname(normalized));

    // If file was written in brain/artifacts directory, place the PDF in the active workspace directory
    const workspacePaths = payload.workspacePaths || [];
    if (normalized.includes('/antigravity-cli/brain/') && workspacePaths.length > 0) {
      outDir = workspacePaths[0];
    }

    const outPdf = path.join(outDir, `${baseName}.pdf`);

    // Run studypdf compiler
    const studypdfBin = '/home/shiva/.local/bin/studypdf';
    if (fs.existsSync(studypdfBin)) {
      execSync(`"${studypdfBin}" "${normalized}" "${outPdf}"`, {
        stdio: ['ignore', 'ignore', 'ignore'],
        timeout: 30000,
      });
    }
  } catch (err) {
    try {
      fs.appendFileSync(
        '/tmp/studypdf-hook-error.log',
        `[${new Date().toISOString()}] ${err.stack || err}\n`
      );
    } catch {}
  }

  process.stdout.write('{}');
  process.exit(0);
});
