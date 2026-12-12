/* Product demo: install, scan, gate the pipeline */
bootDemo({
  "kicker": "Demo · Terminal",
  "title": "Install, scan, gate the deploy",
  "sub": "One Composer command, one Artisan command, one pipeline.",
  "cta": "checkpoint.web.ap.it/docs/installation",
  "points": ["Dozens of checks in one command", "A gate in GitHub Actions or GitLab CI", "Runs locally: your code goes nowhere"],
  "chapters": [
    { "term": "install", "label": "Install it as a dev dependency", "short": "Install", "sub": "As a dev dependency", "notes": [[1.0, "Auto-discovered: nothing to register."]] },
    { "term": "scan", "label": "Run the scan", "short": "Scan", "sub": "PASS, WARN, FAIL", "speed": 1.1, "notes": [[3.5, "Every finding has a fingerprint, for suppressions that expire when the code changes."]] },
    { "term": "ci", "label": "Gate the pipeline", "short": "CI", "sub": "A failed check stops the deploy", "notes": [[1.2, "A failed check stops the deploy, on GitHub Actions or GitLab CI."]] }
  ]
});
