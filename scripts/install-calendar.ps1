$ErrorActionPreference = 'Stop'
$name = 'NobreIDE Calendar'
$folder = Join-Path $env:LOCALAPPDATA 'NobreIDE\Calendar'
$script = Join-Path $folder 'update_calendar.py'
$log = Join-Path $folder 'status.txt'
$python = (Get-Command pythonw.exe -CommandType Application | Select-Object -First 1).Source
$gh = (Get-Command gh.exe -CommandType Application | Select-Object -First 1).Source
$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$existing = Get-ScheduledTask -TaskName $name -TaskPath '\' -ErrorAction SilentlyContinue
if ($existing -and $existing.Actions.Arguments -notlike "*$script*") {
    throw "Outra tarefa ja usa o nome $name."
}

# Executa uma copia revisada, independente das alteracoes no checkout.
New-Item -ItemType Directory -Path $folder -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'update_calendar.py') -Destination $script -Force
$arguments = '-I "{0}" --gh "{1}" --publish --log "{2}"' -f $script, $gh, $log
$action = New-ScheduledTaskAction -Execute $python -Argument $arguments -WorkingDirectory $folder
$trigger = New-ScheduledTaskTrigger -Daily -At '09:00'
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 20)
Register-ScheduledTask -TaskName $name -TaskPath '\' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Sincroniza apenas o calendario agregado de meuNobre na main de portfolio-nobre pelo GitHub CLI.' -Force | Select-Object TaskName, State

