// Created by: Florian Fiedler, 2025
// https://github.com/flofiedler/oim-web-portal-helper

const { execSync } = require('child_process');
const { rmSync, existsSync } = require('fs');
const path = require('path');

let [appName, skipInstall, skipDependencies] = process.argv.slice(2);

const parseBool = (v) => {
  if (v === undefined) return undefined;
  const s = String(v).trim().toLowerCase();
  if (['1', 'true', 't', 'yes', 'y'].includes(s)) return true;
  if (['0', 'false', 'f', 'no', 'n'].includes(s)) return false;

  throw new Error(`Invalid value "${v}"`);
};

const APP_NAMES = {
  WebPortal: 'qer-app-portal',
};

// Dependencies (build in order as defined)
const APP_DEPENDENCIES = {
  [APP_NAMES.WebPortal]: ['qbm', 'qer'],
};

// Optional: App name, default to "qer-app-portal"
if (!appName) {
  console.log("No application name specified, use 'qer-app-portal' as default");
  appName = APP_NAMES.WebPortal;
}

// Optional: Skip installation of modules, default to "true"
try {
  skipInstall = parseBool(skipInstall) ?? true;
} catch (e) {
  console.error("Check 'skipInstall': ", e.message);
  console.info(`Allowed values: "1", "true", "t", "yes", "y", "0", "false", "f", "no", "n"`);
  process.exit(1);
}

// Optional: Skip build of dependencies, default to "false"
try {
  skipDependencies = parseBool(skipDependencies) ?? false;
} catch (e) {
  console.error("Check 'skipDependencies': ", e.message);
  console.info(`Allowed values: "1", "true", "t", "yes", "y", "0", "false", "f", "no", "n"`);
  process.exit(1);
}

// Enforce clean working directory
const status = execSync('git status --porcelain').toString().trim();
if (status.length > 0) {
  console.warn('Please commit all your changes before creating a production build');
  return execSync('git status', { stdio: 'inherit' });
}

console.log(`Starting build procedure for app: ${appName}`);

// Inject version info
console.log('Injecting current Git SHA');
execSync(`node ccc-inject-version.js ${appName}`, { stdio: 'inherit' });

// Install node modules
if (!skipInstall) {
  console.log('Installing node modules');
  execSync(`npm install`);
}

// Build static dependencies
if (!skipDependencies) {
  for (const library of APP_DEPENDENCIES[appName] || []) {
    console.log(`Start building '${library}' with Angular CLI`);
    execSync(`npm run build ${library}`, { stdio: 'inherit' });
  }
}

// Build angular app
console.log(`Start building '${appName}' with Angular CLI`);
execSync(`npm run build:app ${appName}`, { stdio: 'inherit' });

// Remove 'html' folder from output
const htmlPath = path.join('dist', appName, 'html');
if (existsSync(htmlPath)) {
  console.log('Removing html folder from build output');
  rmSync(htmlPath, { recursive: true, force: true });
}

// Zip output for use in software loader
console.log('Bundle into zip for One Identity Software Loader');
const distPath = path.resolve('dist', appName);
const archivePath = path.resolve('dist', `Html_${appName}.zip`);
execSync(`powershell Compress-Archive -Path "${distPath}\\*" -DestinationPath "${archivePath} -Force`, {
  stdio: 'inherit',
});

// Ignores changes to environment.ts made by version injector
execSync(`git restore .\\projects\\${appName}\\src\\environments\\environment.prod.ts`);
