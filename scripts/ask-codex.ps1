<#
Runs one task through Codex CLI without its interactive screen and prints the answer, so Claude Code (or you) can read it.
Docs checked 2026-12-02: https://developers.openai.com/codex/noninteractive

  .\scripts\ask-codex.ps1 -Mode review -Task "Review the diff of this branch for bugs and missing tests"
  .\scripts\ask-codex.ps1 -Mode write  -Task "Add unit tests for src/shared/features/pvp/loot-bag.ts"

review = Codex may only READ files (read-only sandbox, never asks).
write  = Codex may edit files inside this folder only (workspace-write sandbox). Run it on its own branch or worktree.
The final answer is also saved to .codex-out/last.md (git-ignored).
#>
param(
	[Parameter(Mandatory = $true)][string]$Task,
	[ValidateSet("review", "write")][string]$Mode = "review"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command codex -ErrorAction SilentlyContinue)) {
	Write-Error "Codex CLI is not installed. Install: npm install -g @openai/codex, then run 'codex' once and sign in."
	exit 1
}

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
New-Item -ItemType Directory -Force -Path ".codex-out" | Out-Null
$out = Join-Path $root ".codex-out\last.md"

# The project's rules live in AGENTS.md and CLAUDE.md; the wrapper only reminds Codex to read them and to stay in scope.
$prompt = @"
Read AGENTS.md and CLAUDE.md first and follow them. Do only this task, nothing else:

$Task

Never touch .claude/, .env, out/, node_modules/ or any .rbxl/.rbxm file. Do not run git push or git commit.
When you finish, reply with: what you changed (file list), what you ran (build, lint, test results) and anything you are unsure about.
"@

if ($Mode -eq "review") {
	codex exec --sandbox read-only --ask-for-approval never -o $out $prompt
} else {
	codex exec --sandbox workspace-write --ask-for-approval never -o $out $prompt
}

if (Test-Path $out) {
	Write-Host "`n--- saved to .codex-out/last.md ---"
}
