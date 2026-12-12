<?php

require_once dirname(__DIR__).'/family.php';
/** @var array $page */
$page = $GLOBALS['page'];
$path = $page['path'];
$layout = $page['layout'] ?? 'docs';
$h1Text = html_entity_decode(strip_tags($page['h1'] ?? $page['title']), ENT_QUOTES | ENT_HTML5, 'UTF-8');
$title = $page['seo_title'] ?? ($path === '/' ? $page['title'] : $page['title'].' — Checkpoint');
$url = SITE.($path === '/404.html' ? '/' : $path);
$og = SITE.'/og/'.og_slug($path).'.png';
$ogTitle = str_replace(['{', '}'], '', $page['og']['title'] ?? $title);
$ogAlt = str_replace(['{', '}'], '', $page['og']['title'] ?? $page['title']).' — Checkpoint, a Laravel security scanner in one Artisan command';
$isDocs = $layout === 'docs';
$flat = flat_nav();
$index = array_search($path, array_column($flat, 'path'), true);
$prev = $index !== false && $index > 0 ? $flat[$index - 1] : null;
$next = $index !== false && $index < count($flat) - 1 ? $flat[$index + 1] : null;
$section = $isDocs && $index !== false ? $flat[$index]['section'] : null;
$header = [
    ['/docs/', 'Docs'],
    ['/docs/installation/', 'Install'],
    ['/docs/usage/', 'Usage'],
    ['/docs/configuration/', 'Configuration'],
    ['/docs/ci/', 'CI/CD'],
    ['/docs/changelog/', 'What’s new'],
];
$ld = [
    '@context' => 'https://schema.org',
    '@graph' => array_values(array_filter([
        ['@type' => 'WebSite', '@id' => SITE.'/#website', 'url' => SITE.'/', 'name' => 'Checkpoint', 'description' => 'A Laravel security scanner in one Artisan command.', 'inLanguage' => 'en', 'publisher' => ['@id' => 'https://web.ap.it/#andrea']],
        ['@type' => 'Person', '@id' => 'https://web.ap.it/#andrea', 'name' => 'Andrea Pollastri', 'url' => 'https://web.ap.it', 'sameAs' => ['https://github.com/andreapollastri']],
        $path === '/' ? ['@type' => 'SoftwareApplication', 'name' => 'Checkpoint', 'url' => SITE.'/', 'applicationCategory' => 'DeveloperApplication', 'operatingSystem' => 'Linux', 'softwareVersion' => VERSION ?: null, 'license' => 'https://opensource.org/licenses/MIT', 'description' => $page['description'], 'image' => $og, 'downloadUrl' => REPO, 'codeRepository' => REPO, 'programmingLanguage' => 'PHP', 'author' => ['@id' => 'https://web.ap.it/#andrea'], 'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'USD']] : null,
        $isDocs ? ['@type' => 'TechArticle', 'headline' => $h1Text, 'description' => $page['description'], 'url' => $url, 'image' => $og, 'inLanguage' => 'en', 'dateModified' => date('Y-m-d'), 'author' => ['@id' => 'https://web.ap.it/#andrea'], 'isPartOf' => ['@id' => SITE.'/#website'], 'about' => ['@type' => 'SoftwareApplication', 'name' => 'Checkpoint']] : null,
        $isDocs ? ['@type' => 'BreadcrumbList', 'itemListElement' => array_values(array_filter([
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'Checkpoint', 'item' => SITE.'/'],
            ['@type' => 'ListItem', 'position' => 2, 'name' => 'Docs', 'item' => SITE.'/docs/'],
            $path !== '/docs/' ? ['@type' => 'ListItem', 'position' => 3, 'name' => $page['nav'] ?? $page['title'], 'item' => $url] : null,
        ]))] : null,
        isset($page['faq']) ? ['@type' => 'FAQPage', 'mainEntity' => array_map(static fn (array $q): array => ['@type' => 'Question', 'name' => $q[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => strip_tags($q[1])]], $page['faq'])] : null,
    ])),
];
$ld['@graph'] = array_merge($ld['@graph'], video_ld());
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($title) ?></title>
<meta name="description" content="<?= e($page['description']) ?>">
<?php if (($page['index'] ?? true) !== true): ?><meta name="robots" content="noindex">
<?php else: ?><link rel="canonical" href="<?= e($url) ?>">
<?php endif ?>
<meta name="author" content="Andrea Pollastri">
<meta name="theme-color" content="#f8f7f7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c0f14" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="<?= $isDocs ? 'article' : 'website' ?>">
<meta property="og:site_name" content="Checkpoint">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="<?= e($ogTitle) ?>">
<meta property="og:description" content="<?= e($page['description']) ?>">
<meta property="og:url" content="<?= e($url) ?>">
<meta property="og:image" content="<?= e($og) ?>">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="<?= e($ogAlt) ?>">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="<?= e($ogTitle) ?>">
<meta name="twitter:description" content="<?= e($page['description']) ?>">
<meta name="twitter:image" content="<?= e($og) ?>">
<meta name="twitter:image:alt" content="<?= e($ogAlt) ?>">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">
<link rel="preload" href="/assets/fonts/Geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= e(asset('site.css')) ?>">
<script>(function(){try{var t=localStorage.getItem('checkpoint-docs-theme');}catch(e){}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');})();</script>
<?php if ($path === '/'): ?><script src="<?= e(asset('legacy.js')) ?>"></script>
<?php endif ?>
<?= json_ld($ld) ?>
</head>
<body class="layout-<?= e($layout) ?>">
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="header-in">
    <a class="brand" href="/" aria-label="Checkpoint — home"><?= logo() ?><span>Checkpoint</span><?php if (VERSION !== ''): ?><span class="ver">v<?= e(VERSION) ?></span><?php endif ?></a>
    <nav class="main-nav" aria-label="Main">
      <?php foreach ($header as [$href, $label]): ?><a href="<?= $href ?>"<?= ($href === $path || ($href === '/docs/' && $isDocs && ! in_array($path, array_column($header, 0), true))) ? ' aria-current="page"' : '' ?>><?= e($label) ?></a><?php endforeach ?>
    </nav>
    <div class="header-actions">
      <button type="button" class="search-btn" data-search aria-label="Search the docs"><?= icon('search') ?><span class="label">Search the docs…</span><kbd data-kbd>Ctrl K</kbd></button>
      <a class="icon-btn" href="<?= REPO ?>" aria-label="Checkpoint on GitHub"><?= icon('github') ?></a>
      <button type="button" class="icon-btn" data-theme-toggle aria-label="Switch between light and dark"><?= icon('moon', 'theme-dark').icon('sun', 'theme-light') ?></button>
      <button type="button" class="icon-btn menu-btn" data-menu aria-label="Menu" aria-expanded="false"><?= icon('menu') ?></button>
    </div>
  </div>
</header>

<?php if ($isDocs): ?>
<div class="docs">
  <nav class="docs-nav" aria-label="Documentation">
    <?php foreach ($GLOBALS['docsNav'] as $sec => $items): ?>
      <h5><?= e($sec) ?></h5>
      <ul><?php foreach ($items as $item): ?><li><a href="<?= $item['path'] ?>"<?= $item['path'] === $path ? ' aria-current="page"' : '' ?>><?= e($item['label']) ?></a></li><?php endforeach ?></ul>
    <?php endforeach ?>
  </nav>
  <main id="main" class="docs-main">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/docs/">Docs</a><?php if ($section && $path !== '/docs/'): ?><span aria-hidden="true">/</span><span><?= e($section) ?></span><?php endif ?></nav>
    <header class="docs-head">
      <h1><?= $page['h1'] ?? e($page['title']) ?></h1>
      <?php if (! empty($page['lead'])): ?><p class="lead"><?= $page['lead'] ?></p><?php endif ?>
    </header>
    <article class="prose">
<?= $content ?>
    </article>
    <nav class="pager" aria-label="Next and previous">
      <?php if ($prev): ?><a class="prev" href="<?= $prev['path'] ?>"><small>← Previous</small><?= e($prev['label']) ?></a><?php endif ?>
      <?php if ($next): ?><a class="next" href="<?= $next['path'] ?>"><small>Next →</small><?= e($next['label']) ?></a><?php endif ?>
    </nav>
  </main>
  <aside class="toc" aria-label="On this page">
    <?php if (count($page['toc']) > 1): ?>
      <h5>On this page</h5>
      <ul><?php foreach ($page['toc'] as $t): ?><li class="<?= $t['level'] === 3 ? 'sub' : '' ?>"><a href="#<?= e($t['id']) ?>"><?= e($t['text']) ?></a></li><?php endforeach ?></ul>
    <?php endif ?>
    <a class="edit" href="<?= REPO ?>/edit/main/<?= e($page['file']) ?>"><?= icon('edit') ?>Edit this page</a>
  </aside>
</div>
<?php else: ?>
<nav class="docs-nav mobile-only" aria-label="Menu">
  <h5>Checkpoint</h5>
  <ul><?php foreach ($header as [$href, $label]): ?><li><a href="<?= $href ?>"><?= e($label) ?></a></li><?php endforeach ?><li><a href="<?= REPO ?>">GitHub</a></li></ul>
  <?php foreach ($GLOBALS['docsNav'] as $sec => $items): ?>
    <h5><?= e($sec) ?></h5>
    <ul><?php foreach ($items as $item): ?><li><a href="<?= $item['path'] ?>"><?= e($item['label']) ?></a></li><?php endforeach ?></ul>
  <?php endforeach ?>
</nav>
<main id="main">
<?= $content ?>
</main>
<?php endif ?>

<footer class="site-footer">
  <div class="wrap">
    <?= family_band('checkpoint') ?>
    <div class="footer-grid">
      <div>
        <a class="brand" href="/"><?= logo() ?><span>Checkpoint</span></a>
        <p>Security audit of your Laravel app, in one Artisan command.<br>Open source, MIT. Made in Milan by <a href="https://web.ap.it">Andrea Pollastri</a>.</p>
      </div>
      <div><h4>Start</h4><ul><li><a href="/docs/installation/">Installation</a></li><li><a href="/docs/usage/">Usage</a></li><li><a href="/docs/companion-tools/">Companion tools</a></li><li><a href="/docs/changelog/">What’s new</a></li></ul></div>
      <div><h4>Docs</h4><ul><li><a href="/docs/">The checks</a></li><li><a href="/docs/configuration/">Configuration</a></li><li><a href="/docs/custom-checks/">Custom checks</a></li><li><a href="/docs/ci/">CI/CD</a></li></ul></div>
      <div><h4>Project</h4><ul><li><a href="<?= REPO ?>">GitHub</a></li><li><a href="<?= REPO ?>/blob/main/CHANGELOG.md">Changelog</a></li><li><a href="https://packagist.org/packages/andreapollastri/checkpoint">Packagist</a></li><li><a href="<?= REPO ?>/releases">Releases</a></li><li><a href="<?= REPO ?>/issues">Issues</a></li></ul></div>
    </div>
    <div class="footer-bottom"><span>© <?= date('Y') ?> Andrea Pollastri · MIT License</span><span><a href="/llms.txt">llms.txt</a> · <a href="/sitemap.xml">Sitemap</a></span></div>
  </div>
</footer>

<div class="search-dialog" role="dialog" aria-modal="true" aria-label="Search the docs" hidden>
  <div class="search-panel">
    <label class="search-input"><?= icon('search') ?><span class="sr-only">Search the docs</span><input type="search" placeholder="Search the docs — snippet, filters, goals, API…" autocomplete="off" spellcheck="false"></label>
    <div class="search-results" role="listbox" aria-label="Results"></div>
    <div class="search-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to open</span><span><kbd>esc</kbd> to close</span></div>
  </div>
</div>
<script src="<?= e(asset('site.js')) ?>" defer></script>
</body>
</html>
