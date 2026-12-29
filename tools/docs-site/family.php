<?php

/** The logos, as they are on each site (Cipi keeps its own look). */
const FAMILY_LOGOS = [
    'boogle' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>.b{fill:#0a0a0a}.f{fill:#fff}.e{fill:#7c3aed}@media (prefers-color-scheme:dark){.b{fill:#fafafa}.f{fill:#0a0a0a}.e{fill:#a78bfa}}</style><rect class="b" width="32" height="32" rx="8"/><path class="f" d="M9 8h2v2H9zM21 8h2v2h-2zM11 10h2v2h-2zM19 10h2v2h-2zM9 12h14v2H9zM7 14h4v2H7zM13 14h6v2h-6zM21 14h4v2h-4zM5 16h22v2H5zM5 18h2v4H5zM9 18h14v2H9zM25 18h2v4h-2zM9 20h2v2H9zM21 20h2v2h-2zM11 22h4v2h-4zM17 22h4v2h-4z"/><path class="e" d="M11 14h2v2h-2zM19 14h2v2h-2z"/></svg>',
    'checkin' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Checkin"><rect width="32" height="32" rx="7" fill="#1f0a16"/><path d="M10 14.2v-3.1a5.4 5.4 0 0 1 10.8 0v3.1" fill="none" stroke="#ec4899" stroke-width="2.6" stroke-linecap="round"/><rect x="5.8" y="13" width="19.2" height="14" rx="4.2" fill="#ec4899"/><circle cx="12.1" cy="18.6" r="1.35" fill="#1f0a16"/><circle cx="18.7" cy="18.6" r="1.35" fill="#1f0a16"/><circle cx="9.7" cy="21.3" r="1.05" fill="#f9a8d4"/><circle cx="21" cy="21.3" r="1.05" fill="#f9a8d4"/><path d="M13 21.4q2.4 2.3 4.8 0" fill="none" stroke="#1f0a16" stroke-width="1.4" stroke-linecap="round"/><circle cx="25.9" cy="25.9" r="4.3" fill="#fbcfe8" stroke="#1f0a16" stroke-width="1.3"/><path d="M24 26l1.25 1.25 2.4-2.6" fill="none" stroke="#1f0a16" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'checkpoint' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Checkpoint"><rect width="32" height="32" rx="7" fill="#14181f"/><rect x="5" y="6" width="3.5" height="20" rx="1" fill="#c41e3a"/><path fill="#f7f8fa" d="M12.2 16.2 17.1 21l7.7-10.4-2.1-1.55-5.55 7.5-2.85-2.85z"/><rect x="5" y="14.5" width="22" height="1.2" fill="#c41e3a" opacity=".35"/></svg>',
    'cipi' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Cipi"><rect width="32" height="32" rx="7" fill="#F2F4F1"/><rect x=".5" y=".5" width="31" height="31" rx="6.5" fill="none" stroke="#11140f" stroke-opacity=".12"/><text x="16" y="20.5" text-anchor="middle" font-family="ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif" font-size="11.5" font-weight="800" letter-spacing="-.4" fill="#11140f">cipi</text></svg>',
    'desktop' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Cipi Desktop"><rect width="32" height="32" rx="7" fill="#0d1310"/><g transform="translate(6.4 6.4) scale(.3)"><path d="M2 2h28v28H2zM2 34h28v28H2zM34 34h28v28H34z" fill="#f2f4f1"/><path d="M34 2h28v28H34z" fill="#84cc16"/><path d="M38 6h20v14h-8v3h4v3H42v-3h4v-3h-8z" fill="#14201a"/></g></svg>',
    'conn' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#0B1F1C"/><path d="M9 10.5 L16.5 16 L9 21.5" stroke="#2DD4A0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="18.5" y1="21.5" x2="24" y2="21.5" stroke="#2DD4A0" stroke-width="2.2" stroke-linecap="round"/></svg>',
    'hackly' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Hackly"><rect width="32" height="32" rx="7" fill="#151820"/><circle cx="16" cy="16" r="10" fill="none" stroke="#c026d3" stroke-width="1.2" opacity=".35"/><circle cx="16" cy="16" r="6.5" fill="none" stroke="#c026d3" stroke-width="1.2" opacity=".55"/><circle cx="16" cy="16" r="3" fill="#c026d3"/><path d="M16 16 L16 5 A11 11 0 0 1 25.5 20.5 Z" fill="#c026d3" opacity=".28"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3" stroke="#f4f6f9" stroke-width="1.4" stroke-linecap="round"/></svg>',
    'indiestats' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0C1929"/><path d="M7.5 21.5 L12.5 14.5 L17 18.5 L24.5 9.5" stroke="#2DD4BF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" /><circle cx="24.5" cy="9.5" r="1.6" fill="#2DD4BF"/></svg>',
    'johnny' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Johnny"><rect width="32" height="32" rx="7" fill="#12151c"/><g transform="translate(6.4 6.4) scale(.8)" fill="none" stroke="#fb923c" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></g></svg>',
    'larapilot' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7.5" fill="#0a0a0a"/><g fill="#fafaf7"><circle cx="16" cy="4.9" r="1.6"/><rect x="15.2" y="6" width="1.6" height="3.8" rx=".8"/><rect x="4.6" y="14.2" width="2.8" height="5.2" rx="1.2"/><rect x="24.6" y="14.2" width="2.8" height="5.2" rx="1.2"/><rect x="7.4" y="9.4" width="17.2" height="15.8" rx="3.6"/></g><g fill="#0a0a0a"><circle cx="12.7" cy="15.6" r="2"/><circle cx="19.3" cy="15.6" r="2"/><rect x="12.3" y="20.3" width="7.4" height="1.7" rx=".85"/></g></svg>',
    'partitura' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7.5" fill="#0a0a0a"/><g fill="#fafaf7"><rect x="4.6" y="15.4" width="2.8" height="5.2" rx="1.2"/><rect x="24.6" y="15.4" width="2.8" height="5.2" rx="1.2"/><rect x="7.4" y="10.8" width="17.2" height="15.2" rx="3.6"/><path d="M13.3 11.4V5L21.7 3.5v7.9h-1.35V6.05l-5.7 1.02v4.33z"/></g><g fill="#0a0a0a"><ellipse cx="12.1" cy="17.6" rx="2.45" ry="1.95" transform="rotate(-18 12.1 17.6)"/><ellipse cx="19.13" cy="16.6" rx="2.45" ry="1.95" transform="rotate(-18 19.13 16.6)"/><path d="M13.3 10.7h1.35v6.9H13.3zM20.35 10.7h1.35v5.9h-1.35z"/><rect x="12.4" y="21.9" width="7.2" height="1.6" rx=".8"/></g></svg>',
    'mario' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Mario"><rect width="32" height="32" rx="7" fill="#1a1012"/><g transform="translate(6.4 6.4) scale(.8)" fill="none" stroke="#f87171" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/></g></svg>',
    'local' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="127001.it"><rect width="32" height="32" rx="7" fill="#090a14"/><g transform="translate(6 6.6) scale(1.25)" shape-rendering="crispEdges"><path fill="#af90ff" d="M1 2h2v1h1v1h1v1h6V4h1V3h1V2h2v6h1v5h-2v1H2v-1H0V8h1z"/><path fill="#100e20" d="M4 8h2v3H4zm6 0h2v3h-2zM7 11h2v1H7z"/></g></svg>',
    'deploying' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Deploying.it"><rect width="32" height="32" rx="7" fill="#090c0f"/><g transform="translate(5.65 5.65) scale(1.15)" shape-rendering="crispEdges"><path fill="#b0ff43" fill-rule="evenodd" d="M17 1v6h-1v2h-2v2h-1v4h-2v1H9v-4H6V9H2V7h1V5h4V4h2V2h2V1zM10 5v3h3V5zM4 12h2v2H5v2H3v1H1v-2h1v-2h2z"/></g></svg>',
    'misterdev' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Mister Dev"><rect width="32" height="32" rx="7" fill="#3d5a73"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"><path d="M11 8.75 5.5 16 11 23.25" stroke="#fff"/><path d="M17.4 8.75 14.6 23.25" stroke="#8eabc4"/><path d="M21 8.75 26.5 16 21 23.25" stroke="#fff"/></g></svg>',
    'newsletter' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>.b{fill:#10161f}.f{fill:#fff}.e{fill:#3b82f6}@media (prefers-color-scheme:dark){.b{fill:#f2f5fa}.f{fill:#10161f}.e{fill:#1d6fd8}}</style><rect class="b" width="32" height="32" rx="8"/><path class="f" d="M7 10h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1z"/><path class="e" d="M6.3 10.5 16 18l9.7-7.5A1 1 0 0 0 25 10H7a1 1 0 0 0-.7.5z"/></svg>',
    'studio' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Studio"><rect width="32" height="32" rx="7" fill="#111a08"/><g fill="#a3e635"><circle cx="10.5" cy="17.5" r="5.5"/><circle cx="17" cy="13" r="7"/><circle cx="23.5" cy="17.5" r="5"/><rect x="5" y="18.5" width="23.5" height="6.5" rx="3.25"/></g><g fill="#111a08"><circle cx="17" cy="9.2" r="1.1"/><rect x="16.4" y="10" width="1.2" height="2.2" rx=".6"/><rect x="9.9" y="15.2" width="1.8" height="3.2" rx=".8"/><rect x="22.3" y="15.2" width="1.8" height="3.2" rx=".8"/><rect x="11.8" y="12" width="10.4" height="9.2" rx="2.4"/></g><g fill="#a3e635"><circle cx="14.9" cy="15.6" r="1.25"/><circle cx="19.1" cy="15.6" r="1.25"/><rect x="14.6" y="18.4" width="4.8" height="1.15" rx=".575"/></g></svg>',
    'hub' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="Hub"><rect width="32" height="32" rx="7" fill="#12122b"/><path d="M9.5 8h3.6v6.4h5.8V8h3.6v16h-3.6v-6.5h-5.8V24H9.5z" fill="#818cf8"/></svg>',
];

/**
 * The family of products, for the footer of every docs site. One list, the same on every site:
 * to add a product, add it here and copy this file to the other sites (tools/docs-site/family.php).
 *
 * @return list<array{id: string, name: string, url: string, color: string, tile: string, tagline: string}>
 */
function family_products(): array
{
    return [
        ['id' => 'cipi', 'name' => 'Cipi', 'url' => 'https://cipi.sh/', 'color' => '#5b6b52', 'tile' => '#F2F4F1', 'tagline' => 'The self-hosted deploy platform for Laravel and PHP'],
        ['id' => 'desktop', 'name' => 'Cipi Desktop', 'url' => 'https://desktop.cipi.sh/', 'color' => '#84cc16', 'tile' => '#0d1310', 'tagline' => 'Local PHP development on .test, for macOS and Linux'],
        ['id' => 'larapilot', 'name' => 'Larapilot', 'url' => 'https://larapilot.web.ap.it/', 'color' => '#fde047', 'tile' => '#0a0a0a', 'tagline' => 'Spec-driven AI development for Laravel'],
        ['id' => 'partitura', 'name' => 'Partitura', 'url' => 'https://partitura.web.ap.it/', 'color' => '#8fd3ff', 'tile' => '#0a0a0a', 'tagline' => 'Spec-driven AI development for Symfony'],
        ['id' => 'studio', 'name' => 'Studio', 'url' => 'https://studio.web.ap.it/', 'color' => '#a3e635', 'tile' => '#111a08', 'tagline' => 'Your whole studio on one server'],
        ['id' => 'hub', 'name' => 'Hub', 'url' => 'https://hub.web.ap.it/', 'color' => '#818cf8', 'tile' => '#12122b', 'tagline' => 'A private Git platform for PHP teams'],
        ['id' => 'johnny', 'name' => 'Johnny', 'url' => 'https://johnny.web.ap.it/', 'color' => '#fb923c', 'tile' => '#12151c', 'tagline' => 'S3-compatible storage on your own VPS'],
        ['id' => 'mario', 'name' => 'Mario', 'url' => 'https://mario.web.ap.it/', 'color' => '#f87171', 'tile' => '#1a1012', 'tagline' => 'Your own MariaDB server, with a panel and an API'],
        ['id' => 'checkin', 'name' => 'Checkin', 'url' => 'https://checkin.web.ap.it/', 'color' => '#ec4899', 'tile' => '#1f0a16', 'tagline' => 'One account and single sign-on for every app'],
        ['id' => 'checkpoint', 'name' => 'Checkpoint', 'url' => 'https://checkpoint.web.ap.it/', 'color' => '#c41e3a', 'tile' => '#ffffff', 'tagline' => 'A Laravel security scanner in one Artisan command'],
        ['id' => 'hackly', 'name' => 'Hackly', 'url' => 'https://hackly.web.ap.it/', 'color' => '#d946ef', 'tile' => '#151820', 'tagline' => 'Scan your domains and code, triage, prove it'],
        ['id' => 'boogle', 'name' => 'Boogle', 'url' => 'https://boogle.web.ap.it/', 'color' => '#8b5cf6', 'tile' => '#0a0a0a', 'tagline' => 'Exceptions and uptime of your Laravel apps'],
        ['id' => 'conn', 'name' => 'Conn', 'url' => 'https://conn.web.ap.it/', 'color' => '#2dd4a0', 'tile' => '#0b1f1c', 'tagline' => 'SSH connections by alias, from one Bash script'],
        ['id' => 'indiestats', 'name' => 'IndieStats', 'url' => 'https://indiestats.web.ap.it/', 'color' => '#2dd4bf', 'tile' => '#0c1929', 'tagline' => 'Privacy-friendly web analytics, no cookies'],
        ['id' => 'newsletter', 'name' => 'Newsletter', 'url' => 'https://newsletter.web.ap.it/', 'color' => '#3b82f6', 'tile' => '#10161f', 'tagline' => 'Email newsletters, automations and A/B tests'],
        ['id' => 'misterdev', 'name' => 'Mister Dev', 'url' => 'https://misterdev.it/', 'color' => '#8eabc4', 'tile' => '#14202b', 'tagline' => 'Free tools, website checks and guides for developers'],
        ['id' => 'local', 'name' => '127001.it', 'url' => 'https://127001.it/', 'color' => '#b49aff', 'tile' => '#090a14', 'tagline' => 'Real subdomains on localhost, with no hosts file'],
        ['id' => 'deploying', 'name' => 'Deploying.it', 'url' => 'https://deploying.it/', 'color' => '#b0fa49', 'tile' => '#090c0f', 'tagline' => 'Free generators for Docker, Nginx and CI/CD pipelines'],
    ];
}

/**
 * The family band of the footer: a dark stage that shows one product at a time in its own colours, and a row of
 * tabs with every product. It moves on by itself (a bar fills under the selected tab; hovering, keyboard focus, the
 * pause button, a hidden band or a preference for reduced motion stop it), and the arrows, the tabs, the keyboard
 * and a swipe choose. `$current` is the site it is on: its product comes first on the stage.
 */
function family_band(string $current): string
{
    $products = family_products();
    $count = count($products);
    $logos = FAMILY_LOGOS;
    $active = 0;

    foreach ($products as $i => $product) {
        if ($product['id'] === $current) {
            $active = $i;
        }
    }

    $e = fn (string $value): string => htmlspecialchars($value, ENT_QUOTES);
    $tabs = '';
    $panels = '';

    foreach ($products as $i => $product) {
        $id = $product['id'];
        $on = $i === $active;
        $here = $id === $current;
        $logo = $e('data:image/svg+xml,'.rawurlencode($logos[$id] ?? ''));
        $host = rtrim((string) preg_replace('#^https?://#', '', $product['url']), '/');
        $colours = '--fam:'.$product['color'].';--fam-tile:'.$product['tile'];

        $tabs .= '<button type="button" role="tab" class="family-tab'.($here ? ' is-here' : '').'" id="family-tab-'.$id.'" aria-controls="family-panel-'.$id.'"'
            .' aria-selected="'.($on ? 'true' : 'false').'" tabindex="'.($on ? '0' : '-1').'" data-color="'.$e($product['color']).'" style="'.$colours.'">'
            .'<img src="'.$logo.'" alt="" width="30" height="30" loading="lazy">'
            .'<span>'.$e($product['name']).'</span>'
            .'<i class="family-progress" aria-hidden="true"></i>'
            .'</button>';

        $panels .= '<div class="family-panel'.($on ? ' is-active' : '').'" role="tabpanel" id="family-panel-'.$id.'" aria-labelledby="family-tab-'.$id.'"'.($on ? '' : ' aria-hidden="true"').' style="'.$colours.'">'
            .'<div class="family-copy">'
            .'<p class="family-count">'.sprintf('%02d / %02d', $i + 1, $count).($here ? ' <span class="family-here">You are here</span>' : '').'</p>'
            .'<p class="family-name">'.$e($product['name']).'</p>'
            .'<p class="family-tagline">'.$e($product['tagline']).'</p>'
            .'<a class="family-cta" href="'.$e($product['url']).'"'.($here ? ' aria-current="page"' : '').($on ? '' : ' tabindex="-1"').'>'.$e($host).' <span aria-hidden="true">→</span></a>'
            .'</div>'
            .'<div class="family-art" aria-hidden="true"><i></i><img src="'.$logo.'" alt="" width="96" height="96" loading="lazy"></div>'
            .'</div>';
    }

    $arrow = fn (string $path): string => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'.$path.'"/></svg>';

    return '<section class="family" aria-labelledby="family-title" data-family style="--fam-stage:'.$products[$active]['color'].'">'
        .'<div class="family-head"><div>'
        .'<p class="family-kicker"><span class="family-dots" aria-hidden="true">'.implode('', array_map(fn (array $p): string => '<i style="background:'.$p['color'].'"></i>', $products)).'</span>The family · '.$count.' projects</p>'
        .'<h4 id="family-title">Tools for Laravel and PHP teams, made to work together.</h4>'
        .'</div><div class="family-controls">'
        .'<button type="button" class="family-arrow" data-family-prev aria-label="Previous project">'.$arrow('m15 18-6-6 6-6').'</button>'
        .'<button type="button" class="family-arrow" data-family-play aria-label="Pause" aria-pressed="false"><svg class="i-pause" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg><svg class="i-play" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10-6.5a1 1 0 0 0 0-1.72l-10-6.5A1 1 0 0 0 8 5.5z"/></svg></button>'
        .'<button type="button" class="family-arrow" data-family-next aria-label="Next project">'.$arrow('m9 18 6-6-6-6').'</button>'
        .'</div></div>'
        .'<div class="family-stage" data-family-stage aria-live="off">'.$panels.'</div>'
        .'<div class="family-tabs" role="tablist" aria-label="The projects of the family">'.$tabs.'</div>'
        .'</section>';
}
