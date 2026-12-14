const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const resultsPath = path.join(root, 'test-results', 'jest-results.json')
const reportPath = path.join(root, 'test-results', 'jest-report.html')

const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'))
const stripAnsi = text => text.replace(/\x1b\[[0-9;]*m/g, '')
const escapeHtml = text => String(text)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
const relativeName = name => name.replace(root + path.sep, '')
const durationText = ms => ms === undefined ? '' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`

const suiteRows = results.testResults.map(suite => {
  const failed = suite.assertionResults.filter(test => test.status === 'failed')
  const passed = suite.assertionResults.filter(test => test.status === 'passed')
  const loadError = suite.status === 'failed' && suite.assertionResults.length === 0
    ? stripAnsi(suite.message || '').trim().split('\n').find(line => line.trim() && !line.includes('Test suite failed to run')) || 'Suite failed to load'
    : null
  const status = loadError || failed.length > 0 ? 'failed' : suite.status
  const failureBlocks = failed.map(test => `
    <div class="failure">
      <div class="failure-title">${escapeHtml(test.ancestorTitles.concat(test.title).join(' › '))}</div>
      <pre>${escapeHtml(stripAnsi(test.failureMessages.join('\n\n')).slice(0, 4000))}</pre>
    </div>`).join('')
  const loadBlock = loadError ? `<div class="failure"><pre>${escapeHtml(stripAnsi(suite.message || '').slice(0, 4000))}</pre></div>` : ''
  return {
    file: relativeName(suite.name),
    status,
    passed: passed.length,
    failed: failed.length,
    duration: suite.perfStats ? suite.perfStats.end - suite.perfStats.start : undefined,
    loadError,
    html: `
    <details class="suite ${status}" ${status === 'passed' ? '' : 'open'}>
      <summary>
        <span class="pill ${status}">${status === 'passed' ? 'PASS' : 'FAIL'}</span>
        <span class="file">${escapeHtml(relativeName(suite.name))}</span>
        <span class="counts">${passed.length} passed · ${failed.length} failed${loadError ? ' · did not load' : ''}</span>
      </summary>
      ${loadBlock}${failureBlocks}
    </details>`,
  }
})

const totalSuites = results.testResults.length
const failedSuites = suiteRows.filter(row => row.status === 'failed').length
const generated = new Date().toLocaleString()

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Jest report · easy-records-ui</title>
<style>
  :root { color-scheme: light dark; --bg:#f6f7f9; --card:#fff; --text:#1d232b; --muted:#667085; --line:#e4e7ec;
    --pass:#067647; --pass-bg:#ecfdf3; --fail:#b42318; --fail-bg:#fef3f2; --code:#f9fafb; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0f1216; --card:#171b21; --text:#e6e9ef; --muted:#98a2b3;
    --line:#2a313b; --pass:#6ce9a6; --pass-bg:#0f2a1d; --fail:#ff8a80; --fail-bg:#321816; --code:#11151a; } }
  * { box-sizing: border-box; }
  body { margin:0; font:14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--text); }
  main { max-width: 1100px; margin: 0 auto; padding: 32px 24px 64px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .sub { color: var(--muted); margin-bottom: 24px; }
  .stats { display:grid; grid-template-columns: repeat(auto-fit, minmax(160px,1fr)); gap:12px; margin-bottom: 28px; }
  .stat { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:14px 16px; }
  .stat .label { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.04em; }
  .stat .value { font-size:24px; font-weight:600; margin-top:2px; }
  .stat.pass .value { color: var(--pass); } .stat.fail .value { color: var(--fail); }
  .banner { border-radius:10px; padding:12px 16px; margin-bottom:24px; font-weight:600; }
  .banner.pass { background:var(--pass-bg); color:var(--pass); }
  .banner.fail { background:var(--fail-bg); color:var(--fail); }
  .suite { background:var(--card); border:1px solid var(--line); border-radius:10px; margin-bottom:10px; overflow:hidden; }
  .suite summary { cursor:pointer; padding:12px 16px; display:flex; align-items:center; gap:12px; list-style:none; }
  .suite summary::-webkit-details-marker { display:none; }
  .suite summary::before { content:'▸'; color:var(--muted); transition: transform .15s; }
  .suite[open] summary::before { transform: rotate(90deg); }
  .file { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; word-break: break-all; flex: 1; }
  .counts { color: var(--muted); font-size: 12px; white-space: nowrap; }
  .pill { font-size:11px; font-weight:700; padding:2px 8px; border-radius:999px; letter-spacing:.04em; }
  .pill.passed { background:var(--pass-bg); color:var(--pass); }
  .pill.failed { background:var(--fail-bg); color:var(--fail); }
  .failure { border-top:1px solid var(--line); padding:12px 16px; }
  .failure-title { font-weight:600; margin-bottom:6px; color: var(--fail); }
  pre { background:var(--code); border:1px solid var(--line); border-radius:8px; padding:10px 12px; overflow:auto;
    font: 12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap; margin:0; }
  .filter { margin: 0 0 16px; }
  .filter input { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius:8px; background:var(--card); color:var(--text); font: inherit; }
</style>
</head>
<body>
<main>
  <h1>Jest report</h1>
  <div class="sub">easy-records-ui · generated ${escapeHtml(generated)} · ${escapeHtml(durationText(results.testResults.reduce((sum, suite) => sum + (suite.perfStats ? suite.perfStats.runtime : 0), 0)))} of test runtime</div>

  <div class="banner ${results.success ? 'pass' : 'fail'}">
    ${results.success ? 'All tests passed' : `${results.numFailedTests} tests failed · ${failedSuites} of ${totalSuites} suites need attention`}
  </div>

  <div class="stats">
    <div class="stat"><div class="label">Tests</div><div class="value">${results.numTotalTests}</div></div>
    <div class="stat pass"><div class="label">Passed</div><div class="value">${results.numPassedTests}</div></div>
    <div class="stat fail"><div class="label">Failed</div><div class="value">${results.numFailedTests}</div></div>
    <div class="stat"><div class="label">Suites</div><div class="value">${totalSuites}</div></div>
    <div class="stat fail"><div class="label">Suites failing</div><div class="value">${failedSuites}</div></div>
  </div>

  <div class="filter"><input id="filter" type="search" placeholder="Filter suites by file name…" aria-label="Filter suites"></div>
  <div id="suites">
    ${suiteRows.sort((a, b) => (a.status === 'failed' ? 0 : 1) - (b.status === 'failed' ? 0 : 1) || a.file.localeCompare(b.file)).map(row => row.html).join('')}
  </div>
</main>
<script>
  const filter = document.getElementById('filter')
  filter.addEventListener('input', () => {
    const query = filter.value.trim().toLowerCase()
    document.querySelectorAll('#suites .suite').forEach(suite => {
      suite.style.display = suite.querySelector('.file').textContent.toLowerCase().includes(query) ? '' : 'none'
    })
  })
</script>
</body>
</html>
`

fs.writeFileSync(reportPath, html)
console.log(`Wrote ${reportPath}`)
