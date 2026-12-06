<#
  Optimiza las imágenes de assets/ y genera assets/manifest.json.
  Uso (desde la carpeta del proyecto):
      powershell -ExecutionPolicy Bypass -File scripts\optimizar-imagenes.ps1

  - Portadas y galerías: máximo 1800 px de ancho, JPG calidad 80, más una miniatura "-sm.jpg" de 640 px.
  - Fotos 360 (carpeta 360/ o nombre que empieza con "360-"): máximo 4096 × 2048, JPG calidad 82.
  - Planos y catastros (PNG): máximo 2400 px, más una miniatura.
  - Hero (assets/brand): máximo 2560 px, JPG calidad 75.
  Los originales que se modifican se copian a assets/_originales/ (no se publica).
  Es seguro ejecutarlo varias veces.
#>
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$root   = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'assets'
$backup = Join-Path $assets '_originales'
$jpgCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }

function Save-Jpeg($bmp, $path, $quality) {
  $p = New-Object System.Drawing.Imaging.EncoderParameters 1
  $p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$quality)
  $bmp.Save($path, $jpgCodec, $p)
}
function Resize($img, $maxW) {
  $w = [Math]::Min($img.Width, $maxW); $h = [int]($img.Height * $w / $img.Width)
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'HighQuality'; $g.PixelOffsetMode = 'HighQuality'
  $g.DrawImage($img, 0, 0, $w, $h); $g.Dispose()
  return $bmp
}

$manifest = @{}
$files = Get-ChildItem $assets -Recurse -File -Include *.jpg, *.jpeg, *.png |
  Where-Object { $_.FullName -notlike "$backup*" -and $_.BaseName -notlike '*-sm' }

foreach ($f in $files) {
  $rel = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
  $is360 = $rel -match '/360/' -or $f.Name -like '360-*'
  $isBrand = $rel -like 'assets/brand/*'
  $isPng = $f.Extension -eq '.png'
  $maxW = if ($is360) { 4096 } elseif ($isBrand) { 2560 } elseif ($isPng) { 2400 } else { 1800 }
  $q = if ($is360) { 82 } elseif ($isBrand) { 75 } else { 80 }

  $img = [System.Drawing.Image]::FromFile($f.FullName)
  $w = $img.Width; $h = $img.Height
  $needs = ($w -gt $maxW) -or (-not $isPng -and $f.Length -gt 600KB -and -not $is360) -or ($is360 -and $f.Length -gt 3MB)
  if ($is360 -and [Math]::Abs($w / $h - 2) -gt 0.02) { Write-Warning "$rel no es 2:1 ($w x $h); el visor 360 podría deformarla." }

  if ($needs) {
    $dest = Join-Path $backup ($rel.Substring(7))
    New-Item -ItemType Directory -Force (Split-Path $dest) | Out-Null
    if (-not (Test-Path $dest)) { Copy-Item $f.FullName $dest }
    $bmp = Resize $img $maxW
    $img.Dispose()
    if ($isPng) { $bmp.Save($f.FullName, [System.Drawing.Imaging.ImageFormat]::Png) } else { Save-Jpeg $bmp $f.FullName $q }
    $w = $bmp.Width; $h = $bmp.Height; $bmp.Dispose()
    $img = [System.Drawing.Image]::FromFile($f.FullName)
    Write-Host "Optimizada: $rel ($w x $h)"
  }

  $sm = $false
  if (-not $is360 -and -not $isBrand) {
    $smPath = Join-Path $f.DirectoryName ($f.BaseName + '-sm.jpg')
    if (-not (Test-Path $smPath) -or (Get-Item $smPath).LastWriteTime -lt $f.LastWriteTime) {
      $t = Resize $img 640; Save-Jpeg $t $smPath 72; $t.Dispose()
    }
    $sm = $true
  }
  $img.Dispose()
  $manifest[$rel] = @{ w = $w; h = $h; sm = $sm }
}

$json = @{ generated = (Get-Date).ToString('s'); files = $manifest } | ConvertTo-Json -Depth 4
[IO.File]::WriteAllText((Join-Path $assets 'manifest.json'), $json, (New-Object Text.UTF8Encoding $false))
Write-Host "Listo: $($manifest.Count) imágenes en assets/manifest.json"
