# Pixel Herd Studio: Windows / PowerShell launcher for Herdr.
#
# Run this from a "control" pane (the PowerShell pane you already have open). It is NOT
# one of the agents; the five agents go into five other panes.
#
# Usage (from the repo folder, inside a Herdr pane):
#   powershell -ExecutionPolicy Bypass -File .\scripts\start-studio.ps1
#   # first time (creates the panes):
#   powershell -ExecutionPolicy Bypass -File .\scripts\start-studio.ps1 -Split
#   # re-run / resume without making new panes (defaults match the -Split layout):
#   powershell -ExecutionPolicy Bypass -File .\scripts\start-studio.ps1
#   # custom pane IDs:
#   .\scripts\start-studio.ps1 -Producer w1:p2 -Dev w1:p3 -Designer w1:p4 -Level w1:p5 -QA w1:p6
#
# Find your pane IDs first with:   herdr pane list
# Add -Split to have the script create the 5 agent panes for you and use their IDs
# automatically (recommended). Without -Split, pass pane IDs from `herdr pane list`.
# Flags follow Herdr's CLI; if your version differs, check `herdr agent start --help`.
#
# Model and effort (defaults: extra high on both; max uses usage much faster):
#   Claude Code agents (producer, designer, qa): claude --model opus --effort xhigh
#     plus CLAUDE_CODE_EFFORT_LEVEL=xhigh in the pane, which outranks every other effort setting.
#   Codex agents (level, dev): codex -m gpt-6.2-sol -c model_reasoning_effort=xhigh
#   Override any of them, e.g. if your Codex plan lacks that model:
#   .\scripts\start-studio.ps1 -Split -CodexModel gpt-6-luna -CodexEffort high
#   Check inside a pane with /status (Claude: also /effort status; Codex: /status).

param(
    [string]$Producer = "w1:p2",
    [string]$Dev      = "w1:p3",
    [string]$Designer = "w1:p4",
    [string]$Level    = "w1:p5",
    [string]$QA       = "w1:p6",
    [string]$ClaudeModel  = "opus",          # alias for the newest Opus (Opus 5.5)
    [string]$ClaudeEffort = "xhigh",         # low | medium | high | xhigh | max
    [string]$CodexModel   = "gpt-6.2-sol",   # GPT-6.2 Sol (needs Codex CLI 0.171.0+)
    [string]$CodexEffort  = "xhigh",         # low | medium | high | xhigh | max (per model)
    [switch]$Split,
    [switch]$SkipStart   # agents are already running in their panes; only send the role prompts
)

$ErrorActionPreference = "Stop"

# The repo root (parent of this scripts folder). Every agent pane is moved here before its agent
# starts, because Herdr desktop panes open in your home folder by default.
$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Write-Host "start-studio.ps1 v5 (strong models)  |  Project folder: $Root" -ForegroundColor Cyan
Write-Host "Claude Code: --model $ClaudeModel --effort $ClaudeEffort  |  Codex: -m $CodexModel, reasoning $CodexEffort" -ForegroundColor Cyan

# Preflight: the agents must be able to run the static check and the headless playtest.
$ErrorActionPreference = "Continue"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "WARNING: node is not on PATH. Install Node.js 18+ or the self-tests and QA playtest cannot run." -ForegroundColor Red
} elseif (-not (Test-Path (Join-Path $Root "node_modules\playwright"))) {
    Write-Host "Playwright is not installed yet. Run these once in the control pane, then re-run this script:" -ForegroundColor Yellow
    Write-Host "  npm install" -ForegroundColor Yellow
    Write-Host "  npx playwright install chromium" -ForegroundColor Yellow
    $ans = Read-Host "Press Enter to continue anyway, or type q to quit"
    if ($ans -eq "q") { exit 1 }
}
$ErrorActionPreference = "Stop"

function New-HerdrPane {
    # Splits a pane and returns the new pane's ID (.result.pane.pane_id in Herdr's JSON reply).
    # With no target, Herdr splits the pane that is focused in the UI, so this works even when
    # HERDR_PANE_ID is not set (as in the Herdr desktop app's PowerShell pane).
    param([string]$Target, [string]$Direction)
    $splitArgs = @("pane", "split")
    if ($Target) { $splitArgs += $Target }
    $splitArgs += @("--direction", $Direction, "--cwd", $Root, "--no-focus")
    Write-Host "> herdr $($splitArgs -join ' ')" -ForegroundColor DarkGray
    $raw = & herdr @splitArgs
    if ($LASTEXITCODE -ne 0) { throw "herdr $($splitArgs -join ' ') failed (exit $LASTEXITCODE): $raw" }
    $id = ($raw | Out-String | ConvertFrom-Json).result.pane.pane_id
    if (-not $id) { throw "Could not read the new pane ID from: $raw" }
    Write-Host "  new pane: $id" -ForegroundColor DarkGray
    return $id
}

if ($Split) {
    # Builds a 2-column grid of agent panes to the right of the focused (control) pane.
    $Producer = New-HerdrPane -Direction right
    $Dev      = New-HerdrPane -Target $Producer -Direction right
    $Designer = New-HerdrPane -Target $Producer -Direction down
    $Level    = New-HerdrPane -Target $Designer -Direction down
    $QA       = New-HerdrPane -Target $Dev      -Direction down
    Write-Host "`nAgent panes: producer=$Producer designer=$Designer level=$Level dev=$Dev qa=$QA" -ForegroundColor Cyan
}

function Start-StudioAgent {
    # Starts an agent in a pane. Does not stop the script on failure: the common failure is
    # "agent_not_ready / blocked during startup", which means the agent DID launch but is showing a
    # first-run prompt (trust this folder, sign in, update...). We handle that in the next step.
    param([string]$Name, [string]$Kind, [string]$Pane)
    $ErrorActionPreference = "Continue"   # Windows PowerShell 5 treats native stderr as errors
    # Belt and braces: also tell the CLI itself which folder to work in.
    #   codex --cd <dir> sets Codex's working root; claude --add-dir <dir> grants Claude access to it.
    #   Model and effort: claude --model/--effort; codex -m and -c model_reasoning_effort=...
    #   (Codex parses the -c value as TOML and falls back to a plain string, so no inner quotes are
    #   needed; that avoids PowerShell 5 quote-stripping when passing args to native programs.)
    if ($Kind -eq "codex") {
        $agentArgs = @("--", "--cd", $Root, "-m", $CodexModel, "-c", "model_reasoning_effort=$CodexEffort")
        $paneSetup = "Set-Location -LiteralPath '$Root'"
    } else {
        $agentArgs = @("--", "--add-dir", $Root, "--model", $ClaudeModel, "--effort", $ClaudeEffort)
        # The env var outranks /effort, --effort and settings.
        $paneSetup = "Set-Location -LiteralPath '$Root'; `$env:CLAUDE_CODE_EFFORT_LEVEL = '$ClaudeEffort'"
    }
    # Make sure the pane's shell is in the project folder (panes open in your home folder otherwise).
    Write-Host "> herdr pane run $Pane (cd to project folder, set effort)" -ForegroundColor DarkGray
    & herdr pane run $Pane $paneSetup 2>&1 | Out-Null
    Start-Sleep -Milliseconds 500
    Write-Host "> herdr agent start $Name --kind $Kind --pane $Pane $($agentArgs -join ' ')" -ForegroundColor DarkGray
    $out = & herdr agent start $Name --kind $Kind --pane $Pane @agentArgs 2>&1 | Out-String
    if ($LASTEXITCODE -eq 0) { Write-Host "  started $Name" -ForegroundColor DarkGray; return }
    if ($out -match "agent_not_ready|blocked") {
        Write-Host "  $Name launched but is waiting on a startup prompt in pane $Pane." -ForegroundColor Yellow
    } elseif ($out -match "exist|already") {
        Write-Host "  $Name already exists; reusing it." -ForegroundColor Yellow
    } else {
        Write-Host "  $Name did not start: $out" -ForegroundColor Red
    }
}

function Send-RolePrompt {
    # Sends the role prompt. If the agent is still blocked on a startup prompt, asks you to clear it
    # in that pane, then retries. Type 's' to skip an agent.
    param([string]$Name, [string]$Pane, [string]$Text)
    $ErrorActionPreference = "Continue"
    while ($true) {
        Write-Host "> herdr agent prompt $Name ..." -ForegroundColor DarkGray
        $out = & herdr agent prompt $Name $Text 2>&1 | Out-String
        if ($LASTEXITCODE -eq 0) { Write-Host "  $Name has its role." -ForegroundColor Green; return }
        Write-Host "  $Name is not ready: $($out.Trim())" -ForegroundColor Yellow
        Write-Host "  Click pane $Pane and answer its startup question: arrow keys to pick 'Yes, I trust this folder', then Enter." -ForegroundColor Yellow
        $answer = Read-Host "  Press Enter to retry, or type s to skip $Name"
        if ($answer -eq "s") { return }
    }
}

# Producer, Designer and QA use Claude Code; Level Designer and Developer use Codex.
$ctx = "The project folder is $Root. Before anything else, change your working directory to it (cd `"$Root`"). Resolve every relative path in AGENTS.md, the role files and task files against that folder, and never search elsewhere. The Hard rules in AGENTS.md are mandatory: ASCII-only files, run the self-test commands your role file names and paste their final lines into your completion report, and never claim a check passed without running it."
$team = @(
    @{ Name = "producer"; Kind = "claude"; Pane = $Producer; Role = "$ctx Read $Root\AGENTS.md, $Root\agents\producer.md and $Root\docs\roguelike-principles.md. You are the Producer and the only agent I talk to. When you dispatch other agents with herdr, include the absolute project folder path in each prompt. Reply READY and wait for my request." },
    @{ Name = "designer"; Kind = "claude"; Pane = $Designer; Role = "$ctx Read $Root\AGENTS.md, $Root\agents\game-designer.md and $Root\docs\roguelike-principles.md. You are the Game Designer. Reply READY and wait for a task." },
    @{ Name = "level";    Kind = "codex";  Pane = $Level;    Role = "$ctx Read $Root\AGENTS.md, $Root\agents\level-designer.md and $Root\docs\roguelike-principles.md. You are the Level Designer. Reply READY and wait for a task." },
    @{ Name = "dev";      Kind = "codex";  Pane = $Dev;      Role = "$ctx Read $Root\AGENTS.md, $Root\agents\developer.md and $Root\docs\roguelike-principles.md. You are the Developer. Reply READY and wait for a task." },
    @{ Name = "qa";       Kind = "claude"; Pane = $QA;       Role = "$ctx Read $Root\AGENTS.md, $Root\agents\qa-tester.md and $Root\docs\roguelike-principles.md. You are the QA Tester. Reply READY and wait for a task." }
)

if (-not $SkipStart) {
    if (-not $Split) {
        Write-Host "`nBefore continuing, every agent pane ($Producer $Designer $Level $Dev $QA) must be at a plain PS> prompt." -ForegroundColor Cyan
        Write-Host "If an agent or a trust question is open in a pane: click it, press Esc, then Ctrl+C twice (or type /exit)." -ForegroundColor Cyan
        Read-Host "Press Enter when all 5 panes show PS>"
    }
    foreach ($a in $team) { Start-StudioAgent -Name $a.Name -Kind $a.Kind -Pane $a.Pane }
    Write-Host "`nIf any pane shows a first-run question, answer it now: use the arrow keys to highlight 'Yes, I trust this folder' and press Enter (don't type the words)." -ForegroundColor Cyan
    Read-Host "Press Enter when all 5 panes are at their normal prompt"
}

foreach ($a in $team) { Send-RolePrompt -Name $a.Name -Pane $a.Pane -Text $a.Role }

Write-Host "`nStudio is up. Talk only to the 'producer' pane ($Producer)." -ForegroundColor Green
