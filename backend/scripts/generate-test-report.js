const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const coveragePath = path.join(root, 'coverage', 'coverage-summary.json');
const junitPath = path.join(root, '..', 'docs', 'junit.xml');
const outputPath = path.join(root, '..', 'docs', 'test-report.md');

function readCoverage() {
  if (!fs.existsSync(coveragePath)) return null;
  return JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
}

function readJunit() {
  if (!fs.existsSync(junitPath)) return null;
  return fs.readFileSync(junitPath, 'utf8');
}

function attribute(source, name) {
  const pattern = new RegExp(`${name}="([^"]*)"`);
  const match = source.match(pattern);
  return match ? match[1] : '';
}

function totalsFromJunit(xml) {
  const head = (xml.match(/<testsuites[^>]*>/) || [''])[0];
  return {
    suites: attribute(head, 'tests') ? attribute(head, 'tests') : '0',
    failures: attribute(head, 'failures') || '0',
    errors: attribute(head, 'errors') || '0',
    time: attribute(head, 'time') || '0',
    testCount: attribute(head, 'tests') || '0',
  };
}

function suitesFromJunit(xml) {
  const suites = [];
  const suitePattern = /<testsuite\s+([^>]*)>/g;
  let match;
  while ((match = suitePattern.exec(xml)) !== null) {
    const attributes = match[1];
    const name = attribute(attributes, 'name');
    // Skip the synthetic wrapper suite if present.
    if (name && name !== 'jest tests') {
      suites.push({
        name,
        tests: attribute(attributes, 'tests') || '0',
        failures: attribute(attributes, 'failures') || '0',
        time: attribute(attributes, 'time') || '0',
      });
    }
  }
  return suites;
}

function percentage(value) {
  return typeof value === 'number' ? `${value.toFixed(2)}%` : '—';
}

function coverageRows(coverage) {
  if (!coverage) return [];
  return Object.entries(coverage)
    .filter(([file]) => file !== 'total')
    .map(([file, metrics]) => ({
      file: path.relative(root, file).replace(/\\/g, '/'),
      statements: percentage(metrics.statements?.pct),
      branches: percentage(metrics.branches?.pct),
      functions: percentage(metrics.functions?.pct),
      lines: percentage(metrics.lines?.pct),
    }))
    .sort((a, b) => a.file.localeCompare(b.file));
}

function buildReport() {
  const coverage = readCoverage();
  const junit = readJunit();
  const totals = junit ? totalsFromJunit(junit) : null;
  const suites = junit ? suitesFromJunit(junit) : [];
  const total = coverage?.total;
  const rows = coverageRows(coverage);

  const lines = [
    '# Test Report — Event Ticket Booking System',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    'This report is produced automatically by `npm run test:ci` in the `backend` folder.',
    'It aggregates the Jest results (`docs/junit.xml`) and the V8 coverage summary.',
    '',
    '## Summary',
    '',
    '| Metric | Result |',
    '| --- | --- |',
    `| Test suites | ${suites.length || '—'} |`,
    `| Tests | ${totals ? totals.testCount : '—'} |`,
    `| Failures | ${totals ? totals.failures : '—'} |`,
    `| Errors | ${totals ? totals.errors : '—'} |`,
    `| Runtime | ${totals ? `${Number(totals.time).toFixed(2)}s` : '—'} |`,
    '',
    '## Coverage',
    '',
  ];

  if (total) {
    lines.push(
      '| Scope | Statements | Branches | Functions | Lines |',
      '| --- | --- | --- | --- | --- |',
      `| **All source files** | ${percentage(total.statements?.pct)} | ${percentage(total.branches?.pct)} | ${percentage(total.functions?.pct)} | ${percentage(total.lines?.pct)} |`,
      '',
      '### Coverage by file',
      '',
      '| File | Statements | Branches | Functions | Lines |',
      '| --- | --- | --- | --- | --- |'
    );
    for (const row of rows) {
      lines.push(
        `| \`${row.file}\` | ${row.statements} | ${row.branches} | ${row.functions} | ${row.lines} |`
      );
    }
    lines.push('');
  } else {
    lines.push('_Coverage summary not found. Run the test command first._', '');
  }

  if (suites.length) {
    lines.push(
      '## Test suites',
      '',
      '| Suite | Tests | Failures | Time |',
      '| --- | --- | --- | --- |'
    );
    for (const suite of suites) {
      lines.push(
        `| ${suite.name} | ${suite.tests} | ${suite.failures} | ${Number(suite.time).toFixed(2)}s |`
      );
    }
    lines.push('');
  }

  lines.push(
    '## How to reproduce',
    '',
    '```bash',
    'cd backend',
    'npm install',
    '# requires a running MongoDB (local or Atlas)',
    'npm test          # tests + coverage',
    'npm run test:ci   # tests + coverage + junit + this report',
    '```',
    '',
    'The integration suite uses a dedicated `event-ticket-booking-test` database and',
    'drops it after the run, so it never touches development or production data.',
    ''
  );

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, lines.join('\n'));
  // eslint-disable-next-line no-console
  console.log(`[report] Wrote ${outputPath}`);
}

buildReport();
