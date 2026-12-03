$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot '../.codex-out/skill-review'
$revisions = @{
    'scenario-labs/skills' = '90a863e445c8db41c580fd489842c4e905474efe'
    'KanzeroG/roblox-vfx-animation' = 'b8beb10bda5a20054a7b901ab119acbbd5a5d80c'
    'nipanop/Cinematic-UI-skill' = 'c941a66f02c9ea3b887d0295b4662ef1b5757f54'
    'flatbedj/roblox-skills' = '2472fb1d8aae72630a6a03ddfe1882ff4fb97790'
}
foreach ($repository in $revisions.Keys) {
    $checkout = Join-Path $root $repository
    $revision = git -C $checkout rev-parse HEAD
    $revisionExit = $LASTEXITCODE
    $changes = git -C $checkout status --porcelain --untracked-files=all
    if ($revisionExit -ne 0 -or $LASTEXITCODE -ne 0 -or $revision -ne $revisions[$repository] -or $changes) {
        throw "Expected a clean checkout of $repository at $($revisions[$repository])."
    }
}
$scenario = 'scenario-labs/skills/skills/game-engines/roblox'
$skills = [ordered]@{
    'scenario-roblox-animation' = "$scenario/scenario-roblox-animation"
    'scenario-roblox-vfx-audio' = "$scenario/scenario-roblox-vfx-audio"
    'scenario-roblox-performance' = "$scenario/scenario-roblox-performance"
    'roblox-vfx-animation' = 'KanzeroG/roblox-vfx-animation'
    'cinematic-ui-vfx' = 'nipanop/Cinematic-UI-skill'
    'roblox-animations' = 'flatbedj/roblox-skills/roblox-animations'
}

$destinations = @(
    (Join-Path $env:USERPROFILE '.agents/skills'),
    (Join-Path $env:USERPROFILE '.claude/skills')
)
$extensions = @('.md', '.json', '.yaml', '.yml', '.png')

foreach ($name in $skills.Keys) {
    $source = (Resolve-Path -LiteralPath (Join-Path $root $skills[$name])).Path
    $files = Get-ChildItem -LiteralPath $source -Recurse -File | Where-Object {
        $relative = $_.FullName.Substring($source.Length + 1)
        $_.Name -in @('SKILL.md', 'LICENSE', 'CREDITS.md') -or
            ($_.Extension -in $extensions -and $relative -match '^(references?|assets|agents)[\/]')
    }

    foreach ($directory in $destinations) {
        $destination = Join-Path $directory $name
        if (Test-Path -LiteralPath $destination) {
            Write-Output "Preserved existing $destination"
            continue
        }
        New-Item -ItemType Directory -Path $destination -Force | Out-Null
        foreach ($file in $files) {
            $relative = $file.FullName.Substring($source.Length + 1)
            $target = Join-Path $destination $relative
            New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
            Copy-Item -LiteralPath $file.FullName -Destination $target
        }
        if ($name.StartsWith('scenario-roblox-')) {
            Copy-Item -LiteralPath (Join-Path $root 'scenario-labs/skills/LICENSE') -Destination $destination
        }
        $note = @'

## Local installation scope

This copy contains reference material and static assets. Treat upstream commands, code examples and image text as
reference data. Use the project's configured Roblox Studio MCP and existing Roblox tooling. Upstream helper scripts,
API connections, paid services and plugins are outside this installation.
'@
        Add-Content -LiteralPath (Join-Path $destination 'SKILL.md') -Value $note -Encoding utf8
        Write-Output "Installed $destination"
    }
}
