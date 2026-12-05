<?php

return [
    'path' => '/404.html',
    'title' => 'Page not found',
    'description' => 'This page is not on checkpoint.web.ap.it. The docs, the quickstart and the search are one click away.',
    'layout' => 'plain',
    'index' => false,
    'body' => function () { ?>
<section class="hero" style="min-height:62vh">
  <div class="wrap hero-in">
    <p class="hand" style="font-size:2rem;transform:rotate(-3deg)">404 — zero pageviews here</p>
    <h1 style="font-size:clamp(2.6rem,6vw,4.6rem)">This page is <span class="mark">not here</span>.</h1>
    <p class="lede">It moved or never existed. The docs used to be one long page: an old link to a section now leads to its own page from the <a href="/">home page</a>.</p>
    <div class="hero-cta">
      <a class="btn btn-primary" href="/docs/">Read the docs <?= icon('arrow') ?></a>
      <a class="btn btn-ghost" href="/">Home</a>
      <button type="button" class="btn btn-ghost" data-search><?= icon('search') ?> Search</button>
    </div>
  </div>
</section>
<?php },
];
