<?php

/**
 * The installation, step by step, for the terminal player of the home page:
 * what you type and what it prints. Steps: ['c' => command] typed, ['o' => line | [[text, class], …]] printed,
 * ['bar' => label, 'ms' => …] a progress bar, ['wait' => ms].
 */

return [
    [
        'label' => 'Install',
        'text' => 'A dev dependency of any Laravel 8–13 app. Laravel discovers it: no provider to register.',
        'title' => 'my-app — install',
        'script' => [
            ['c' => 'composer require --dev andreapollastri/checkpoint'],
            ['bar' => 'Installing andreapollastri/checkpoint', 'ms' => 1000],
            ['o' => [['  INFO ', 'ok'], ' Discovering packages.'], 'd' => 300],
            ['o' => [['  andreapollastri/checkpoint ', 'dim'], ['DONE', 'ok']], 'd' => 200],
        ],
    ],
    [
        'label' => 'Scan',
        'text' => 'Thirty-three checks in one pass, a line for each, and a verdict.',
        'title' => 'my-app — scan',
        'script' => [
            ['c' => 'php artisan checkpoint:scan'],
            ['bar' => '33/33 Public Directory Exposure', 'ms' => 1300],
            ['o' => [['  PASS ', 'ok'], ' Composer CVE Audit'], 'd' => 200],
            ['o' => [['  WARN ', 'warn'], ' Environment Configuration ', ['[5c4b3a2d1e0f]', 'key']], 'd' => 200],
            ['o' => [['  Summary  ', 'dim'], ['32 passed', 'ok'], ['  1 warning(s)  ', 'warn'], ['0 failed', 'dim']], 'd' => 300],
            ['o' => [['  Scan result: PASS', 'ok'], [' — with warnings.', 'dim']], 'd' => 200],
        ],
    ],
    [
        'label' => 'Tune',
        'text' => 'Publish the config: checks on and off, suppressions by fingerprint, exclusions, thresholds.',
        'title' => 'my-app — config',
        'script' => [
            ['c' => 'php artisan vendor:publish --tag=checkpoint-config'],
            ['o' => [['  INFO ', 'ok'], ' Publishing [checkpoint-config] assets.'], 'd' => 300],
            ['o' => [['  Copying file ', 'dim'], ['config/checkpoint.php', 'key'], [' DONE', 'ok']], 'd' => 200],
        ],
    ],
    [
        'label' => 'Gate CI',
        'text' => 'The pipeline, written for you: the scan on every push and pull request, the report as an artifact.',
        'title' => 'my-app — ci',
        'script' => [
            ['c' => 'php artisan checkpoint:github'],
            ['o' => [['    ✓ ', 'ok'], ' GitHub Actions workflow created at ', ['.github/workflows/checkpoint.yml', 'hl']], 'd' => 300],
            ['c' => 'php artisan checkpoint:install-hooks --no-interaction'],
            ['o' => [['    • ', 'dim'], 'scripts.post-update-cmd → @php artisan checkpoint:scan'], 'd' => 200],
            ['o' => [['    • ', 'dim'], 'scripts.post-install-cmd → @php artisan checkpoint:scan'], 'd' => 150],
            ['o' => [['  Run `composer validate` to confirm the file is still valid.', 'dim']], 'd' => 300],
        ],
    ],
];
