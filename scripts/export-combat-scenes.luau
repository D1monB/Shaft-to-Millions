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
require("./combat-prefabs")(library)
fs.writeFile("assets/combat/CombatScenes.rbxmx", roblox.serializeModel({ library }, true))
