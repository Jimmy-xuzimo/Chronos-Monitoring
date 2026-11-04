$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
$csc=Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$refs='/reference:System.Windows.Forms.dll,System.Drawing.dll,System.Management.dll,System.Net.Http.dll,System.Web.Extensions.dll,System.Security.dll,Microsoft.CSharp.dll'
& $csc /nologo /target:winexe /optimize+ /out:WorkbenchAgent.exe /win32manifest:app.manifest /win32icon:Assets/app.ico /resource:Assets/app.ico,ProductIcon /resource:Assets/logo.png,ProductLogo $refs Agent.cs Dashboard.cs
if($LASTEXITCODE){throw 'Agent build failed'}
& $csc /nologo /target:winexe /main:Setup /optimize+ /out:WorkbenchAgentSetup.exe /win32manifest:app.manifest /win32icon:Assets/app.ico /resource:Assets/app.ico,ProductIcon /resource:Assets/logo.png,ProductLogo /resource:WorkbenchAgent.exe,AgentPayload $refs Agent.cs Dashboard.cs Setup.cs
if($LASTEXITCODE){throw 'Setup build failed'}
} finally { Pop-Location }
