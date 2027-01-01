$ErrorActionPreference = 'Stop'
$output = Join-Path $PSScriptRoot 'dist'
$build = Join-Path $output 'crazygames'
$archive = Join-Path $output 'tubin-penguin-crazygames.zip'
New-Item -ItemType Directory -Path $build -Force | Out-Null

$assets = 'game.js', 'impact-audio.js', 'snow-audio.js', 'style.css', 'crazygames-platform.js', 'icon-192.png', 'apple-touch-icon.png', 'share.jpg'
$assets += 'game-fonts.css', 'barlow-semibold.ttf', 'barlow-extrabold.ttf', 'barlow-condensed-black.ttf', 'barlow-OFL.txt'
foreach ($asset in $assets) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $asset) -Destination $build -Force
}

$html = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'index.html'))
$html = $html.Replace('<html lang="en">', '<html lang="en" data-platform="crazygames">')
$html = $html.Replace('<link rel="manifest" href="manifest.webmanifest">', '')
$html = [regex]::Replace($html, '(?m)^<script>[^\r\n]*serviceWorker[^\r\n]*</script>\r?\n?', '')
$sdk = @'
<script defer src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
<script defer src="crazygames-platform.js"></script>
</head>
'@
$html = $html.Replace('</head>', $sdk)
$html = $html.Replace('<script src="impact-audio.js"></script>', '<script defer src="impact-audio.js"></script>')
$html = $html.Replace('<script src="snow-audio.js"></script>', '<script defer src="snow-audio.js"></script>')
$html = $html.Replace('<script src="game.js"></script>', '<script defer src="game.js"></script>')
$index = Join-Path $build 'index.html'
[IO.File]::WriteAllText($index, $html, [Text.UTF8Encoding]::new($false))

$files = @($index) + @($assets | ForEach-Object { Join-Path $build $_ })
Compress-Archive -LiteralPath $files -DestinationPath $archive -Force
Write-Output $archive
