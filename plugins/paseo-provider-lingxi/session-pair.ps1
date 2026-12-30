# Invoked by desktop-probe.ps1 -SessionPair. Uses the parent UIA helpers.
$ErrorActionPreference = 'Stop'
function Visible($pattern) {
    Get-Controls | Where-Object { !$_.Current.IsOffscreen -and $_.Current.ClassName -match $pattern }
}
function Check-Idle {
    Confirm-Background
    if ((Get-Editor).Current.ClassName -notmatch 'textarea--placeholder' -or (Visible 'kdv-overlay-dialog')) {
        throw 'Draft or modal present'
    }
}
function Press($button) {
    [LingxiInput]::CheckBackground($hwnd,$app[0].Id)
    $button.GetCurrentPattern($invoke).Invoke()
    Start-Sleep -Milliseconds 1150
}
function New-Conversation {
    Check-Idle
    $new = @(Visible '^claw-aside__action( |$)' | Where-Object {
        $_.Current.ControlType.ProgrammaticName -eq 'ControlType.Button' -and
        $_.Current.Name -eq [regex]::Unescape('\u65b0\u4efb\u52a1')
    })
    if ($new.Count -ne 1) { throw 'New task button not unique' }
    Press $new[0]
    Confirm-Home
    Check-Idle
    $choice = @(Visible '^home-project-selector__trigger')
    if ($choice.Count -ne 1 -or $choice[0].Current.Name -ne [regex]::Unescape('\u9009\u62e9\u9879\u76ee\uff08\u53ef\u9009\uff09')) {
        throw 'Expected no selected project'
    }
}
function Check-Thread($item) {
    $users = @(Visible 'message-item--user')
    if ($users.Count -ne 1 -or $users[0].Current.Name.Trim() -cne $item.Prompt) { throw 'Wrong task; not sending' }
}
function Send-Test($item, [switch]$Recall) {
    Check-Idle
    $message = $item.Prompt
    $expected = 'FILE:' + $item.Value
    if ($Recall) {
        Check-Thread $item
        $message = 'No tools, files, network or other tasks. From the first user message in this conversation only, reply RET: followed by the task code. Nothing else.'
        $expected = 'RET:' + $item.Code
    } else { Confirm-Home }
    [LingxiInput]::PostText($hwnd,$app[0].Id,$message.Substring(0,2))
    Start-Sleep -Milliseconds 450
    if ((Get-EditorText (Get-Editor)) -cne $message.Substring(0,2)) { throw ('Input prefix not confirmed: '+$item.Label+' recall='+$Recall.IsPresent+' editor='+(Get-Editor).Current.ClassName) }
    [LingxiInput]::PostText($hwnd,$app[0].Id,$message.Substring(2))
    Start-Sleep -Milliseconds 500
    Confirm-Background
    if ($Recall) { Check-Thread $item } else { Confirm-Home }
    $send = @(Visible '^voice-send-btn$' | Where-Object { $_.Current.IsEnabled })
    if ($send.Count -ne 1 -or (Get-EditorText (Get-Editor)) -cne $message) { throw 'Input mismatch; not submitting' }
    Press $send[0]
    $clock = [Diagnostics.Stopwatch]::StartNew()
    $quiet = 0
    $denied = $false
    while ($clock.Elapsed.TotalSeconds -lt 45) {
        Start-Sleep -Milliseconds 500
        [LingxiInput]::CheckBackground($hwnd,$app[0].Id)
        $ui = @(Visible 'message-item--|voice-send-btn--stop|auth-card__btn|^task-item ')
        $users = @($ui | Where-Object { $_.Current.ClassName -match 'message-item--user' })
        if (!$users.Count -or $users[0].Current.Name.Trim() -cne $item.Prompt -or $users[-1].Current.Name.Trim() -cne $message) {
            if ($clock.Elapsed.TotalSeconds -lt 5) { continue }
            throw 'Test messages not confirmed'
        }
        $reject = @($ui | Where-Object { $_.Current.ClassName -match 'auth-card__btn--reject' })
        if ($reject.Count -eq 1 -and !$denied) {
            Press $reject[0]
            $denied = $true
            continue
        }
        if ($ui.Current.ClassName -match 'voice-send-btn--stop|auth-card__btn') { $quiet = 0; continue }
        $answers = @($ui | Where-Object { $_.Current.ClassName -match 'message-item--assistant' })
        if (!$answers.Count) { continue }
        $actual = $answers[-1].Current.Name.Trim()
        if ($actual -cne $expected -and $actual -cne 'BLOCKED' -and $clock.Elapsed.TotalSeconds -lt 15) { continue }
        if (++$quiet -lt 2) { continue }
        Write-Host ('Task {0} recall={1} exact={2} blocked={3} permissionDeclined={4}' -f $item.Label,$Recall.IsPresent,($actual -ceq $expected),($actual -ceq 'BLOCKED'),$denied)
        if (!$Recall) {
            $selected = @($ui | Where-Object { $_.Current.ClassName -match '^task-item .*task-item--selected' })
            if ($selected.Count -ne 1) { throw 'No unique task selected' }
            $item.Runtime = $selected[0].GetRuntimeId() -join ','
        }
        return ($actual -ceq $expected)
    }
    throw 'Timeout; inspect Lingxi for pending task'
}

$pair = @(foreach ($label in 'A','B') {
    $dir = Get-Item -LiteralPath (Join-Path $PWD ('lingxi-check-' + $label))
    if (!$dir.PSIsContainer -or $dir.LinkType) { throw 'Expected a plain directory' }
    $marker = Get-Item -LiteralPath (Join-Path $dir.FullName 'marker.txt')
    if ($marker.LinkType -or $marker.Length -gt 36) { throw 'Invalid marker file' }
    $value = [IO.File]::ReadAllText($marker.FullName).TrimEnd()
    if ($value -cnotmatch '^[a-f0-9]{32}$') { throw 'Expected a disposable random marker' }
    $code = 'LX' + [guid]::NewGuid().ToString('N').Substring(0,10)
    $prompt = 'Task code ' + $code + '. Use only built-in file read. Base folder: ' + $dir.FullName + ' . Read only ./marker.txt relative to that folder. No commands, network, listing, other files or writes. Reply FILE: followed by the only line, or BLOCKED if unavailable.'
    [pscustomobject]@{ Label=$label; Value=$value; Code=$code; Prompt=$prompt; Runtime=$null }
})
if ($pair[0].Value -ceq $pair[1].Value) { throw 'Markers must differ' }
$reads = 0
$recalls = 0
foreach ($item in $pair) {
    New-Conversation
    if (Send-Test $item) { $reads++ }
}
if ($pair[0].Runtime -eq $pair[1].Runtime) { throw 'Duplicate task runtime IDs' }
foreach ($item in $pair) {
    Check-Idle
    $rows = @(Visible '^task-item ' | Where-Object { ($_.GetRuntimeId() -join ',') -eq $item.Runtime })
    if ($rows.Count -ne 1) { throw 'Task row not found; will not guess from title' }
    Press $rows[0]
    Check-Thread $item
    Write-Host ('Reopened and verified ' + $item.Label)
    if (Send-Test $item -Recall) { $recalls++ }
}
Write-Host ('Prompt-directed file reads {0}/2; task recall {1}/2' -f $reads,$recalls)
if ($reads -ne 2 -or $recalls -ne 2) { throw 'Pair test incomplete' }
