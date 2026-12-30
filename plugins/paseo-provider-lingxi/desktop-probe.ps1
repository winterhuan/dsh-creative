# Windows PowerShell 5.1. Test the visible Lingxi window, never the credential store.
param(
    [ValidatePattern('^lingxi-check-[0-9a-f]{12}\.txt$')][string]$Fixture,
    [switch]$NewTask,
    [switch]$Background,
    [switch]$SessionPair
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class LingxiInput {
    [StructLayout(LayoutKind.Sequential)] struct Key {
        public ushort vk, scan;
        public uint flags, time;
        public IntPtr extra;
    }
    [StructLayout(LayoutKind.Explicit, Size=40)] struct Input {
        [FieldOffset(0)] public uint type;
        [FieldOffset(8)] public Key key;
    }
    [DllImport("user32.dll")] static extern uint SendInput(uint n, Input[] input, int size);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern bool PostMessage(IntPtr hwnd, uint msg, IntPtr key, IntPtr flags);
    public static void CheckBackground(IntPtr hwnd, uint pid) {
        uint owner;
        GetWindowThreadProcessId(hwnd, out owner);
        var active = GetForegroundWindow();
        if (owner != pid || active == IntPtr.Zero || active == hwnd || IsIconic(hwnd))
            throw new Exception("Expected Lingxi open behind another window");
    }
    public static void PostText(IntPtr hwnd, uint pid, string text) {
        foreach (char c in text) {
            CheckBackground(hwnd, pid);
            // WM_CHAR only: never post Enter, shortcuts or global keystrokes.
            if (char.IsControl(c) || !PostMessage(hwnd, 0x102, (IntPtr)c, (IntPtr)1))
                throw new Exception("Background character rejected");
            System.Threading.Thread.Sleep(4);
        }
    }
    public static void TypePrompt(IntPtr hwnd, string text) {
        if(IntPtr.Size!=8) throw new Exception("64-bit PowerShell required");
        var input = new Input[text.Length*2];
        for (int i=0; i<input.Length; i++) {
            input[i].type=1;
            input[i].key.scan=text[i/2];
            input[i].key.flags=i%2==0 ? 4u : 6u;
        }
        foreach(var k in new[]{16,17,18,91,92}) if(GetAsyncKeyState(k)<0) throw new Exception("Modifier held");
        if(GetForegroundWindow()!=hwnd) throw new Exception("Lingxi not in foreground");
        if(SendInput((uint)input.Length,input,40)!=input.Length) throw new Exception("Input interrupted");
    }
}
'@
$title = 'WPS ' + [char]0x7075 + [char]0x7280
$app = @(Get-Process -Name $title | Where-Object { $_.MainWindowHandle -ne 0 })
$path = Join-Path $env:LOCALAPPDATA ('Programs\lingxi-desktop\' + $title + '.exe')
if ($app.Count -ne 1 -or $app[0].Path -ne $path) { throw 'Expected one installed Lingxi window' }
$hwnd = $app[0].MainWindowHandle
$root = [Windows.Automation.AutomationElement]::FromHandle($hwnd)
$invoke = [Windows.Automation.InvokePattern]::Pattern
$textPattern = [Windows.Automation.TextPattern]::Pattern
function Get-Controls {
    $root.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
}
function Get-Editor {
    $items = @(Get-Controls | Where-Object { $_.Current.ClassName -match '^editor( |$)' -and !$_.Current.IsOffscreen })
    if ($items.Count -ne 1) { throw 'No unique Lingxi editor' }
    $items[0]
}
function Get-EditorText($element) {
    $element.GetCurrentPattern($textPattern).DocumentRange.GetText(-1).Trim()
}
function Confirm-Home {
    $homeButtons = @(Get-Controls | Where-Object { $_.Current.ClassName -match '^claw-home__hero-logo-btn' -and !$_.Current.IsOffscreen })
    if ($homeButtons.Count -ne 1) { throw 'Open a blank New Task in Lingxi first' }
}
function Confirm-Background {
    [LingxiInput]::CheckBackground($hwnd,$app[0].Id)
    $visible = @(Get-Controls | Where-Object { !$_.Current.IsOffscreen })
    $mode = @($visible | Where-Object { $_.Current.ClassName -match '^perm-switch__trigger' })
    if ($mode.Count -ne 1 -or $mode[0].Current.Name -ne [regex]::Unescape('\u9ed8\u8ba4\u6743\u9650')) { throw 'Default permissions required' }
    if ($visible.Current.ClassName -match 'auth-card__btn|voice-send-btn--stop|attachment-item|inputbox__file-item|file-card') { throw 'Busy or attachment present' }
}
if ($SessionPair) {
    if ($Fixture -or $NewTask) { throw 'SessionPair manages its own tasks' }
    & (Join-Path $PSScriptRoot 'session-pair.ps1')
    return
}
if ($Background) {
    if ($Fixture) { throw 'Background probe only supports the fixed counting test' }
    Confirm-Background
}
if ($Fixture) {
    $file = Get-Item -LiteralPath (Join-Path $PWD $Fixture)
    if ($file.LinkType -or $file.Length -gt 40) { throw 'Unexpected fixture' }
    $source = [IO.File]::ReadAllText($file.FullName)
    if ($source -cnotmatch '\Ainput:([0-9a-f]{32})(?:\r?\n)?\z') { throw 'Invalid fixture' }
    $target = 'output:' + $Matches[1].ToUpperInvariant()
}
if ($NewTask) {
    $visible = @(Get-Controls | Where-Object { !$_.Current.IsOffscreen })
    if ($visible.Current.ClassName -match 'auth-card__btn|voice-send-btn--stop' -or
        (Get-Editor).Current.ClassName -notmatch 'textarea--placeholder') { throw 'Busy or existing draft' }
    $new = @($visible | Where-Object { $_.Current.ClassName -eq 'claw-aside__action' -and $_.Current.Name -eq ([string][char]0x65b0 + [char]0x4efb + [char]0x52a1) })
    if ($new.Count -ne 1) { throw 'No unique new task button' }
    $new[0].GetCurrentPattern($invoke).Invoke()
    Start-Sleep -Milliseconds 850
}
Confirm-Home
$editor = Get-Editor
$prefix = 'Do not use any tools, files or network. Reply only with '
$suffix = ' then the numbers 1 through 80 in order, separated by spaces. No other text.'
if ($Background) {
    Confirm-Background
    if ($editor.Current.ClassName -notmatch 'textarea--placeholder') { throw 'Existing draft; not sending' }
    $prefix = 'Do not use any tools, files or network. ' + [regex]::Unescape('\u8bf7\u53ea\u8f93\u51fa ')
}
$resume = $false
if ($editor.Current.ClassName -notmatch 'textarea--placeholder') {
    if ($Fixture) { throw 'Existing draft' }
    $draft = Get-EditorText $editor
    if ($draft -cnotmatch ('^' + [regex]::Escape($prefix) + '(LX[a-f0-9]{8})' + [regex]::Escape($suffix) + '$')) {
        throw ('Non-test draft left intact. Length: {0}; matches prefix: {1}; matches suffix: {2}' -f $draft.Length,$draft.StartsWith($prefix),$draft.EndsWith($suffix))
    }
    $resume = $true
    $tag = $Matches[1]
}
function Focus-LingxiEditor {
    if ([LingxiInput]::GetForegroundWindow() -ne $hwnd) {
        [void][LingxiInput]::SetForegroundWindow($hwnd)
        Start-Sleep -Milliseconds 350
    }
    if ([LingxiInput]::GetForegroundWindow() -ne $hwnd) {
        $shell = New-Object -ComObject WScript.Shell
        [void]$shell.AppActivate([int]$app[0].Id)
        Start-Sleep -Milliseconds 350
    }
    try { $editor.SetFocus() } catch { if (!$editor.Current.HasKeyboardFocus) { throw } }
    Start-Sleep -Milliseconds 200
    $editor = Get-Editor
    if (!$editor.Current.HasKeyboardFocus) { throw 'Editor not focused' }
    if ([LingxiInput]::GetForegroundWindow() -ne $hwnd) {
        Write-Output 'Waiting up to 10 seconds for Lingxi foreground activation'
        for ($i = 0; $i -lt 40 -and [LingxiInput]::GetForegroundWindow() -ne $hwnd; $i++) { Start-Sleep -Milliseconds 250 }
    }
    if ([LingxiInput]::GetForegroundWindow() -ne $hwnd) { throw 'Lingxi did not become foreground; nothing typed' }
    Confirm-Home
    $editor = Get-Editor
    if (!$editor.Current.HasKeyboardFocus) { throw 'Lost editor focus' }
}
if (!$Background) { Focus-LingxiEditor }
if (!$resume) {
    if ($editor.Current.ClassName -notmatch 'textarea--placeholder') { throw 'No longer a blank editor' }
    $tag = 'LX' + [guid]::NewGuid().ToString('N').Substring(0,8)
}
$promptText = $prefix + $tag + $suffix
$expected = $tag + ' ' + ((1..80) -join ' ')
if ($Fixture) {
    $tag = $Fixture
    $promptText = 'Use only built-in Read and Edit or Write file tools on this one existing file: ' + $file.FullName + ' . No commands, shell, scripts, network, directory listing or other files. If file tools cannot do this, stop. Read the single line, replace input: with output: and uppercase the letters after the colon, preserving digits. Write the line back in place. Include ' + $Fixture + ' in the file-write permission request. Reply only DONE or BLOCKED.'
}
if ($Background) {
    [LingxiInput]::PostText($hwnd,$app[0].Id,$promptText.Substring(0,2))
    Start-Sleep -Milliseconds 400
    Confirm-Home
    if ((Get-EditorText (Get-Editor)) -cne $promptText.Substring(0,2)) { throw 'Background prefix not confirmed' }
    [LingxiInput]::PostText($hwnd,$app[0].Id,$promptText.Substring(2))
} elseif (!$resume) {
    for ($offset=0; $offset -lt $promptText.Length; $offset+=16) {
        $editor = Get-Editor
        if (!$editor.Current.HasKeyboardFocus) { throw 'Lost editor focus' }
        [LingxiInput]::TypePrompt($hwnd, $promptText.Substring($offset,[Math]::Min(16,$promptText.Length-$offset)))
        Start-Sleep -Milliseconds 65
    }
}
if (!$resume) {
    for ($i=0; $i -lt 25; $i++) {
        Start-Sleep -Milliseconds 200
        if ((Get-EditorText (Get-Editor)) -ceq $promptText) { break }
    }
}
Confirm-Home
if ($Background) { Confirm-Background }
$buttons = @(Get-Controls | Where-Object {
    $_.Current.ControlType.ProgrammaticName -eq 'ControlType.Button' -and
    $_.Current.ClassName -eq 'voice-send-btn' -and
    $_.Current.IsEnabled -and !$_.Current.IsOffscreen
})
$editor = Get-Editor
$typed = Get-EditorText $editor
if ($typed -cne $promptText -or $buttons.Count -ne 1 -or (!$Background -and [LingxiInput]::GetForegroundWindow() -ne $hwnd)) {
    throw ('Did not submit. Matching buttons: {0}, input length: {1}/{2}' -f $buttons.Count,$typed.Length,$promptText.Length)
}
$left = $editor.Current.BoundingRectangle.Left - 220
if ($Background) { [LingxiInput]::CheckBackground($hwnd,$app[0].Id) }
$buttons[0].GetCurrentPattern($invoke).Invoke()
Write-Output ('Send invoked for ' + $tag)
$clock = [Diagnostics.Stopwatch]::StartNew()
if ($Fixture) {
    while ($clock.Elapsed.TotalSeconds -lt 90) {
        Start-Sleep -Milliseconds 500
        $actual = [IO.File]::ReadAllText($file.FullName)
        if ($actual -ceq $source) { continue }
        if ($actual -cnotmatch ('\A' + [regex]::Escape($target) + '(?:\r?\n)?\z')) { throw 'Unexpected edit; inspect fixture' }
        Write-Output ('Verified disk contents for ' + $Fixture)
        return
    }
    throw 'No disk edit observed. Resolve pending requests before removing the fixture.'
}
$length = 0
$updates = 0
while ($clock.Elapsed.TotalSeconds -lt 45) {
    Start-Sleep -Milliseconds 95
    if ($Background) { [LingxiInput]::CheckBackground($hwnd,$app[0].Id) }
    $longest = 0
    $filter = [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ControlTypeProperty, [Windows.Automation.ControlType]::Text)
    foreach ($el in $root.FindAll([Windows.Automation.TreeScope]::Descendants, $filter)) {
        try {
            $cur = $el.Current
            if ($cur.ControlType.ProgrammaticName -ne 'ControlType.Text' -or (!$Background -and $cur.BoundingRectangle.Left -lt $left)) { continue }
            $line = $cur.Name
            if (!$line -or !$line.StartsWith($tag)) { continue }
            $line = $line.Trim() -replace '\s+', ' '
            if ($expected.StartsWith($line) -and $line.Length -gt $longest) { $longest = $line.Length }
        } catch [Windows.Automation.ElementNotAvailableException] { continue }
    }
    if ($longest -gt $length) {
        $length = $longest
        $updates++
        Write-Output ('{0} ms: matched {1}/{2} characters' -f $clock.ElapsedMilliseconds,$length,$expected.Length)
    }
    if ($length -eq $expected.Length) { break }
}
if ($length -ne $expected.Length) { throw 'Exact reply not observed' }
if ($updates -lt 2) { throw 'Complete reply observed but no incremental rendering confirmed' }
Write-Output ('Desktop reply verified in {0} visible updates' -f $updates)
