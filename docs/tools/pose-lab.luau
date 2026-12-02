-- Pose lab (decision 124): shows one move of src/shared/config/animation/combat-poses.ts as a strip of rigs in Studio (Edit mode), so
-- an animation can be judged from a screenshot before it is tested in Play. Run it with the Studio MCP `execute_luau`
-- (Edit datamodel) on a scene that has `Workspace.Rig` (an R15 rig with AnimationConstraints), then `screen_capture`.
--
-- Usage: set MOVE below ("attack:1", "skill:flurry", "dash", or a custom spec table), run, then capture from the camera
-- the script returns. Needs Rojo connected so the compiled poses are in ReplicatedStorage.TS.
local RS = game:GetService("ReplicatedStorage")
local poses = require(RS.TS.config["combat-poses"])
local lib = require(RS.TS.features.combat.poses)

local MOVE = "attack:1"
local FRAMES = 8
local SPACING = 5

local rig = workspace:FindFirstChild("Rig")
assert(rig, "no Workspace.Rig")
for _, c in ipairs(workspace:GetChildren()) do
	if c.Name == "PoseLabClone" then
		c:Destroy()
	end
end

local kind, id = string.match(MOVE, "^(%a+):?(.*)$")
local spec
if kind == "attack" then
	spec = poses.COMBAT_POSES.daggers.attacks[tonumber(id)]
elseif kind == "skill" then
	spec = poses.COMBAT_POSES.daggers.skills[id]
elseif kind == "dash" then
	spec = poses.DASH_POSE
end
assert(spec, "no such move " .. MOVE)

local order = { "Root", "Waist", "Neck", "RightShoulder", "RightElbow", "RightWrist", "LeftShoulder", "LeftElbow", "LeftWrist", "RightHip", "RightKnee", "RightAnkle", "LeftHip", "LeftKnee", "LeftAnkle" }

local function place(model, origin, rot)
	local hrp = model.HumanoidRootPart
	hrp.CFrame = origin
	local joints = {}
	for _, d in ipairs(model:GetDescendants()) do
		if d:IsA("AnimationConstraint") then
			joints[d.Name] = d
		end
	end
	for _, n in ipairs(order) do
		local j = joints[n]
		local parent, child = j.Attachment0.Parent, j.Attachment1.Parent
		local r = rot[n] or { 0, 0, 0 }
		local s = poses.POSE_SIGNS[n] or { 1, 1, 1 }
		local T = CFrame.Angles(math.rad(r[1] * s[1]), math.rad(r[2] * s[2]), math.rad(r[3] * s[3]))
		child.CFrame = parent.CFrame * j.Attachment0.CFrame * T * j.Attachment1.CFrame:Inverse()
	end
	-- a dagger in each hand, like the game's placeholder (held out of the fist, leaning forward)
	for _, side in ipairs({ "Right", "Left" }) do
		local hand = model[side .. "Hand"]
		local blade = Instance.new("Part")
		blade.Name = "LabBlade"
		blade.Size = Vector3.new(0.2, 2.4, 0.45)
		blade.Color = Color3.fromRGB(255, 150, 60)
		blade.Material = Enum.Material.Neon
		blade.Anchored = true
		blade.CanCollide = false
		blade.CFrame = hand.CFrame * CFrame.new(0, -0.2, 0) * CFrame.Angles(math.rad(-75), 0, 0) * CFrame.new(0, 1.3, 0)
		blade.Parent = model
	end
end

local base = rig.HumanoidRootPart.CFrame
local origin0 = CFrame.new(base.Position)
for _, d in ipairs(rig:GetDescendants()) do
	if d:IsA("BasePart") then
		d.Anchored = true
	end
end
for i = 0, FRAMES - 1 do
	local t = spec.totalSeconds * i / (FRAMES - 1)
	local clone = rig:Clone()
	clone.Name = "PoseLabClone"
	local rot = {}
	for _, e in ipairs(lib.samplePose(spec, t)) do
		rot[e.name] = e.rotation
	end
	clone.Parent = workspace
	place(clone, origin0 + Vector3.new(i * SPACING, 0, 0), rot)
end
-- the original rig stays as the rest pose, 6 studs behind the strip
local mid = base.Position + Vector3.new((FRAMES - 1) * SPACING / 2, 0, 0)
return string.format("strip of %s: camera at (%.1f, %.1f, %.1f) looking at (%.1f, %.1f, %.1f)", MOVE, mid.X, mid.Y + 2, mid.Z - 38, mid.X, mid.Y, mid.Z)
