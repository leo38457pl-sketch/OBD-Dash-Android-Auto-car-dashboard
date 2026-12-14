# Sklada strony aplikacji (assets/web/phone.html i radio.html) z plikow ekranow z podgladu (ui\*.src.html).
# Uruchom po kazdej zmianie w ui\ albo przed budowaniem APK.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$ui = Join-Path $root 'ui'
$out = Join-Path $root 'app\src\main\assets\web'
$utf8 = New-Object Text.UTF8Encoding($false)
$gauge = [IO.File]::ReadAllText((Join-Path $ui 'gauge.svg.txt'), [Text.Encoding]::UTF8).Trim().TrimStart([char]0xFEFF)
$handle = '<button aria-label="Przesuń kafelek" draggable="true" onDragStart="{{t.dragStart}}" onClick="{{t.grab}}" style="position: absolute; top: 12px; right: 12px; width: 72px; height: 72px; border-radius: 20px; border: none; background: {{th.bg}}; color: {{th.mu}}; display: flex; align-items: center; justify-content: center; cursor: grab"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="{{moveIcon}}"></path></svg></button>'

function Rep([string]$s, [string]$a, [string]$b) {
  if (-not $s.Contains($a)) { throw "Nie znaleziono w szablonie: $a" }
  return $s.Replace($a, $b)
}

function Build-Page([string]$src, [string]$dst, [bool]$radio) {
  $t = [IO.File]::ReadAllText((Join-Path $ui $src), [Text.Encoding]::UTF8)
  $style = [regex]::Match($t, '(?s)<helmet>.*?(<style>.*?</style>).*?</helmet>').Groups[1].Value
  $body = [regex]::Match($t, '(?s)</helmet>\s*(.*?)\s*</x-dc>').Groups[1].Value
  if (-not $body) { throw "Brak tresci ekranu w $src" }
  if ($radio) {
    $body = Rep $body 'width: 2000px; height: 1200px;' 'width: var(--w, 2000px); height: var(--h, 1200px);'
    $body = Rep $body 'height: 500px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr))' 'height: var(--gh, 50%); min-height: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr))'
    $body = Rep $body 'border-radius: 32px; display: flex; align-items: center; justify-content: center">' 'border-radius: 32px; display: flex; align-items: center; justify-content: center; padding: 18px; box-sizing: border-box; min-height: 0; min-width: 0">'
    $body = Rep $body '<svg width="460" height="460" viewBox="0 0 200 200"' '<svg width="100%" height="100%" viewBox="0 0 200 200"'
    $body = $body.Replace('font-size: 220px; font-weight: 700; line-height: 1.05; color: {{t.col}}', 'font-size: {{th.fsTripBig}}; font-weight: 700; line-height: 1.05; color: {{t.col}}')
    $body = $body.Replace('font-size: 96px; font-weight: 700; line-height: 1', 'font-size: {{th.fsTrip}}; font-weight: 700; line-height: 1')
    $body = $body.Replace('font-size: 76px; font-weight: 700; line-height: 1; white-space: nowrap', 'font-size: {{th.fsTile}}; font-weight: 700; line-height: 1; white-space: nowrap')
    $body = $body.Replace('__GAUGE480__', $gauge.Replace('width="__W__" height="__W__"', 'width="100%" height="100%"')).Replace('__HANDLE__', $handle)
  } else {
    $body = Rep $body 'width: 390px; height: 844px;' 'width: 100vw; height: 100vh;'
    $body = Rep $body '<a href="{{l.url}}" target="_blank" rel="noopener" style=' '<a href="{{l.url}}" target="_blank" rel="noopener" onClick="{{l.sent}}" style='
    $body = Rep $body '<div style="font-size: 19px; font-weight: 700">Wybierz adapter OBD</div>' ('<div style="font-size: 19px; font-weight: 700">Wybierz adapter OBD</div>' + "`n" + '<sc-if value="{{noAdapters}}" hint-placeholder-val="{{ false }}"><div style="font-size: 14px; line-height: 1.4; padding: 12px 0; color: {{th.fg}}">Brak sparowanych urządzeń Bluetooth albo brak zgody na Bluetooth. Sparuj adapter w ustawieniach telefonu (PIN 1234) i wróć tutaj.</div></sc-if>')
    $body = $body.Replace('__GAUGE168__', $gauge.Replace('__W__', '168'))
  }
  if ($body -match '__[A-Z0-9]+__') { throw "Zostal znacznik $($Matches[0]) w $src" }
  $isRadio = if ($radio) { 'true' } else { 'false' }
  $viewport = if ($radio) { 'width=device-width, initial-scale=1, user-scalable=no' } else { 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover' }
  $extra = if ($radio) { @'
<script>
/* Android Auto: strona dopasowuje sie do widocznej czesci ekranu radia (projekt 2000 px szerokosci) */
/* trzy uklady zaleznie od ksztaltu pola od Android Auto: szeroki (pelny ekran), kwadratowy (obok multimediow), pionowy (waski pas) */
window.aaLayout = function (l, t, w, h) {
  const d = window.devicePixelRatio || 1; l /= d; t /= d; w /= d; h /= d;
  const a = w / h, mode = a >= 1.4 ? 'wide' : a >= 0.9 ? 'mid' : 'nar', W = { wide: 2000, mid: 1500, nar: 900 }[mode];
  const f = document.getElementById('frame'), r = document.getElementById('root'), z = w / W;
  f.style.left = l + 'px'; f.style.top = t + 'px'; f.style.width = w + 'px'; f.style.height = h + 'px';
  r.className = 'm-' + mode; r.style.zoom = z;
  r.style.setProperty('--w', W + 'px'); r.style.setProperty('--h', Math.round(h / z) + 'px');
  r.style.setProperty('--gh', mode === 'nar' ? '34%' : mode === 'mid' ? '46%' : '50%');
};
aaLayout(0, 0, innerWidth * (devicePixelRatio || 1), innerHeight * (devicePixelRatio || 1));
addEventListener('resize', () => { if (!window.Native) aaLayout(0, 0, innerWidth * (devicePixelRatio || 1), innerHeight * (devicePixelRatio || 1)); });
</script>
'@ } else { '' }
  $html = @"
<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="$viewport">
<title>OBD Dash</title>
<link rel="stylesheet" href="fonts.css">
$style
<style>html,body{margin:0;background:#000;overflow:hidden;-webkit-tap-highlight-color:transparent;user-select:none}#frame{position:absolute;left:0;top:0;width:100vw;height:100vh;overflow:hidden}input{user-select:text}
/* uklad kwadratowy */
.m-mid [data-k=tabs] button{padding:0 24px!important}
.m-mid [data-k=top] *{white-space:nowrap}
.m-mid [data-k=tabs] button{font-size:26px!important}
.m-mid [data-k=top]>div:first-child{gap:16px!important}
.m-mid [data-k=tripL]{width:480px!important}
.m-mid [data-k=dtcL]{width:470px!important}
.m-mid [data-k=setR]{width:620px!important}
.m-mid [data-k=items]{grid-template-columns:repeat(2,minmax(0,1fr))!important}
.m-mid [data-k=set]{overflow-y:auto}
.m-mid [data-k=items]{flex:none!important;grid-auto-rows:96px!important}
.m-mid [data-k=items] button{height:96px!important}
.m-mid [data-k=setT]{flex:none!important;grid-template-rows:repeat(3,120px) repeat(3,96px)!important}
.m-mid [data-k=setR]{width:660px!important}
.m-mid [data-k=setR] span[style*="min-width: 190px"]{min-width:140px!important}
/* uklad pionowy (jak telefon) */
.m-nar>div{padding:26px!important;gap:22px!important}
.m-nar [data-k=top]{height:auto!important;flex-wrap:wrap;row-gap:18px}
.m-nar [data-k=tabs]{width:100%;box-sizing:border-box}
.m-nar [data-k=tabs] button{flex:1;padding:0!important;justify-content:center;font-size:25px!important;height:76px!important}
.m-nar [data-k=tiles]{grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:repeat(4,minmax(0,1fr))!important;gap:16px!important}
.m-nar [data-k=trip],.m-nar [data-k=dtc]{flex-direction:column!important;gap:20px!important}
.m-nar [data-k=tripL]{width:auto!important;height:36%;flex-shrink:0}
.m-nar [data-k=tripG]{grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:repeat(3,minmax(0,1fr))!important;gap:16px!important}
.m-nar [data-k=tripL]{height:30%!important}
.m-nar [data-k=tripL]>div>div:nth-child(2){font-size:150px!important}
.m-nar [data-k=tripG]>div{padding:16px 22px!important;gap:4px!important;justify-content:center!important}
.m-nar [data-k=tripG]>div>div:nth-child(1){font-size:25px!important}
.m-nar [data-k=tripG]>div>div:nth-child(2){font-size:64px!important}
.m-nar [data-k=tripG]>div>div:nth-child(3){font-size:24px!important}
.m-nar [data-k=tripG] button{width:56px!important;height:56px!important}
.m-nar [data-k=dtcL]{width:auto!important;flex-shrink:0}
.m-nar [data-k=dtcL]>div:last-child{display:none}
.m-nar [data-k=dtcL]>button{height:96px!important}
.m-nar [data-k=set]{flex-direction:column!important;overflow-y:auto;gap:30px!important}
.m-nar [data-k=setL],.m-nar [data-k=setR]{flex:none!important;width:auto!important}
.m-nar [data-k=items]{grid-template-columns:repeat(2,minmax(0,1fr))!important;flex:none!important;grid-auto-rows:100px!important}
.m-nar [data-k=setT]{flex:none!important;grid-template-rows:repeat(3,130px) repeat(3,100px)!important}
</style>
</head>
<body>
<div id="frame"><div id="root"></div></div>
<template id="tpl">
$body
</template>
<script src="runtime.js"></script>
<script src="touchdrag.js"></script>
<script>const IS_RADIO = $isRadio;</script>
<script src="engine.js"></script>
$extra
<script>
const dash = mountDC(document.getElementById('tpl'), document.getElementById('root'), Component, { theme: 'Ciemny' });
/* przycisk Wstecz na telefonie: zamknij okno, potem wroc do zegarow */
window.goBack = function () {
  const st = dash.state;
  if (st.sheet) { dash.setState({ sheet: '' }); return true; }
  if (st.moving) { dash.setState({ moving: '' }); return true; }
  if (st.tab !== 'dash') { dash.setState({ tab: 'dash' }); return true; }
  return false;
};
</script>
</body>
</html>
"@
  [IO.File]::WriteAllText((Join-Path $out $dst), $html, $utf8)
  Write-Host "$dst gotowe ($($html.Length) znakow)"
}

Build-Page 'Main.src.html' 'phone.html' $false
Build-Page 'Radio.src.html' 'radio.html' $true
