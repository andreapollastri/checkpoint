<?php

$faq = [
    ['Is Checkpoint free?', 'Yes. Checkpoint is open source under the MIT license: install it in every project, run it in every pipeline.'],
    ['Which Laravel and PHP versions?', 'Laravel 8 to 13, PHP 8.1 to 8.6 — your effective minimum is whatever your Laravel major asks for. It is a dev dependency: nothing of it runs in production.'],
    ['Is it a WAF?', 'No. Checkpoint reads your code, your configuration, your lockfiles and the PHP that runs it, before you ship. It does not watch traffic at runtime: it keeps bad builds from getting there.'],
    ['Will it cry wolf?', 'Most app-level checks are heuristics, so a reviewed false positive gets silenced by its fingerprint in <code>config/checkpoint.php</code>: the suppression survives refactors that only move lines, and expires when the finding changes. <a href="/docs/limitations/">The limitations</a>, plainly.'],
    ['How does it stop a bad deploy?', 'It exits with <code>1</code> when a check fails — or when one warns, with <code>--fail-on-warn</code>. <code>php artisan checkpoint:github</code> and <code>checkpoint:gitlab</code> write the pipeline for you, with the JSON report as an artifact.'],
    ['What about malicious packages?', 'Three layers: package freshness fails the scan when a dependency was released in the last days, suspicious vendor autoloads are flagged, and the supply-chain check asks for an install-time guard. <a href="/docs/companion-tools/">Docker and Safe-Chain</a> stop the install itself.'],
];

return [
    'path' => '/',
    'title' => 'Checkpoint — Security audit, one Artisan command',
    'seo_title' => 'Checkpoint — A Laravel security scanner in one Artisan command',
    'description' => 'Checkpoint is an open-source security scanner for Laravel: thirty-three checks in one Artisan command — CVEs in Composer, npm and PHP, hardcoded secrets, injection risks, supply chain, php.ini and public/ — PASS, WARN or FAIL, or JSON for CI.',
    'layout' => 'home',
    'og' => ['title' => 'Security audit. {One Artisan command.}', 'kicker' => 'A Laravel security scanner'],
    'faq' => $faq,
    'body' => function () use ($faq) { ?>

<section class="hero">
  <div class="wrap hero-in">
    <a class="pill" href="/docs/changelog/"><b>v<?= e(VERSION) ?></b><span>PHP 8.6, and thirty-three checks in one pass</span><?= icon('arrow') ?></a>
    <h1>Security audit.<span class="line2"><span class="mark draw">One Artisan command.</span></span></h1>
    <p class="lede">Checkpoint catches <strong>known CVEs</strong>, <strong>leaked secrets</strong> and <strong>injection risks</strong> before they ship: thirty-three checks over your code, your configuration, your lockfiles and the PHP that runs them — with a clear <strong>PASS</strong>, <strong>WARN</strong> or <strong>FAIL</strong>, on your machine or as a gate in CI.</p>
    <div class="hero-cta">
      <a class="btn btn-primary" href="/docs/installation/">Install Checkpoint <?= icon('arrow') ?></a>
      <a class="btn btn-ghost" href="#scan"><?= icon('play') ?> Watch a scan</a>
    </div>
    <div class="install-wrap">
      <?= install(INSTALL, 'install-hero') ?>
      <div class="install-note hand" aria-hidden="true">then php artisan checkpoint:scan<?= scribble(3) ?></div>
    </div>
    <p class="tagline">Install it. <strong>Scan it. Ship it — or not.</strong></p>
  </div>

  <div class="wrap">
    <div class="showcase reveal" id="scan">
      <?= term([
          ['c' => 'php artisan checkpoint:scan'],
          ['o' => [['  Laravel Security Scanner — ', 'dim'], ['andreapollastri/checkpoint', 'hl']], 'd' => 300],
          ['o' => [['  Scanning: /var/www/my-app', 'dim']], 'd' => 200],
          ['bar' => '33/33 Public Directory Exposure', 'ms' => 1600],
          ['o' => [['  PASS ', 'ok'], [' Composer CVE Audit', 'hl']], 'd' => 300],
          ['o' => [['        No known CVEs in Composer dependencies.', 'dim']], 'd' => 120],
          ['o' => [['  FAIL ', 'err'], [' Hardcoded Secrets', 'hl']], 'd' => 400],
          ['o' => [['          ✗ app/Services/PaymentService.php:14 — \'api_key\' => \'sk_live_…\' ', 'dim'], ['[a1b2c3d4e5f6]', 'key']], 'd' => 160],
          ['o' => [['  FAIL ', 'err'], [' Path Traversal Risks', 'hl']], 'd' => 400],
          ['o' => [['          ✗ app/Http/Controllers/DownloadController.php:24 — Storage::get($request->path) ', 'dim'], ['[7b6a5f4e3d2c]', 'key']], 'd' => 160],
          ['o' => [['  WARN ', 'warn'], [' Environment Configuration', 'hl']], 'd' => 400],
          ['o' => [['          ⚑ APP_DEBUG is true — full stack traces will be exposed to end users. ', 'dim'], ['[5c4b3a2d1e0f]', 'key']], 'd' => 160],
          ['o' => [['  WARN ', 'warn'], [' Package Freshness (Supply Chain)', 'hl']], 'd' => 400],
          ['o' => [['          ⚑ acme/payments 2.4.1 released 5h ago — under the 3-day window. ', 'dim'], ['[0f1e2d3c4b5a]', 'key']], 'd' => 160],
          ['wait' => 300],
          ['o' => [['  Summary  ', 'dim'], ['27 passed', 'ok'], ['  4 warning(s)  ', 'warn'], ['2 failed', 'err'], ['  (33 checks total)', 'dim']], 'd' => 400],
          ['o' => [['  Scan result: FAIL', 'err'], [' — fix the issues above before deploying.', 'dim']], 'd' => 300],
      ], ['title' => 'my-app — checkpoint:scan', 'prompt' => '~/my-app $']) ?>
      <div class="annot annot-l" aria-hidden="true">a real report, replayed<?= scribble(2) ?></div>
    </div>
    <div class="agents">
      Catches
      <ul><li>Composer, npm and PHP CVEs</li><li>hardcoded secrets</li><li>SQL and command injection</li><li>XSS, CSRF, SSRF</li><li>weak crypto</li><li>supply-chain traps</li><li>php.ini</li><li>files under public/</li></ul>
    </div>
  </div>
</section>


<section class="section section-alt">
  <div class="wrap">
    <div class="section-head reveal">
      <span class="eyebrow">Why</span>
      <h2>The leak is usually in the repository,<br>not in the firewall.</h2>
      <p>A key committed by mistake, a raw query with a variable inside, <code>APP_DEBUG</code> left on, a package with a known CVE, a dependency published an hour ago: none of these needs an attacker to be clever. Checkpoint looks for them every time you build, and says so before the deploy does.</p>
    </div>
    <div class="trio">
      <div class="card reveal">
        <div class="was">“is anything in composer.lock known to be broken?”</div>
        <h3>Known CVEs</h3>
        <p>Composer, npm or Bun, and the running PHP itself, against advisories and the php.net release feed — plus end-of-life Laravel and PHP.</p>
      </div>
      <div class="card reveal">
        <div class="was">“did anyone commit a key?”</div>
        <h3>Secrets and settings</h3>
        <p>API keys, tokens and PEM headers in the code, <code>.env</code> tracked by git, loose permissions, debug on, insecure sessions and CORS.</p>
      </div>
      <div class="card reveal">
        <div class="was">“what did that new package bring in?”</div>
        <h3>The supply chain</h3>
        <p>Packages released in the last days, vendor autoloads that run code, abandoned and outdated dependencies, a Composer config that lowers the guard.</p>
      </div>
    </div>
  </div>
</section>

<?= mk_videos(['Watch', 'Checkpoint, <span class="mark">in a minute</span>', 'A hand-drawn explainer, then the real commands in a terminal. Sound on.'], ['what-is-checkpoint', 'demo-terminal']) ?>

<section class="section">
  <div class="wrap">
    <div class="feature">
      <div class="feature-text reveal">
        <span class="eyebrow">01 — Thirty-three checks</span>
        <h2>From lockfile advisories to php.ini</h2>
        <p>The checks read the code (PHP, Blade, JavaScript), the configuration, the lockfiles, the vendor folder, the PHP binary and its ini files, and the public directory. Each one is a class: turn it off, or add your own next to it.</p>
        <ul class="ticks">
          <li><strong>App risks</strong> — SQL, XSS, CSRF, SSRF, open redirects, command injection, deserialization, XXE</li>
          <li><strong>Crypto</strong> — weak ciphers, ECB, md5 near passwords, rand() for tokens</li>
          <li><strong>Runtime</strong> — EOL versions, php.ini directives, files exposed under public/</li>
        </ul>
        <a class="more" href="/docs/">Every check <?= icon('arrow') ?></a>
      </div>
      <div class="feature-media reveal">
        <?= table(['Checks', 'Area', 'Severity'], [
            ['01–02', '<strong>CVE audits</strong> — Composer, npm and Bun lockfiles', '<code>FAIL</code> / <code>WARN</code>'],
            ['03–06', '<strong>Secrets and env</strong> — keys, .gitignore, permissions, APP_*', '<code>FAIL</code> / <code>WARN</code>'],
            ['07–17', '<strong>App risks</strong> — injections, XSS, CSRF, SSRF, TLS off', '<code>FAIL</code> / <code>WARN</code>'],
            ['18–26', '<strong>Supply chain</strong> — freshness, autoloads, EOL, CORS, sessions', '<code>FAIL</code> / <code>WARN</code>'],
            ['27–30', '<strong>Dependency hygiene</strong> — outdated, abandoned, composer.json, XXE', '<code>FAIL</code> / <code>WARN</code>'],
            ['31–33', '<strong>PHP and web root</strong> — PHP CVEs, php.ini, public/', '<code>FAIL</code> / <code>WARN</code>'],
        ]) ?>
      </div>
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="wrap">
    <div class="feature flip">
      <div class="feature-text reveal">
        <span class="eyebrow">02 — CI/CD</span>
        <h2>A gate, not a report nobody reads</h2>
        <p>The scan exits with <code>1</code> on a failure — or on a warning, if you ask. One command writes the GitHub Actions or GitLab CI pipeline, with the JSON report kept as an artifact; another hooks it after every <code>composer install</code>.</p>
        <ul class="ticks">
          <li><code>checkpoint:github</code>, <code>checkpoint:gitlab</code> — the pipeline, written for you</li>
          <li><code>--json</code> for machines, <code>--fail-on-warn</code> for strict branches</li>
          <li><code>--only</code> and <code>--skip</code> for a quick look</li>
        </ul>
        <a class="more" href="/docs/ci/">CI/CD integration <?= icon('arrow') ?></a>
      </div>
      <div class="feature-media reveal">
        <?= term([
            ['c' => 'php artisan checkpoint:github --php=8.4'],
            ['o' => [['    ✓ ', 'ok'], ['GitHub Actions workflow created at ', 'dim'], ['.github/workflows/checkpoint.yml', 'hl']], 'd' => 400],
            ['c' => 'git push origin feature/payments'],
            ['o' => [['  ✗ ', 'err'], ['checkpoint — Hardcoded Secrets (1 failed)', 'hl']], 'd' => 900],
            ['o' => [['    Artifact: checkpoint-report.json', 'dim']], 'd' => 200],
            ['c' => 'php artisan checkpoint:scan --json | jq ".summary"'],
            ['o' => [['{ ', 'dim'], ['"passed"', 'key'], [': 32, ', 'dim'], ['"warnings"', 'key'], [': 0, ', 'dim'], ['"failed"', 'key'], [': 1 }', 'dim']], 'd' => 500],
        ], ['title' => 'my-app — ci', 'prompt' => '~/my-app $']) ?>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="feature">
      <div class="feature-text reveal">
        <span class="eyebrow">03 — Your rules</span>
        <h2>Quiet where you decided, loud where it matters</h2>
        <p>Every finding has a fingerprint. Review it once, put it in <code>suppressed</code>, and it stays quiet through refactors that only move lines — and comes back when the code changes. Turn checks off, exclude folders, tune the freshness window and the PHP audit.</p>
        <ul class="ticks">
          <li>Suppressions that expire when the finding changes</li>
          <li>Custom checks, registered next to the built-ins</li>
          <li>New checks on by default after an upgrade</li>
        </ul>
        <a class="more" href="/docs/configuration/">Configuration <?= icon('arrow') ?></a>
      </div>
      <div class="feature-media reveal">
        <?= code("// config/checkpoint.php\n'suppressed' => [\n    'a1b2c3d4e5f6', // test fixture, reviewed 2026-11-20\n],\n\n'freshness' => [\n    'min_age_days' => 3,\n    'whitelist' => ['andreapollastri/checkpoint'],\n],\n\n'exclude_paths' => [\n    'storage/app/mounted-data',\n],\n\n'extra_checks' => [\n    \\App\\Security\\NoPublicUploadsCheck::class,\n],", 'php', 'config/checkpoint.php') ?>
      </div>
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="wrap">
    <div class="section-head reveal">
      <span class="eyebrow">And also</span>
      <h2>Around the scan</h2>
    </div>
    <div class="connectors">
      <?php foreach ([
          ['/docs/companion-tools/', 'server', 'Docker', 'The scan in the image you deploy'],
          ['/docs/companion-tools/', 'shield', 'Safe-Chain', 'A guard on every npm install'],
          ['/docs/ci/', 'git', 'Composer hooks', 'After every install and update'],
          ['/docs/custom-checks/', 'code', 'Custom checks', 'Your rules, next to the thirty-three'],
          ['/docs/example-output/', 'terminal', 'Example output', 'What a report looks like'],
          ['/docs/architecture/', 'layers', 'Architecture', 'One class per check, one scanner'],
          ['/docs/limitations/', 'info', 'Limitations', 'What a static scan cannot see'],
          ['/docs/changelog/', 'refresh', 'What’s new', 'Every release, newest first'],
      ] as [$href, $i, $n, $t]): ?>
        <a class="connector reveal" href="<?= $href ?>"><?= icon($i) ?><span><b><?= e($n) ?></b><span><?= e($t) ?></span></span></a>
      <?php endforeach ?>
    </div>
  </div>
</section>

<?= mk_trust(['Security · ownership', 'An audit that never<br>leaves your machine.', 'Checkpoint is a dev dependency of your app: it reads your code where it already is — your laptop, your CI — and sends it nowhere.'], [
    ['server', 'Your code stays put', 'No upload, no account, no SaaS dashboard: the report is in your terminal or your pipeline.', ['Runs locally and in your CI', 'JSON for your own tools', 'Open source, MIT licence']],
    ['shield', 'Dozens of checks', 'From the lockfile to php.ini, the mistakes that do not need a clever attacker.', ['Composer, npm and PHP CVEs', 'Secrets, injections, XSS, CSRF, SSRF', 'Weak crypto, public/ exposure, end-of-life versions']],
    ['lock', 'Supply chain, guarded', 'The attacks that arrive through a dependency, caught before they run.', ['Packages released in the last days flagged', 'Suspicious vendor autoloads flagged', 'Abandoned and outdated packages listed']],
]) ?>

<?= mk_audiences(['Built for', 'One command,<br>four ways to use it', 'Every Laravel app deserves a security audit before it ships.'], [
    ['code', 'Developers', 'Catch the leaked key or the raw query before the reviewer, or the attacker, does.', ['php artisan checkpoint:scan', '--only and --skip for a quick look', 'Suppressions that expire when the code changes']],
    ['building', 'Agencies', 'Audit every client app the same way, and hand over a report with the code.', ['The same gate on every repository', 'JSON reports to keep', 'Custom checks for your house rules']],
    ['cloud', 'Hosting providers', 'Run it in the deploy pipeline of the apps you host, and stop the dangerous ones.', ['A failed check stops the deploy', 'Exit codes for any pipeline', 'No account, no licence to manage']],
    ['server', 'Security & IT', 'Evidence that every release was checked, in every repository.', ['GitHub Actions and GitLab CI written for you', '--fail-on-warn for strict branches', 'Inside Hackly for continuous scanning']],
]) ?>

<?= mk_family(['Works with', 'Part of a family of tools<br>you host yourself', 'Checkpoint runs inside the scanners and the workflows of the family.'], [
    ['Hackly', 'https://hackly.web.ap.it/', 'Hackly runs Checkpoint on every repository it scans, with a dozen other scanners, and keeps the findings on your server.', 'Hackly'],
    ['Larapilot', 'https://larapilot.web.ap.it/docs/security/', 'Larapilot runs the Checkpoint audit in review and before ship, and decides the findings with you.', 'Larapilot'],
]) ?>

<section class="section" id="quickstart">
  <div class="wrap">
    <div class="section-head reveal">
      <span class="eyebrow">Quickstart</span>
      <h2>Four steps, one minute</h2>
      <p>Require it, scan, read the report — then make it the gate of your pipeline.</p>
    </div>
    <?= install_player() ?>
    <p style="text-align:center;margin-top:44px"><a class="btn btn-primary" href="/docs/installation/">Read the full guide <?= icon('arrow') ?></a></p>
  </div>
</section>

<section class="section section-alt" id="questions">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Questions</span><h2>Asked before installing</h2></div>
    <div class="faq">
      <?php foreach ($faq as [$q, $a]): ?><details><summary><?= e($q) ?></summary><p><?= $a ?></p></details><?php endforeach ?>
    </div>
  </div>
</section>

<section class="cta-band">
  <svg class="sketch-ring" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4C76 3 97 22 96 50S74 97 48 96 3 76 4 49 26 5 52 6" fill="none" stroke="currentColor" stroke-width=".9" stroke-linecap="round"/></svg>
  <?= logo() ?>
  <h2>Security audit. One Artisan command.</h2>
  <p>Open source, MIT. A dev dependency, thirty-three checks, one exit code.</p>
  <div style="margin-top:32px"><?= install(INSTALL, 'install-cta') ?></div>
  <div class="hero-cta"><a class="btn btn-primary" href="/docs/installation/">Get started <?= icon('arrow') ?></a><a class="btn btn-ghost" href="<?= REPO ?>"><?= icon('github') ?> Star on GitHub</a></div>
</section>
<?php },
];
