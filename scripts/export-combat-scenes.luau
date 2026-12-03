local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local build = require("./combat-scenes")

local library = build(
	roblox.Instance.new,
	roblox.Enum,
	roblox.CFrame,
	roblox.Color3.fromRGB,
	roblox.NumberRange.new,
	roblox.Vector2.new
)
fs.writeFile("assets/combat/CombatScenes.rbxmx", roblox.serializeModel({ library }, true))

local spear = library:FindFirstChild("spear")
local exports = "assets/combat/spear-animations"
if not fs.isDir(exports) then fs.writeDir(exports) end
for _, name in { "QuickThrust", "DoubleThrust", "LungeFinish", "DropFinisher", "SkillQ", "SkillE", "DashF", "BackstepCut" } do
	local sequence = assert(spear:FindFirstChild(name), name)
	fs.writeFile(exports .. "/" .. name .. ".rbxmx", roblox.serializeModel({ sequence }, true))
end
