-- Original R15 animation poses (CC0). Offline authoring only; the live client plays published tracks.
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local CFrame = roblox.CFrame
local function make(class, name, parent)
	local item = roblox.Instance.new(class)
	item.Name, item.Parent = name, parent
	return item
end
local function rotate(x, y, z)
	return CFrame.Angles(math.rad(x), math.rad(y), math.rad(z))
end

-- Right arm windup/contact pitch, chest windup/contact yaw, lean, stride and spin.
local moves = {
	jab = {42, 94, -21, 12, 19, 42, 0}, sweep = {87, 67, -70, 65, 12, 28, 0},
	spiral = {150, 88, -60, 16, 29, 47, 360}, volley = {55, 96, -26, 19, 24, 43, 0},
	wide = {92, 83, -64, 74, 16, 34, 300}, hook = {58, 108, -64, 48, 14, 32, 0},
	reverse = {119, 49, 61, -60, 18, 30, 0}, cleave = {166, 29, -32, 50, 37, 45, 0},
	harvest = {71, 126, -60, 53, 14, 29, 360}, pull = {118, 42, 47, -58, 24, 38, 0},
	step = {67, 87, -54, 43, 18, 46, 0}, rise = {25, 148, 48, -56, -8, 32, 0},
	runeblade = {158, 95, -32, 18, 28, 43, 0}, shatter = {156, 25, -39, 49, 32, 35, 0},
	wave = {116, 52, -64, 66, 12, 32, 0}, cross = {56, 106, -45, 43, 16, 26, 0},
	returnCut = {111, 58, 46, -47, 13, 30, 0}, turn = {76, 115, -48, 44, 13, 35, 300},
	flurry = {139, 57, -62, 55, 21, 39, 280}, void = {53, 122, 49, -55, 15, 32, -320},
	blink = {52, 104, -47, 50, 28, 48, 0}, roll = {66, 111, -18, 8, 36, 36, 0},
	backstep = {74, 35, 22, -13, -22, -30, 0},
}
local classes = {
	spear = {"jab","sweep","spiral","volley","wide","roll","backstep"},
	scythe = {"hook","reverse","cleave","harvest","pull","roll","backstep"},
	sword = {"step","rise","runeblade","shatter","wave","roll","backstep"},
	daggers = {"cross","returnCut","turn","flurry","void","blink","roll","backstep"},
}
local swingTime = {spear=0.65, scythe=0.8, sword=0.55, daggers=0.32}
local dir = "assets/combat/r15"
if not fs.isDir(dir) then fs.writeDir(dir) end
for class, actions in classes do
	local paired = class == "daggers"
	local combo = #actions - 4
	for index, action in actions do
		local name = class .. "_" .. action
		local clip = make("KeyframeSequence", name)
		clip.Priority = roblox.Enum.AnimationPriority.Action2
		clip.Loop = false
		local a,b,c,d,lean,stride,spin = table.unpack(moves[action])
		local duration = if index <= combo then swingTime[class] * (if index == combo then 2 else 1)
			elseif index > combo + 2 then 0.43 else 0.62
		for beat, t in {0,0.17,0.30,0.46,0.60,0.78,1} do
			local key = make("Keyframe", "Beat"..beat, clip)
			key.Time = duration * t
			for _, mark in ({{},{ "Charge" },{"Swing","VFX"},{},{"Hit"},{},{}})[beat] do make("KeyframeMarker",mark,key) end
			local power = ({0,0.85,1,1,1,0.62,0})[beat]
			local phase = ({0,0,0.13,0.58,1,1,1})[beat]
			local arm = (a+(b-a)*phase)*power
			local yaw = (c+(d-c)*phase)*power
			local root = make("Pose","HumanoidRootPart",key)
			local function joint(parent, body, x,y,z)
				local p = make("Pose",body,parent)
				p.CFrame = rotate(x,y,z)
				return p
			end
			local roll = action=="roll"
			local rollAngle = if roll then -360*t else 0
			local lower = joint(root,"LowerTorso",rollAngle,spin*t,0)
			local torso = joint(lower,"UpperTorso",-lean*power,yaw,5*power)
			joint(torso,"Head",lean*power*0.42,-yaw*0.43,0)
			for _, side in {"Right","Left"} do
				local sign = if side=="Right" then 1 else -1
				local pitch = if sign==1 then arm elseif paired then (b+(a-b)*phase)*power else arm*(if class=="sword" then 0.37 else 0.83)
				local upper = joint(torso,side.."UpperArm",pitch,sign*yaw*0.32,sign*(if paired then 32 else 18)*power)
				local elbow = joint(upper,side.."LowerArm",(if roll then 86 else 18+50*(1-phase))*power,0,0)
				joint(elbow,side.."Hand",8*power,sign*yaw*0.14,0)
				local hip = joint(lower,side.."UpperLeg",(if roll then 76 else sign*stride)*power,0,sign*5*power)
				local knee = joint(hip,side.."LowerLeg",-(if roll then 108 else 33)*power,0,0)
				joint(knee,side.."Foot",16*power,0,0)
			end
		end
		fs.writeFile(dir.."/"..name..".rbxmx",roblox.serializeModel({clip},true))
	end
end
