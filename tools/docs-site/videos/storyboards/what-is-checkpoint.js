/* What is Checkpoint? The main explainer (home page). */
boot({
  scenes: [
    { d: 5.4, draw(t) {
      brandMark(640, 240, 2.3, { p: P(t, .2, 1.1, E.lin) });
      heading('Meet Checkpoint.', 640, 430, t, 1.0, { size: 88 });
      text('a security audit of your Laravel app, in one Artisan command', 640, 500, { font: F.hand(42), align: 'center', c: C.ink2, p: P(t, 1.9, 3.0, E.lin) });
      sparkle(440, 190, 1, { p: P(t, 1.4, 1.8) }); sparkle(840, 300, .8, { p: P(t, 1.6, 2.0) });
    } },
    { d: 8.6, draw(t) {
      shape(SH.rect(80, 120, 300, 330, 18, 6), { p: P(t, .1, .6), fill: C.paper2, w: 3.4 });
      text('firewall', 230, 300, { font: F.title(40, 800), align: 'center', p: P(t, .5, 1.0) });
      check(230, 360, 1.2, { p: P(t, 1.0, 1.4) });
      folder(520, 160, 380, 320, { p: P(t, 1.2, 1.8), label: '' });
      text('your repository', 710, 140, { font: F.hand(36), align: 'center', p: P(t, 1.4, 2.0, E.lin) });
      const leaks = [['sk_live_…', 710, 230], ['APP_DEBUG=true', 710, 295], ['whereRaw("$q")', 710, 360], ['a package from 1 hour ago', 710, 425]];
      leaks.forEach(([l, x, y], i) => { chip(x, y, l, { p: P(t, 2.0 + i * .5, 2.4 + i * .5), align: 'center', size: 17, font: F.mono(17, 700), fill: C.redSoft }); });
      thief(1110, 280, .9, { p: P(t, 3.6, 4.2) });
      caption('The leak is usually in the repository, not in the firewall.', t, 1.0, 8.6, { hl: 'in the repository', size: 30 });
    } },
    { d: 8.4, draw(t) {
      terminal(40, 130, 580, 150, { p: P(t, .1, .5), size: 19, title: 'my-app', chars: typed(t, .6, 26) + (t > 2 ? 200 : 0), lines: [{ c: 'php artisan checkpoint:scan', p: '~/my-app $' }, { o: 'Running every check…', col: C.termDim }] });
      const cats = ['CVEs: Composer, npm, PHP', 'hardcoded secrets', 'SQL & command injection', 'XSS · CSRF · SSRF', 'weak crypto & RNG', 'supply-chain traps', 'php.ini & public/', 'end-of-life versions'];
      cats.forEach((l, i) => chip(670 + (i % 2) * 300, 130 + Math.floor(i / 2) * 76, l, { p: P(t, 1.6 + i * .3, 2.0 + i * .3), size: 19, fill: i % 3 === 0 ? C.limeSoft : C.card }));
      text('from lockfile advisories to php.ini', 340, 420, { font: F.hand(34), align: 'center', p: P(t, 3.6, 4.4, E.lin) });
      caption('Dozens of checks, from known CVEs to hardcoded secrets.', t, 1.0, 8.4, { hl: 'hardcoded secrets.', size: 31 });
    } },
    { d: 8.8, draw(t) {
      const sev = [['PASS', C.limeSoft, 'Composer CVE Audit'], ['FAIL', C.redSoft, 'Hardcoded Secrets'], ['WARN', C.amberSoft, 'Environment Configuration']];
      sev.forEach(([s, f, l], i) => { chip(110, 160 + i * 90, s, { p: P(t, .2 + i * .4, .6 + i * .4), size: 22, fill: f }); text(l, 230, 168 + i * 90, { font: F.title(26, 700), p: P(t, .4 + i * .4, .9 + i * .4, E.lin) }); });
      text('[a1b2c3d4e5f6]', 230, 210 + 90, { font: F.mono(18), c: C.limeInk, p: P(t, 1.8, 2.4, E.lin) });
      text('a fingerprint per finding', 330, 450, { font: F.hand(32), align: 'center', p: P(t, 2.4, 3.0, E.lin) });
      text('suppress it once: it comes back when the code changes', 330, 495, { font: F.hand(28), align: 'center', c: C.ink2, p: P(t, 3.0, 3.8, E.lin) });
      const steps = ['git push', 'checkpoint:scan', 'deploy'];
      steps.forEach((l, i) => chip(780 + i * 0, 150 + i * 120, l, { p: P(t, 3.6 + i * .4, 4.0 + i * .4), align: 'center', size: 24, font: F.mono(22, 700), fill: i === 1 ? C.limeSoft : C.card }));
      arrow(780, 180, 780, 245, { p: P(t, 4.0, 4.3), bend: 0 }); arrow(780, 300, 780, 365, { p: P(t, 4.4, 4.7), bend: 0 });
      stopSign(1050, 300, 1.0, { p: P(t, 5.0, 5.5), label: 'FAIL = STOP' });
      text('GitHub Actions · GitLab CI · --json', 1000, 460, { font: F.hand(30), align: 'center', c: C.ink2, p: P(t, 5.6, 6.4, E.lin) });
      caption('A gate, not a report nobody reads: a failed check stops the deploy.', t, 1.0, 8.8, { hl: 'A gate', size: 29 });
    } },
    { d: 8.0, draw(t) {
      hourglass(200, 290, 1.5, { p: P(t, .1, .6) });
      text('a package released hours ago?', 200, 440, { font: F.hand(30), align: 'center', p: P(t, .6, 1.3, E.lin) });
      text('wait a few days', 200, 480, { font: F.hand(30), align: 'center', c: C.ink2, p: P(t, 1.0, 1.7, E.lin) });
      bug(560, 280, 1.2, { p: P(t, 1.6, 2.1) });
      text('suspicious vendor autoload', 560, 420, { font: F.hand(30), align: 'center', p: P(t, 2.0, 2.7, E.lin) });
      house(940, 300, 1.4, { p: P(t, 2.8, 3.3), roof: C.lime }); brandMark(940, 315, .55, { p: P(t, 3.2, 3.6) });
      text('runs locally: your code goes nowhere', 940, 440, { font: F.hand(30), align: 'center', p: P(t, 3.6, 4.4, E.lin) });
      caption('Supply-chain traps caught, and your code never leaves your machine.', t, 1.0, 8.0, { hl: 'never leaves', size: 29 });
    } },
    { d: 6.0, draw(t) { endCard(t, 'Security audit. One Artisan command.', 'free and open source · for Laravel · also inside Hackly and Larapilot', { size: 50, ul: 'One Artisan command.' }); } },
  ],
});
