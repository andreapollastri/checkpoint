<?php

declare(strict_types=1);

/** The order of the docs, by section: the sidebar, the pager, llms.txt. */
function nav_sections(): array
{
    return [
        'Start' => ['/docs/', '/docs/requirements/', '/docs/installation/', '/docs/companion-tools/'],
        'Scanning' => ['/docs/usage/', '/docs/example-output/', '/docs/configuration/'],
        'Extend and automate' => ['/docs/custom-checks/', '/docs/ci/'],
        'Inside' => ['/docs/architecture/', '/docs/security/', '/docs/limitations/', '/docs/changelog/'],
    ];
}

function docs_nav(array $pages): array
{
    $nav = [];
    foreach (nav_sections() as $section => $paths) {
        foreach ($paths as $path) {
            if (isset($pages[$path])) {
                $nav[$section][] = ['path' => $path, 'label' => $pages[$path]['nav'] ?? $pages[$path]['title']];
            }
        }
    }

    return $nav;
}

function flat_nav(): array
{
    $flat = [];
    foreach ($GLOBALS['docsNav'] as $section => $items) {
        foreach ($items as $item) {
            $flat[] = $item + ['section' => $section];
        }
    }

    return $flat;
}

function e(?string $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function asset(string $file): string
{
    return $GLOBALS['assets'][$file] ?? '/assets/'.$file;
}

function slugify(string $text): string
{
    $text = strtolower(trim(strip_tags(html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8'))));
    $text = (string) preg_replace('/[^a-z0-9]+/', '-', $text);

    return trim($text, '-') ?: 'section';
}

function og_slug(string $path): string
{
    return $path === '/' ? 'home' : (trim(str_replace(['/docs/', '/'], ['', '-'], $path), '-') ?: 'docs');
}

/** Inline icons, 24px grid, stroke — the lucide shapes. */
function icon(string $name, string $class = ''): string
{
    $p = [
        'arrow' => '<path d="M5 12h14M13 6l6 6-6 6"/>',
        'github' => '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
        'search' => '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        'sun' => '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
        'moon' => '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
        'menu' => '<path d="M4 6h16M4 12h16M4 18h16"/>',
        'copy' => '<rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
        'check' => '<path d="M20 6 9 17l-5-5"/>',
        'play' => '<path d="M7 4v16l13-8z"/>',
        'pause' => '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
        'replay' => '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
        'prev' => '<path d="m15 18-6-6 6-6"/>',
        'next' => '<path d="m9 18 6-6-6-6"/>',
        'expand' => '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
        'info' => '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
        'alert' => '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
        'spark' => '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2Z"/>',
        'book' => '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
        'edit' => '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
        'external' => '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        'terminal' => '<path d="m4 17 6-6-6-6M12 19h8"/>',
        'cloud' => '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
        'globe' => '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>',
        'server' => '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01M6 18h.01"/>',
        'shield' => '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
        'rocket' => '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
        'bug' => '<path d="m8 2 1.88 1.88M14.12 3.88 16 2M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6M12 20v-9M6.53 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M20.97 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
        'fingerprint' => '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4M14 13.12c0 2.38 0 6.38-1 8.88M17.29 21.02c.12-.6.43-2.3.5-3.02M2 12a10 10 0 0 1 18-6M2 16h.01M21.8 16c.2-2 .131-5.354 0-6M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2M8.65 22c.21-.66.45-1.32.57-2M9 6.8a6 6 0 0 1 9 5.2v2"/>',
        'archive' => '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
        'database' => '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
        'key' => '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
        'git' => '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12"/>',
        'users' => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
        'hand' => '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
        'eye' => '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
        'folder' => '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
        'refresh' => '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
        'chat' => '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
        'branch' => '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
        'lock' => '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        'activity' => '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
        'mail' => '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
        'keyboard' => '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>',
        'layers' => '<path d="m12.83 2.18 8.58 3.9a1 1 0 0 1 0 1.83l-8.58 3.91a2 2 0 0 1-1.66 0L2.6 7.91a1 1 0 0 1 0-1.83l8.58-3.9a2 2 0 0 1 1.66 0Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65M22 12.65l-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
        'link' => '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
        'code' => '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
        'clock' => '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
        'check-circle' => '<path d="M21.8 10A10 10 0 1 1 17 3.34"/><path d="m9 11 3 3L22 4"/>',
        'moon-sun' => '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2"/>',
    ][$name] ?? '';

    return '<svg class="'.e($class).'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'.$p.'</svg>';
}

/** The mark of Checkpoint: a barrier and a tick, in the colours of the theme. */
function logo(string $class = ''): string
{
    return '<svg class="logo '.e($class).'" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" class="logo-bg"/>'
        .'<rect class="logo-fg" x="5" y="6" width="3.5" height="20" rx="1"/>'
        .'<path class="logo-mark" d="M12.2 16.2 17.1 21l7.7-10.4-2.1-1.55-5.55 7.5-2.85-2.85z"/>'
        .'<rect class="logo-fg" x="5" y="14.5" width="22" height="1.2" opacity=".35"/></svg>';
}

/** A hand-drawn arrow for an annotation (aria-hidden). */
function scribble(int $variant = 1): string
{
    $d = [
        1 => 'M6 40 C 24 34, 44 22, 62 8 M50 6 L63 7 L60 20',
        2 => 'M4 8 C 22 10, 44 22, 60 40 M47 40 L61 41 L60 28',
        3 => 'M66 40 C 46 36, 26 24, 8 8 M8 22 L7 8 L20 7',
    ][$variant];

    return '<svg viewBox="0 0 70 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'.$d.'"/></svg>';
}

function copy_button(): string
{
    return '<button type="button" class="copy" data-copy aria-label="Copy">'.icon('copy', 'cp').icon('check', 'ok').'</button>';
}

function code(string $text, string $lang = 'bash', ?string $title = null): string
{
    $title ??= ['bash' => 'Terminal', 'json' => 'JSON', 'yaml' => 'YAML', 'php' => 'PHP', 'dotenv' => '.env', 'text' => 'Text', 'markdown' => 'Markdown'][$lang] ?? $lang;
    $html = highlight(rtrim($text, "\n"), $lang);

    return '<div class="code"><div class="code-bar"><span>'.e($title).'</span>'.copy_button().'</div><pre><code>'.$html.'</code></pre></div>';
}

/** A tree of files or a sketch in text, already HTML: comments in <span class="c">. Nothing to copy. */
function tree(string $html, string $title = 'Files'): string
{
    return '<div class="code code-tree"><div class="code-bar"><span>'.e($title).'</span></div><pre><code>'.rtrim($html, "\n").'</code></pre></div>';
}

function highlight(string $text, string $lang): string
{
    $lines = explode("\n", $text);
    $out = [];
    foreach ($lines as $line) {
        $out[] = match ($lang) {
            'bash' => hl_bash($line),
            'dotenv' => hl_comment($line, '#', static fn (string $s): string => preg_replace('/^([A-Z0-9_]+)(=)/', '<span class="k">$1</span>$2', e($s)) ?? e($s)),
            'yaml' => hl_comment($line, '#', static fn (string $s): string => preg_replace('/^(\s*-?\s*)([\w.\-]+)(:)/', '$1<span class="k">$2</span>$3', e($s)) ?? e($s)),
            'json' => preg_replace(['/(&quot;[^&]*?&quot;)(\s*:)/', '/(:\s*)(&quot;.*?&quot;)/'], ['<span class="k">$1</span>$2', '$1<span class="s">$2</span>'], e($line)) ?? e($line),
            'php' => hl_comment($line, '//', static fn (string $s): string => preg_replace(["/('[^']*')/", '/\b(function|return|use|class|public|fn|new)\b/'], ['<span class="s">$1</span>', '<span class="f">$1</span>'], e($s)) ?? e($s)),
            default => e($line),
        };
    }

    return implode("\n", $out);
}

function hl_comment(string $line, string $mark, callable $rest): string
{
    $pos = strpos($line, $mark);
    if ($pos !== false && ($mark !== '#' || $pos === 0 || $line[$pos - 1] === ' ')) {
        return $rest(substr($line, 0, $pos)).'<span class="c">'.e(substr($line, $pos)).'</span>';
    }

    return $rest($line);
}

function hl_bash(string $line): string
{
    return hl_comment($line, '#', static function (string $s): string {
        $s = e($s);
        $s = (string) preg_replace('/(&quot;.*?&quot;|&#039;.*?&#039;)/', '<span class="s">$1</span>', $s);
        $s = (string) preg_replace('/(^|\s|\|\s)(sudo|wget|bash|php artisan|php|composer|npm|node|git|cd|cp|touch|systemctl|supervisorctl|crontab|cipi|curl)(?=\s|$)/', '$1<span class="k">$2</span>', $s);
        $s = (string) preg_replace('/(\s)(--?[a-z][\w-]*)/', '$1<span class="f">$2</span>', $s);

        return $s;
    });
}

/**
 * The address of an image or a video of docs/, with the fingerprint of its content: /img/ and /video/ are
 * cached for a week, so a picture that changes under the same name would stay old for that long.
 */
function media(string $path): string
{
    $file = dirname(__DIR__, 2).'/docs'.$path;

    return is_file($file) ? $path.'?v='.substr((string) sha1_file($file), 0, 10) : $path;
}

/** [width, height] of a screenshot of docs/img/shots/. */
function shot_size(string $name): array
{
    static $cache = [];
    $file = dirname(__DIR__, 2).'/docs/img/shots/'.$name.'.webp';
    if (! is_file($file)) {
        fwrite(STDERR, "! no screenshot docs/img/shots/{$name}.webp — run node media.mjs\n");
    }

    return $cache[$name] ??= (is_file($file) ? (array_slice(getimagesize($file) ?: [2880, 1800], 0, 2)) : [2880, 1800]);
}

/** The address a screenshot was taken at, for the bar of its frame. */
function shot_url(string $name): string
{
    return 'checkpoint.web.ap.it';
}

/** A screenshot of Checkpoint, framed, with its 1080 and full sizes. */
function shot(string $name, string $alt, array $o = []): string
{
    [$w, $h] = shot_size($name);
    $dir = dirname(__DIR__, 2).'/docs/img/shots/';
    $small = is_file($dir.$name.'-1080.webp');
    $src = media('/img/shots/'.$name.'.webp');
    $srcset = $small ? ' srcset="'.media('/img/shots/'.$name.'-1080.webp').' 1080w, '.$src.' '.$w.'w" sizes="'.e($o['sizes'] ?? '(max-width: 980px) 100vw, 780px').'"' : '';
    $img = '<img src="'.$src.'"'.$srcset.' width="'.$w.'" height="'.$h.'" alt="'.e($alt).'"'.(($o['eager'] ?? false) ? ' fetchpriority="high"' : ' loading="lazy"').' decoding="async">';
    $url = $o['url'] ?? shot_url($name);
    $inner = ($o['link'] ?? true) ? '<a href="'.$src.'" data-zoom aria-label="'.e('Open the full screenshot: '.$alt).'">'.$img.'</a>' : $img;
    $frame = '<div class="frame">'.($url === false ? '' : '<div class="frame-bar" aria-hidden="true"><i></i><i></i><i></i><span>'.e($url).'</span></div>').$inner.'</div>';
    if ($o['bare'] ?? false) {
        return $frame;
    }

    return '<figure class="shot'.(isset($o['class']) ? ' '.e($o['class']) : '').'">'.$frame.(isset($o['caption']) ? '<figcaption>'.$o['caption'].'</figcaption>' : '').'</figure>';
}

/** Two screenshots side by side. */
function shots(string ...$figures): string
{
    return '<div class="shot-pair">'.implode('', $figures).'</div>';
}

/**
 * The real screens, in motion: short clips over the screenshots — a camera pans and zooms, a cursor clicks,
 * a caption says what happens. Several clips get a chapter list; one clip plays alone. Defined in clips.php.
 *
 *   clips()                          every clip of the tour, with chapters
 *   clips(['ask', 'approve'])        some of them
 *   clips(['approve'], ['caption' => '…'])   one clip, in a page of the docs
 */
function clips(array $names = [], array $o = []): string
{
    static $defs = null;
    $defs ??= require __DIR__.'/clips.php';
    $names = $names ?: array_keys($defs);
    $data = [];
    $imgs = [];
    foreach ($names as $n) {
        if (! isset($defs[$n])) {
            throw new RuntimeException("no clip {$n} in clips.php");
        }
        $data[$n] = $defs[$n];
        foreach ($defs[$n]['shots'] as $s) {
            [$w, $h] = shot_size($s['img']);
            $imgs[$s['img']] = ['src' => media('/img/shots/'.$s['img'].'.webp'), 'ar' => round($h / $w, 5), 'url' => shot_url($s['img'])];
        }
    }
    $single = count($names) === 1;
    $first = $data[$names[0]];
    $poster = $imgs[$first['shots'][0]['img']]['src'];
    $label = $o['label'] ?? ($single ? $first['title'].': '.$first['sub'] : 'Checkpoint at work');
    $json = json_encode(['clips' => $data, 'order' => $names, 'imgs' => $imgs], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG);

    $list = '';
    if (! $single) {
        $list = '<ol class="clips-list" role="tablist" aria-label="Chapters">';
        foreach ($names as $i => $n) {
            $list .= '<li><button type="button" role="tab" data-clip="'.e($n).'" aria-selected="'.($i === 0 ? 'true' : 'false').'"><span class="clips-n">'.str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT).'</span><b>'.e($data[$n]['title']).'</b><small>'.e($data[$n]['sub']).'</small><i class="clips-prog"></i></button></li>';
        }
        $list .= '</ol>';
    }
    // Without JavaScript, or before it runs: the first screen of the first clip, and every caption as a list.
    $captions = '';
    foreach ($names as $n) {
        foreach ($data[$n]['shots'] as $s) {
            $captions .= '<li>'.e($s['cap']).'</li>';
        }
    }
    $player = '<figure class="clips-player">'
        .'<div class="clips-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="clips-url" data-clips-url>'.e(shot_url($first['shots'][0]['img'])).'</span>'
        .'<span class="clips-ctl"><button type="button" data-clips-prev aria-label="Previous screen">'.icon('prev').'</button><button type="button" data-clips-pp aria-label="Pause">'.icon('pause', 'pause').icon('play', 'play').'</button><button type="button" data-clips-next aria-label="Next screen">'.icon('next').'</button><button type="button" data-clips-full aria-label="Full screen">'.icon('expand').'</button></span></div>'
        .'<div class="clips-stage" role="img" aria-label="'.e($label).'"><img class="clips-img on" src="'.$poster.'" alt="" decoding="async"><img class="clips-img" alt="" decoding="async"><div class="clips-cursor" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6.2 1.6L9.8 19 5 3z" fill="#fff" stroke="#14181f" stroke-width="1.4" stroke-linejoin="round"/></svg></div><button type="button" class="clips-big" data-clips-pp aria-label="Play">'.icon('play').'</button></div>'
        .'<figcaption class="clips-cap"><span class="clips-steps" data-clips-steps></span><span class="clips-title" data-clips-title>'.e($first['title']).'</span><span class="clips-text" aria-live="polite" data-clips-cap>'.e($first['shots'][0]['cap']).'</span></figcaption>'
        .'</figure>';
    $noscript = '<ul class="clips-fallback">'.$captions.'</ul>';
    $html = '<div class="clips'.($single ? ' clips-single' : '').'" data-clips>'.$list.$player.$noscript.'<script type="application/json" class="clips-data">'.$json.'</script></div>';
    if ($single && isset($o['caption'])) {
        return '<figure class="shot clip-figure">'.$html.'<figcaption>'.$o['caption'].'</figcaption></figure>';
    }

    return $html;
}

/**
 * An animated terminal: what a command prints, typed and played when it scrolls in; a click skips to the end.
 * Steps: ['c' => 'command'] typed · ['o' => 'line' | [[text, class], …], 'd' => ms before] printed ·
 * ['bar' => 'label', 'ms' => 1600] a progress bar · ['wait' => ms] · ['ask' => 'Question', 'a' => 'answer'] a prompt typed into.
 */
function term(array $script, array $o = []): string
{
    $title = $o['title'] ?? 'Terminal';
    $prompt = $o['prompt'] ?? '~$';
    $json = json_encode($script, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG);
    $copy = implode("\n", array_map(static fn (array $s): string => $s['c'], array_filter($script, static fn (array $s): bool => isset($s['c']) && empty($s['nocopy']))));
    // The final state, for no JavaScript and for reduced motion: every line, at once.
    $static = '';
    foreach ($script as $s) {
        if (isset($s['c'])) {
            $static .= '<span class="term-line"><span class="term-prompt">'.e($s['p'] ?? $prompt).'</span> <span class="term-cmd">'.e($s['c']).'</span></span>';
        }
        if (isset($s['ask'])) {
            $static .= '<span class="term-line">'.e($s['ask']).' <span class="term-cmd">'.e($s['a'] ?? '').'</span></span>';
        }
        if (isset($s['o'])) {
            $static .= '<span class="term-line">'.term_out($s['o']).'</span>';
        }
        if (isset($s['bar'])) {
            $static .= '<span class="term-line"><span class="t-dim">'.e($s['bar']).'</span><span class="term-progress" style="--p:1"></span> <span class="t-ok">done</span></span>';
        }
    }

    return '<div class="term'.(isset($o['class']) ? ' '.e($o['class']) : '').'" data-term data-prompt="'.e($prompt).'"'.(isset($o['autoplay']) ? ' data-autoplay="'.e($o['autoplay']).'"' : '').'>'
        .'<div class="term-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="term-title" data-term-title>'.e($title).'</span>'
        .'<span class="term-actions"><button type="button" data-term-replay aria-label="Replay">'.icon('replay').'<span>Replay</span></button>'
        .($copy !== '' ? '<button type="button" data-term-copy aria-label="Copy the commands" data-text="'.e($copy).'">'.icon('copy', 'cp').icon('check', 'ok').'<span>Copy</span></button>' : '').'</span></div>'
        .'<pre class="term-body" tabindex="0" aria-label="'.e($title).'">'.$static.'</pre>'
        .'<script type="application/json" class="term-script">'.$json.'</script></div>';
}

/** The installation as five steps beside one terminal: pick a step, watch it run (install-steps.php). */
function install_player(bool $more = true): string
{
    static $n = 0;
    $steps = require __DIR__.'/install-steps.php';
    $list = '<ol class="qs-steps" role="tablist" aria-label="The installation, step by step">';
    foreach ($steps as $i => $s) {
        $list .= '<li class="qs-step"><button type="button" role="tab" data-step="'.$i.'" aria-selected="'.($i === 0 ? 'true' : 'false').'" tabindex="'.($i === 0 ? '0' : '-1').'"><b>'.e($s['label']).'</b><small>'.$s['text'].'</small></button></li>';
    }
    $list .= '</ol>';
    $data = json_encode(array_map(static fn (array $s): array => ['title' => $s['title'], 'script' => $s['script']], $steps), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG);
    $term = term($steps[0]['script'], ['title' => $steps[0]['title'], 'prompt' => $steps[0]['prompt'] ?? '~$']);

    return '<div class="qs" data-qs id="install-player-'.(++$n).'"><div>'.$list.'<p class="qs-after">Click the terminal to skip to the end of a step.'.($more ? ' The full walkthrough is in <a href="/docs/installation/">Installation</a>, pipelines in <a href="/docs/ci/">CI/CD integration</a>.' : '').'</p></div><div>'.$term.'</div><script type="application/json" class="qs-data">'.$data.'</script></div>';
}

function term_out(string|array $o): string
{
    if (is_string($o)) {
        return e($o);
    }

    return implode('', array_map(static fn (array|string $seg): string => is_string($seg) ? e($seg) : ($seg[1] ? '<span class="'.implode(' ', array_map(static fn (string $c): string => 't-'.$c, explode(' ', $seg[1]))).'">'.e($seg[0]).'</span>' : e($seg[0])), $o));
}

function callout(string $html, string $kind = 'note'): string
{
    $icon = ['note' => 'info', 'tip' => 'spark', 'warn' => 'alert'][$kind] ?? 'info';

    return '<div class="callout '.e($kind).'">'.icon($icon).'<div>'.$html.'</div></div>';
}

/** @param list<string> $head  @param list<list<string>> $rows  cells are HTML */
function table(array $head, array $rows): string
{
    $h = '<tr>'.implode('', array_map(static fn (string $c): string => '<th>'.$c.'</th>', $head)).'</tr>';
    $b = implode('', array_map(static fn (array $r): string => '<tr>'.implode('', array_map(static fn (string $c): string => '<td>'.$c.'</td>', $r)).'</tr>', $rows));

    return '<div class="table-wrap"><table><thead>'.$h.'</thead><tbody>'.$b.'</tbody></table></div>';
}

/** @param list<array{0:string,1:string,2:string,3?:string}> $items  [href, title, text, icon] */
function cards(array $items): string
{
    return '<div class="cards">'.implode('', array_map(static fn (array $i): string => '<a class="card" href="'.e($i[0]).'">'.(isset($i[3]) ? icon($i[3], 'card-icon') : '').'<strong class="card-title">'.$i[1].'</strong><p>'.$i[2].'</p></a>', $items)).'</div>';
}

const INSTALL = 'composer require --dev andreapollastri/checkpoint';

function install(string $command = INSTALL, string $id = ''): string
{
    return '<div class="install"><span class="prompt" aria-hidden="true">$</span><code'.($id ? ' id="'.e($id).'"' : '').'>'.e($command).'</code>'.copy_button().'</div>';
}

/** Gives every h2/h3 an id and an anchor; returns the HTML and the table of contents. */
function anchor_headings(string $html, bool $links = true): array
{
    $toc = [];
    $seen = [];
    $html = (string) preg_replace_callback('/<h([23])(\s[^>]*)?>(.*?)<\/h\1>/s', static function (array $m) use (&$toc, &$seen, $links): string {
        $attrs = $m[2] ?? '';
        if (preg_match('/\sid="([^"]+)"/', $attrs, $id) === 1) {
            $slug = $id[1];
        } else {
            $slug = slugify($m[3]);
            $base = $slug;
            $i = 2;
            while (isset($seen[$slug])) {
                $slug = $base.'-'.$i++;
            }
            $attrs .= ' id="'.$slug.'"';
        }
        $seen[$slug] = true;
        if (! str_contains($attrs, 'data-notoc')) {
            // The words of the heading: an entity in it (&amp;) is written again by whoever prints them.
            $toc[] = ['level' => (int) $m[1], 'id' => $slug, 'text' => html_entity_decode(trim(strip_tags($m[3])), ENT_QUOTES | ENT_HTML5, 'UTF-8')];
        }

        return '<h'.$m[1].$attrs.'>'.$m[3].($links ? '<a class="anchor" href="#'.$slug.'" aria-label="Link to this section">#</a>' : '').'</h'.$m[1].'>';
    }, $html);

    return [$html, $toc];
}

function text_of(string $html, bool $keepCode = false): string
{
    $html = (string) preg_replace(['/<svg.*?<\/svg>/s', '/<script.*?<\/script>/s', '/<a class="anchor"[^>]*>#<\/a>/', '/<button.*?<\/button>/s', '/<ul class="clips-fallback">.*?<\/ul>/s', '/<(ol|div) class="clips-list".*?<\/ol>/s', '/<figure class="clips-player">.*?<\/figure>/s', '/<div class="frame-bar".*?<\/div>/s'], ' ', $html);
    if (! $keepCode) {
        $html = (string) preg_replace('/<pre.*?<\/pre>/s', ' ', $html);
    }
    $html = (string) preg_replace(['/<\/(p|li|h[1-6]|tr|div|pre|figcaption|summary|dt|dd)>/', '/<br\s*\/?>/', '/<\/span><span class="term-line">/'], "\n", $html);
    $text = html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = (string) preg_replace("/[ \t]+/", ' ', $text);

    return trim((string) preg_replace("/\n\s*\n+/", "\n\n", $text));
}

/** The search entries of a page: its top, and each h2/h3 section. */
function sections(string $html, array $page): array
{
    $parts = preg_split('/(<h[23][^>]*id="[^"]+"[^>]*>.*?<\/h[23]>)/s', $html, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [];
    $top = in_array($page['path'], ['/docs/installation/', '/docs/tracking/', '/docs/events-goals/', '/docs/statistics/', '/docs/filters/', '/docs/single-sign-on/', '/docs/rest-api/'], true);
    $entries = [['t' => $page['title'], 'h' => '', 'u' => $page['path'], 'x' => trim(($page['description'] ?? '').' '.mb_substr(text_of($parts[0] ?? ''), 0, 260)), 'top' => $top]];
    for ($i = 1; $i < count($parts); $i += 2) {
        preg_match('/id="([^"]+)"/', $parts[$i], $id);
        $entries[] = ['t' => $page['title'], 'h' => trim(text_of($parts[$i])), 'u' => $page['path'].'#'.$id[1], 'x' => mb_substr(text_of($parts[$i + 1] ?? '', true), 0, 320)];
    }

    return array_values(array_filter($entries, static fn (array $e): bool => $e['x'] !== '' || $e['h'] !== ''));
}

function json_ld(array $data): string
{
    return '<script type="application/ld+json">'.json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG).'</script>';
}

/**
 * The videos of videos/videos.json, rendered by videos/render.py into docs/video/: hand-drawn explainers
 * ("kind": "explainer") and demos of the real panel or terminal ("kind": "demo"), each with its music and sound.
 * A page never shows the same video twice, and never two big players in a row:
 *
 *   video_playlist(['a', 'b', 'c'])   the home page: one big player and the list of the others beside it
 *   video_card('a')                   a compact card (poster, title, length) that plays in a dialog
 *   video_cards(['a', 'b'])           a row of cards
 *   explainer('a')                    one player with its title and summary under it
 *   videos_for('/docs/x/')            the cards of the videos whose "pages" list this address (build.php)
 *
 * Every page that shows a video gets its schema.org VideoObject, transcript included (video_ld(), in the layout).
 */
function video_meta(?string $id = null): array
{
    static $all = null;
    $all ??= json_decode((string) file_get_contents(__DIR__.'/videos/videos.json'), true, 512, JSON_THROW_ON_ERROR);

    return $id === null ? $all : ($all[$id] ?? throw new RuntimeException("no video {$id} in videos/videos.json"));
}

function video_dur(float $s): string
{
    $s = (int) round($s);

    return intdiv($s, 60).':'.str_pad((string) ($s % 60), 2, '0', STR_PAD_LEFT);
}

/** "Explainer" or the label of a demo ("Demo · Web panel"). */
function video_kind(string $id): string
{
    $v = video_meta($id);

    return ($v['kind'] ?? 'explainer') === 'demo' ? ($v['label'] ?? 'Demo') : 'Explainer';
}

/** The data a script needs to play a video anywhere: [data-*] attributes. */
/** The small picture of a card: docs/video/<id>-thumb.jpg when there is one, else the poster. */
function video_thumb(string $id): string
{
    return is_file(dirname(__DIR__, 2).'/docs/video/'.$id.'-thumb.jpg') ? media('/video/'.$id.'-thumb.jpg') : media('/video/'.$id.'.jpg');
}

function video_attrs(string $id): string
{
    $v = video_meta($id);
    $GLOBALS['videos_used'][$id] = true;

    return 'data-id="'.e($id).'" data-src="'.e(media('/video/'.$id.'.mp4')).'" data-poster="'.e(media('/video/'.$id.'.jpg')).'" data-title="'.e($v['title']).'" data-summary="'.e($v['summary']).'" data-meta="'.e(video_kind($id).' · '.video_dur((float) ($v['seconds'] ?? 0))).'"';
}

function video_player(string $id): string
{
    $v = video_meta($id);
    $GLOBALS['videos_used'][$id] = true;
    $dur = video_dur((float) ($v['seconds'] ?? 0));

    return '<div class="xv-frame"><video playsinline preload="none" poster="'.media('/video/'.$id.'.jpg').'" width="1280" height="720" aria-label="'.e($v['title'].': '.$v['summary']).'">'
        .'<source src="'.media('/video/'.$id.'.mp4').'" type="video/mp4"></video>'
        .'<button type="button" class="xv-play" aria-label="Play with sound: '.e($v['title']).', '.$dur.'"><span class="xv-pl">'.icon('play').'</span><span class="xv-meta">'.e(video_kind($id)).' · '.$dur.'</span></button></div>';
}

function explainer(string $id, array $o = []): string
{
    $v = video_meta($id);
    $cap = $o['caption'] ?? '<b>'.e($v['title']).'</b> '.e($v['summary']);

    return '<figure class="xv'.(isset($o['class']) ? ' '.e($o['class']) : '').'" data-xv>'.video_player($id).'<figcaption>'.$cap.'</figcaption></figure>';
}

function video_card(string $id, string $class = ''): string
{
    $v = video_meta($id);

    return '<button type="button" class="xv-card'.($class ? ' '.e($class) : '').'" data-xv-open '.video_attrs($id).' aria-label="Play the video with sound: '.e($v['title']).'">'
        .'<span class="xv-thumb"><img src="'.video_thumb($id).'" alt="" loading="lazy" width="640" height="360"><i>'.icon('play').'</i><em>'.video_dur((float) ($v['seconds'] ?? 0)).'</em></span>'
        .'<span class="xv-card-text"><small>'.e(video_kind($id)).'</small><b>'.e($v['title']).'</b><span>'.e($v['summary']).'</span></span></button>';
}

/** @param list<string> $ids */
function video_cards(array $ids): string
{
    return $ids ? '<div class="xv-cards">'.implode('', array_map(static fn (string $id): string => video_card($id), $ids)).'</div>' : '';
}

/** @param list<string> $ids  the first one is on stage; the others wait in the list beside it */
function video_playlist(array $ids): string
{
    $first = $ids[0];
    if (count($ids) === 1) {
        return '<div class="xv-solo">'.explainer($first).'</div>';
    }
    $list = '';
    foreach ($ids as $i => $id) {
        $v = video_meta($id);
        $list .= '<li><button type="button" data-xv-pick '.video_attrs($id).($i === 0 ? ' aria-current="true"' : '').'>'
            .'<span class="xv-thumb"><img src="'.video_thumb($id).'" alt="" loading="lazy" width="640" height="360"><em>'.video_dur((float) ($v['seconds'] ?? 0)).'</em></span>'
            .'<span class="xv-card-text"><small>'.e(video_kind($id)).'</small><b>'.e($v['title']).'</b><span>'.e($v['summary']).'</span></span></button></li>';
    }
    $v = video_meta($first);

    return '<div class="xv-playlist" data-xv-playlist><figure class="xv xv-stage" data-xv>'.video_player($first)
        .'<figcaption><b data-xv-title>'.e($v['title']).'</b> <span data-xv-summary>'.e($v['summary']).'</span></figcaption></figure>'
        .'<ol class="xv-list" aria-label="Videos">'.$list.'</ol></div>';
}

function video_lib(string $kind = ''): string
{
    $ids = array_values(array_filter(array_keys(video_meta()), static fn (string $id): bool => $kind === '' || (video_meta($id)['kind'] ?? 'explainer') === $kind));

    return video_cards($ids);
}

/** schema.org VideoObject for every video the current page shows; resets the list for the next page. */
function video_ld(): array
{
    $out = [];
    foreach (array_keys($GLOBALS['videos_used'] ?? []) as $id) {
        $v = video_meta($id);
        $s = (int) round((float) ($v['seconds'] ?? 0));
        $out[] = ['@type' => 'VideoObject', '@id' => SITE.'/video/'.$id.'.mp4#video', 'name' => $v['title'], 'description' => $v['summary'],
            'thumbnailUrl' => SITE.'/video/'.$id.'.jpg', 'contentUrl' => SITE.'/video/'.$id.'.mp4', 'uploadDate' => $v['uploaded'] ?? '2026-12-12',
            'duration' => 'PT'.intdiv($s, 60).'M'.($s % 60).'S', 'inLanguage' => 'en', 'transcript' => $v['transcript'], 'isFamilyFriendly' => true];
    }
    $GLOBALS['videos_used'] = [];

    return $out;
}

/** The videos whose "pages" in videos.json list this address, as compact cards at the top of its content (build.php). */
function videos_for(string $path): string
{
    $ids = array_keys(array_filter(video_meta(), static fn (array $v): bool => in_array($path, $v['pages'] ?? [], true)));

    return video_cards($ids);
}

/*
 * The product sections of the home page (pages/home.php), the same on every site of the family:
 *   mk_videos($head, $ids)        the videos: one player and the list beside it
 *   mk_trust($head, $pillars, $video)   ownership, GDPR, security: three cards and the card of a video
 *   mk_audiences($head, $cards)   who it is for: developers, agencies, hosting providers, sysadmins
 *   mk_family($head, $cards)      the products it connects to (Cipi, Studio…), only where a connector exists
 */
function mk_icon(string $name): string
{
    $p = [
        'shield' => '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
        'lock' => '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        'server' => '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01M6 18h.01"/>',
        'scale' => '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
        'code' => '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
        'building' => '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
        'cloud' => '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
        'terminal' => '<path d="m4 17 6-6-6-6M12 19h8"/>',
        'users' => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
        'plug' => '<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
        'check' => '<path d="M20 6 9 17l-5-5"/>',
        'arrow' => '<path d="M5 12h14M13 6l6 6-6 6"/>',
    ][$name] ?? '';

    return '<svg class="mk-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'.$p.'</svg>';
}

function mk_head(array $h): string
{
    return '<div class="section-head reveal"><span class="eyebrow">'.e($h[0]).'</span><h2>'.$h[1].'</h2>'.(isset($h[2]) ? '<p>'.$h[2].'</p>' : '').'</div>';
}

function mk_ticks(array $items): string
{
    return '<ul class="mk-ticks">'.implode('', array_map(static fn (string $i): string => '<li>'.mk_icon('check').'<span>'.$i.'</span></li>', $items)).'</ul>';
}

/** @param list<string> $ids  the videos of the home page, the first one on stage; none of them shown again on the page */
function mk_videos(array $head, array $ids, string $class = 'section'): string
{
    return '<section class="'.$class.'" id="videos"><div class="wrap">'.mk_head($head).'<div class="reveal">'.video_playlist($ids).'</div></div></section>';
}

/** @param list<array{0:string,1:string,2:string,3:list<string>}> $pillars  [icon, title, text, ticks] */
function mk_trust(array $head, array $pillars, ?string $video = null, string $class = 'section section-alt'): string
{
    $cards = '';
    foreach ($pillars as [$ic, $t, $p, $ticks]) {
        $cards .= '<div class="card mk-card reveal">'.mk_icon($ic).'<h3>'.e($t).'</h3><p>'.$p.'</p>'.mk_ticks($ticks).'</div>';
    }

    return '<section class="'.$class.'" id="trust"><div class="wrap">'.mk_head($head).'<div class="trio mk-trio">'.$cards.'</div>'
        .($video ? '<div class="xv-cards xv-cards-wide reveal">'.video_card($video).'</div>' : '').'</div></section>';
}

/** @param list<array{0:string,1:string,2:string,3:list<string>}> $cards  [icon, who, text, ticks] */
function mk_audiences(array $head, array $cards, string $class = 'section'): string
{
    $html = '';
    foreach ($cards as [$ic, $t, $p, $ticks]) {
        $html .= '<div class="card mk-aud reveal">'.mk_icon($ic).'<span class="mk-for">For</span><h3>'.e($t).'</h3><p>'.$p.'</p>'.mk_ticks($ticks).'</div>';
    }

    return '<section class="'.$class.'" id="for"><div class="wrap">'.mk_head($head).'<div class="mk-auds">'.$html.'</div></div></section>';
}

/** @param list<array{0:string,1:string,2:string,3:string}> $cards  [name, url, what it does with this product, link text] */
function mk_family(array $head, array $cards, string $class = 'section section-alt'): string
{
    $html = '';
    foreach ($cards as [$name, $url, $p, $link]) {
        $html .= '<a class="card mk-fam reveal" href="'.e($url).'">'.mk_icon('plug').'<h3>'.e($name).'</h3><p>'.$p.'</p><span class="mk-more">'.e($link).' '.mk_icon('arrow').'</span></a>';
    }

    return '<section class="'.$class.'" id="works-with"><div class="wrap">'.mk_head($head).'<div class="mk-fams">'.$html.'</div></div></section>';
}
