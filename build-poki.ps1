$ErrorActionPreference = 'Stop'
$output = Join-Path $PSScriptRoot 'dist'
$build = Join-Path $output 'poki'
$archive = Join-Path $output 'tubin-penguin-poki.zip'
New-Item -ItemType Directory -Path $build -Force | Out-Null

$assets = 'game.js', 'impact-audio.js', 'snow-audio.js', 'style.css', 'poki-platform.js', 'icon-192.png', 'apple-touch-icon.png', 'share.jpg'
$assets += 'game-fonts.css', 'barlow-semibold.ttf', 'barlow-extrabold.ttf', 'barlow-condensed-black.ttf', 'barlow-OFL.txt'
foreach ($asset in $assets) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $asset) -Destination $build -Force
}

$html = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'index.html'))
$html = $html.Replace('<html lang="en">', '<html lang="en" data-platform="poki">')
$html = $html.Replace('<link rel="manifest" href="manifest.webmanifest">', '')
$html = [regex]::Replace($html, '(?m)^<script>[^\r\n]*serviceWorker[^\r\n]*</script>\r?\n?', '')
$entry = @'
<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>
<script src="poki-platform.js"></script>
<script src="game.js"></script>
'@
$html = $html.Replace('<script src="game.js"></script>', $entry)
$index = Join-Path $build 'index.html'
[IO.File]::WriteAllText($index, $html, [Text.UTF8Encoding]::new($false))

$files = @($index) + @($assets | ForEach-Object { Join-Path $build $_ })
Compress-Archive -LiteralPath $files -DestinationPath $archive -Force
Write-Output $archive
