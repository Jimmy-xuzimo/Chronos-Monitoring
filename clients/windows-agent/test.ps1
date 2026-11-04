$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
 $csc=Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
 $refs='/reference:System.Windows.Forms.dll,System.Drawing.dll,System.Management.dll,System.Net.Http.dll,System.Web.Extensions.dll,System.Security.dll,Microsoft.CSharp.dll'
 $test=Join-Path ([System.IO.Path]::GetTempPath()) ('ChronosAgentTests-'+[Guid]::NewGuid().ToString('N')+'.exe')
 & $csc /nologo /target:exe /main:AgentTests /out:$test /win32manifest:app.manifest /resource:Assets/app.ico,ProductIcon /resource:Assets/logo.png,ProductLogo $refs Agent.cs Dashboard.cs Tests.cs
 if($LASTEXITCODE){throw 'Test build failed'}
 & $test
 if($LASTEXITCODE){throw 'Agent tests failed'}
} finally {
 if($test -and (Test-Path -LiteralPath $test)){Remove-Item -LiteralPath $test -Force}
 Pop-Location
}
