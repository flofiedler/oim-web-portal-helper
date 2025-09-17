// Created by: Florian Fiedler, 2025
// https://github.com/flofiedler/oim-web-portal-helper

const { readFileSync, writeFileSync } = require('fs');
const { execSync } = require('child_process');
const { resolve } = require('path');

const appName = process.argv[2];

const envPath = resolve(__dirname, `./projects/${appName}/src/environments/environment.prod.ts`);

const gitBranch = execSync('git rev-parse --abbrev-ref HEAD').toString().trim();
const gitHash = execSync('git rev-parse --short HEAD').toString().trim();
const timestamp = new Date().toISOString();

let content = readFileSync(envPath, 'utf-8');

content = content.replace(/internalVersion:\s*['"`](.*?)['"`]/, `internalVersion: '${gitBranch} - ${gitHash} (time: ${timestamp})'`);

writeFileSync(envPath, content);

console.log(`Embedded version: ${gitHash} (time: ${timestamp})`);
