param(
  [Parameter(Mandatory=$true)][string]$InputCsv,
  [string]$OutputCsv = ".\abr-results.csv",
  [ValidateSet("basic","rsdtdsp","parcel","all")][string]$Category="rsdtdsp",
  [ValidatePattern('^(all|[1-9]|[1-3][0-9]|4[0-7])$')][string]$Pref="13",
  [string]$SourceManifest = ".\abr-data-manifest.json"
)
$ErrorActionPreference="Stop"
if (($Category -eq "parcel") -or ($Category -eq "all")) { throw "Parcel use requires separate license review; this fallback supports basic/rsdtdsp only." }
if (-not (Test-Path -LiteralPath $SourceManifest)) { throw "Provide actual source manifest (URLs, resource last-modified, datum, import date, cache SHA-256) before conversion." }
$manifest=Get-Content -Raw -LiteralPath $SourceManifest -Encoding UTF8 | ConvertFrom-Json
if (-not $manifest.cache_sha256 -or -not $manifest.imported_at -or -not $manifest.dataset_last_modified -or -not $manifest.datum -or -not $manifest.source_urls) {throw "Incomplete source manifest"}
$rows=@(Import-Csv -LiteralPath $InputCsv -Encoding UTF8)
$seen=@{}; $memo=@{}; $output=@()
foreach ($r in $rows) {
  if ($r.request_id -notmatch '^[A-Za-z0-9_-]{1,80}$' -or $seen.ContainsKey($r.request_id)) { throw "Duplicate or invalid request_id" }
  $seen[$r.request_id]=$true
  if ($r.public_address_confirmed -ne "true" -or $r.source_url -notmatch '^https://' -or [string]::IsNullOrWhiteSpace($r.address)) {throw "Only public facility addresses with source URL are allowed"}
  $o=[ordered]@{request_id=$r.request_id;site_id=$r.site_id;address=$r.address;source_url=$r.source_url;status="";latitude=$null;longitude=$null;matched_address=$null;match_level=$null;coordinates_level=$null;unmatched_address=$null;failure_reason=$null;candidate_count=0;processed_at_utc=(Get-Date).ToUniversalTime().ToString("o");engine="ABR Geocoder v3.0.52";dataset_scope="$Pref/$Category";dataset_last_modified=$manifest.dataset_last_modified;imported_at=$manifest.imported_at;datum=$manifest.datum;cache_sha256=$manifest.cache_sha256;data_source="デジタル庁 アドレス・ベース・レジストリ";data_terms="https://www.digital.go.jp/policies/base_registry_address_tos";approval="research candidate only"}
  $key=$r.address
  try {
    if (-not $memo.ContainsKey($key)) {
      $a=[Uri]::EscapeDataString($r.address)
      $memo[$key]=Invoke-RestMethod -Uri "http://127.0.0.1:3000/geocode?address=$a&pref=$Pref&category=$Category&limit=5" -TimeoutSec 60
    }
    $f=@($memo[$key].features)
    $o.candidate_count=$f.Count
    if ($f.Count -eq 0 -or $null -eq $f[0]) {
      $o.status="no_match";$o.failure_reason="no_features"
    } else {
      $p=$f[0].properties; $c=@($f[0].geometry.coordinates)
      $o.matched_address=$p.matched_address
      $o.match_level=$p.match_level; $o.coordinates_level=$p.coordinates_level
      $o.unmatched_address=($p.unmatched_address -join " / ")
      if ($c.Count -ne 2 -or $null -eq $c[0] -or $null -eq $c[1]) {$o.status="no_coordinate";$o.failure_reason="no_geometry"}
      elseif ($p.match_level -in @("unknown","pref","city",$null) -or $p.coordinates_level -in @("unknown","pref","city",$null) -or $c[0] -lt 122 -or $c[0] -gt 154 -or $c[1] -lt 20 -or $c[1] -gt 46) {$o.status="insufficient_match";$o.failure_reason="coarse_or_invalid_coordinate"}
      else {
        $o.status="address_reference_only";$o.longitude=$c[0];$o.latitude=$c[1]
        if ($f.Count -gt 1) {$o.failure_reason="multiple_candidates_require_review"}
        elseif ($o.unmatched_address) {$o.failure_reason="unmatched_address_requires_review"}
        elseif ($p.coordinates_level -ne $p.match_level) {$o.failure_reason="coordinate_level_differs_from_match"}
      }
    }
  } catch {$o.status="infrastructure_failure";$o.failure_reason=$_.Exception.Message}
  $output += [pscustomobject]$o
}
$output | Export-Csv -LiteralPath $OutputCsv -NoTypeInformation -Encoding UTF8
$output | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath ($OutputCsv+".json") -Encoding UTF8
Write-Host ("Converted {0} request IDs. Review all outputs before any publication." -f $output.Count)
