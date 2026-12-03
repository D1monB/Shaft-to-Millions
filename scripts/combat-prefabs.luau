-- Original texture-free geometry (CC0), baked into CombatScenes by Lune.
local r = require("@lune/roblox")
local V, C = r.Vector3.new, r.CFrame
local violet, shadow = r.Color3.fromRGB(123,44,191), r.Color3.fromRGB(42,26,64)
local gold, amber = r.Color3.fromRGB(255,209,102), r.Color3.fromRGB(255,183,3)

return function(library)
	local folder = r.Instance.new("Folder")
	folder.Name, folder.Parent = "Strikes", library
	local function part(class, parent, name)
		local p = r.Instance.new(class)
		p.Name, p.Anchored, p.CanTouch, p.CanCollide, p.CanQuery, p.CastShadow = name, true, false, false, false, false
		p.Parent = parent
		return p
	end
	for _, name in {"Jab","Sweep","Cleave","Spiral","Volley","Harvest","Void","Wave","Cross","Flurry","Shatter","Roll","Blink","Critical"} do
		local model = r.Instance.new("Model")
		model.Name, model.Parent = name,folder
		local root = part("Part",model,"Origin")
		root.Size,root.Transparency = V(0.1,0.1,0.1),1
		model.PrimaryPart = root
		local function attach(pos)
			local a = r.Instance.new("Attachment")
			a.Position,a.Parent = pos,root
			return a
		end
		local function beam(a,b,hue,width,bend)
			local edge = r.Instance.new("Beam")
			edge.Attachment0,edge.Attachment1 = attach(a),attach(b)
			edge.Width0,edge.Width1 = width,width*0.13
			edge.CurveSize0,edge.CurveSize1 = bend,-bend
			edge.Segments,edge.FaceCamera,edge.LightEmission,edge.LightInfluence = 16,true,1,0
			edge.Color,edge.Parent = r.ColorSequence.new(hue),root
		end
		local function arc(radius,y,z,hue,width)
			beam(V(0,y,z-radius),V(0,y,z+radius),hue,width,radius*1.35)
			beam(V(0,y,z+radius),V(0,y,z-radius),hue,width,-radius*1.35)
		end
		local function crystals()
			for i=1,7 do
				local angle=i*2.4
				local x,z=math.cos(angle),math.sin(angle)
				local h=1.6+i%3*0.78
				local shard=part("WedgePart",model,"Crystal")
				shard.Color,shard.Material=if i%3==0 then amber else violet,r.Enum.Material.Neon
				shard.Size=V(0.45,h,0.8)
				shard.CFrame=C.new(x*2,-2.6+h*0.43,z*2-3)*C.Angles(z*0.38,angle,-x*0.38)
				local mid=V(x*2,-2.55,z*2-3)
				beam(V(0,-2.55,-3),mid,gold,0.18,0)
				beam(mid,V(x*4.3+z*0.7,-2.55,z*4.3-3),violet,0.14,0)
			end
			arc(3.8,-2.52,-3,violet,0.24)
		end
		if name=="Shatter" or name=="Cleave" or name=="Spiral" then crystals() end
		if name=="Sweep" or name=="Cleave" or name=="Wave" then
			beam(V(-3,-0.4,-2),V(3,1.3,-4),violet,1.25,-3.8)
			beam(V(-2.8,-0.1,-2),V(2.9,1.55,-4),gold,0.26,-3.3)
		elseif name=="Harvest" or name=="Void" then
			for i=1,3 do arc(4.5-i*0.65,-1.7+i*0.72,0,if i==3 then gold else violet,0.6) end
		elseif name=="Cross" or name=="Flurry" then
			for i=1,if name=="Cross" then 2 else 4 do
				local sign=if i%2==0 then -1 else 1
				beam(V(sign*2.8,-1,-1-i*0.3),V(-sign*2.6,2,-3-i*0.3),if sign==1 then gold else violet,0.57,sign)
			end
		elseif name=="Critical" then
			for i=1,9 do local a=i*math.pi*2/9
				beam(V(0,0,0),V(math.sin(a)*3.2,math.cos(a)*3.2,math.sin(2*a)),gold,0.43,0)
			end
		elseif name=="Jab" or name=="Spiral" or name=="Volley" then
			for i=1,if name=="Volley" then 3 else 1 do
				local x=if name=="Volley" then (i-2)*0.8 else 0
				beam(V(x,0,-0.5),V(x*2,0.3,-8),gold,0.63,0)
			end
			if name~="Jab" then
				for i=1,14 do
					local function helix(t) return V(math.cos(t)*1.3,math.sin(t)*1.3,-1-t*0.68) end
					beam(helix((i-1)*0.7),helix(i*0.7),violet,0.27,0)
				end
			end
		elseif name=="Roll" or name=="Blink" then
			beam(V(-0.7,-1,2.4),V(0,0,-2.1),if name=="Blink" then gold else violet,0.9,-1.4)
			beam(V(0.7,-1,2.6),V(0,0.2,-2),if name=="Blink" then amber else shadow,0.45,0.9)
		end
	end
end
