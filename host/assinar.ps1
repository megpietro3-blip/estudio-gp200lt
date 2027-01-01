$ErrorActionPreference = 'Stop'
if (!$env:WIN_SIGN_PFX -or !$env:WIN_SIGN_PASSWORD) {
  throw 'Configure WIN_SIGN_PFX (PFX em base64) e WIN_SIGN_PASSWORD antes de publicar.'
}
$cert = [System.Security.Cryptography.X509Certificates.X509Certificate2]::new(
  [Convert]::FromBase64String($env:WIN_SIGN_PFX), $env:WIN_SIGN_PASSWORD,
  [System.Security.Cryptography.X509Certificates.X509KeyStorageFlags]::UserKeySet)
try {
  foreach ($name in 'EstudioLT.exe','EstudioGP200.exe') {
    $file = Join-Path $PSScriptRoot "../dist/$name"
    $null = Set-AuthenticodeSignature -FilePath $file -Certificate $cert -HashAlgorithm SHA256 -TimestampServer 'http://timestamp.digicert.com'
    $check = Get-AuthenticodeSignature -FilePath $file
    if ($check.Status -ne 'Valid' -or !$check.TimeStamperCertificate -or $check.SignerCertificate.Thumbprint -ne $cert.Thumbprint) {
      throw "Assinatura ou carimbo de tempo inválido em $name"
    }
  }
} finally { $cert.Dispose() }
