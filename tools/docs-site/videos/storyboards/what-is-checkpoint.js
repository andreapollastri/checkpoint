/* What is Checkpoint? A live key in a pull request, and the pipeline that refuses to ship it. */
boot({
  scenes: [
    { d: 5.2, draw(t) {
      brandMark(640, 230, 2.2, { p: P(t, .2, 1.0, E.lin) });
      heading('Meet Checkpoint.', 640, 420, t, .9, { size: 88 });
      text('a security audit of your Laravel app, in one Artisan command', 640, 492, { font: F.hand(40), align: 'center', c: C.ink2, p: P(t, 1.8, 3.0, E.lin) });
    } },
    { d: 8.4, draw(t) {
      clock(130, 150, 50, { p: P(t, .1, .5), angle: 5.4 });
      text('Friday, 17:42', 130, 245, { font: F.title(28, 800), align: 'center', p: P(t, .4, .9) });
      person(130, 330, .85, { p: P(t, .6, 1.1), hair: 'short', shirt: C.cyan, mood: 'happy', laptop: true });
      doc(300, 100, 600, 430, { p: P(t, .8, 1.2), title: 'PR #212 · Add payments', lines: 0 });
      const code = [['  public function charge(Order $order)', C.ink2], ['  {', C.ink2], ['      $stripe = new StripeClient([', C.ink2], ["          'api_key' => 'sk_live_51Hx…',", C.red], ['      ]);', C.ink2]];
      code.forEach(([l, c], i) => text(l, 320, 200 + i * 44, { font: F.mono(19, i === 3 ? 700 : 400), c, p: P(t, 1.2 + i * .25, 1.6 + i * .25, E.lin) }));
      if (t > 2.8) ring(560, 326, 250, 30, { p: P(t, 2.8, 3.5), c: C.red });
      text('a live payment key,', 1080, 230, { font: F.hand(36), align: 'center', p: P(t, 3.6, 4.2, E.lin) });
      text('one merge from production', 1080, 275, { font: F.hand(36), align: 'center', c: C.red, p: P(t, 4.0, 4.6, E.lin) });
      caption('A secret in a pull request. It happens on every team.', t, .9, 8.4, { hl: 'It happens on every team.' });
    } },
    { d: 8.8, draw(t) {
      const st = ['git push', 'checkpoint:scan', 'deploy'];
      st.forEach((l, i) => { chip(160, 150 + i * 140, l, { p: P(t, .2 + i * .3, .6 + i * .3), align: 'center', size: 24, font: F.mono(22, 700), fill: i === 1 ? C.limeSoft : C.card }); if (i) arrow(160, 150 + (i - 1) * 140 + 28, 160, 150 + i * 140 - 28, { p: P(t, .1 + i * .3, .5 + i * .3), bend: 0 }); });
      terminal(340, 120, 640, 220, { p: P(t, .6, 1.0), size: 17, title: 'ci · checkpoint', chars: typed(t, 1.2, 34) + (t > 2.3 ? (t - 2.3) * 60 : 0), lines: [{ c: 'php artisan checkpoint:scan', p: '$' }, { o: 'PASS  Composer CVE Audit' }, { o: 'FAIL  Hardcoded Secrets', col: '#F4776B' }, { o: "  ✗ PaymentService.php:14 'api_key' => 'sk_live_…'", col: C.termDim }, { o: 'Scan result: FAIL — fix before deploying', col: '#F4776B' }] });
      stopSign(1120, 300, 1.1, { p: P(t, 4.4, 4.9), label: 'NOT DEPLOYED' });
      if (t > 4.4) cross(160, 430, 1.4, { p: P(t, 4.4, 4.9) });
      caption('In the pipeline, a failed check stops the deploy. The key never ships.', t, .9, 8.8, { hl: 'The key never ships.', size: 30 });
    } },
    { d: 8.6, draw(t) {
      const cats = [['known CVEs', 'Composer, npm and PHP itself', () => bug(0, 0, .6)], ['secrets', 'keys and tokens in the code', () => key(0, 0, .6, { fill: C.amber })], ['injections', 'SQL, commands, paths, SSRF', () => stopSign(0, 0, .42, { label: ' ' })], ['the browser', 'XSS, CSRF, CORS, cookies', () => lock(0, 4, .55)], ['the server', 'php.ini, files under public/', () => gear(0, 0, 26, { rot: 0 })], ['old software', 'end-of-life PHP and Laravel', () => hourglass(0, 0, .5)]];
      cats.forEach(([h, s, ic], i) => { const x = 110 + (i % 3) * 370, y = 120 + Math.floor(i / 3) * 210; card(x, y, 340, 170, { p: P(t, .2 + i * .35, .6 + i * .35) }); if (P(t, .4 + i * .35, .7 + i * .35) > 0) alpha(P(t, .4 + i * .35, .7 + i * .35), () => at(x + 50, y + 70, ic)); text(h, x + 100, y + 74, { font: F.title(26, 800), p: P(t, .5 + i * .35, 1.0 + i * .35) }); text(s, x + 24, y + 140, { font: F.hand(28), c: C.ink2, p: P(t, .7 + i * .35, 1.3 + i * .35, E.lin) }); });
      caption('Dozens of checks, from the lockfile to php.ini.', t, .9, 8.6, { hl: 'Dozens of checks' });
    } },
    { d: 8.6, draw(t) {
      shape(SH.rect(90, 140, 380, 260, 16, 6), { p: P(t, .1, .5), fill: C.card, w: 3.2 });
      text('acme/payments', 280, 210, { font: F.mono(26, 700), align: 'center', p: P(t, .4, .9) });
      text('released 5 hours ago', 280, 260, { font: F.hand(32), align: 'center', c: C.red, p: P(t, .8, 1.4, E.lin) });
      hourglass(280, 330, .8, { p: P(t, 1.2, 1.6) });
      text('wait a few days: most poisoned', 280, 450, { font: F.hand(30), align: 'center', p: P(t, 2.0, 2.7, E.lin) });
      text('releases are caught by then', 280, 488, { font: F.hand(30), align: 'center', c: C.ink2, p: P(t, 2.4, 3.1, E.lin) });
      shape(SH.rect(620, 140, 560, 260, 16, 6), { p: P(t, 2.8, 3.2), fill: C.card, w: 3.2 });
      text('vendor/…/composer.json', 900, 210, { font: F.mono(22, 700), align: 'center', p: P(t, 3.1, 3.6) });
      text('"autoload": { "files": [ "boot.php" ] }', 900, 262, { font: F.mono(19), align: 'center', c: C.red, p: P(t, 3.4, 4.0, E.lin) });
      bug(900, 330, .7, { p: P(t, 3.8, 4.2) });
      text('code that runs on every request: flagged', 900, 450, { font: F.hand(30), align: 'center', p: P(t, 4.4, 5.1, E.lin) });
      caption('Supply-chain traps: fresh releases held back, suspicious autoloads flagged.', t, .9, 8.6, { hl: 'Supply-chain traps', size: 29 });
    } },
    { d: 7.4, draw(t) {
      const cols = [['runs where you are', () => laptop(250, 300, 1.3, { p: P(t, .2, .7), label: 'scan' }), 'your laptop, your CI — nowhere else'], ['nothing uploaded', () => cloud(640, 250, .9, { p: P(t, .6, 1.1), label: 'SaaS', font: F.hand(30) }), 'no account, no dashboard to trust'], ['open source', () => doc(970, 160, 130, 170, { p: P(t, 1.0, 1.5), title: 'MIT', lines: 6 }), 'read every check']];
      cols.forEach(([h, draw, sub], i) => { draw(); text(h, 250 + i * 390, 420, { font: F.title(32, 800), align: 'center', p: P(t, .5 + i * .4, 1.0 + i * .4) }); text(sub, 250 + i * 390, 465, { font: F.hand(30), align: 'center', c: C.ink2, p: P(t, .9 + i * .4, 1.6 + i * .4, E.lin) }); });
      if (t > 1.2) cross(640, 250, 2.4, { p: P(t, 1.2, 1.7) });
      caption('It reads your code where it already is, and sends it nowhere.', t, .9, 7.4, { hl: 'sends it nowhere.' });
    } },
    { d: 5.6, draw(t) { endCard(t, 'Security audit. One Artisan command.', 'free and open source · for Laravel · also inside Hackly and Larapilot', { size: 50, ul: 'One Artisan command.' }); } },
  ],
});
