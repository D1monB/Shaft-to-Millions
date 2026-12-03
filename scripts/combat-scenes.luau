-- Combat effect, art and sound templates. Run in Studio or export with export-combat-scenes.luau.
-- Animations are not here: they are made in Studio (config/animation/combat-animations.ts).
local function buildCombatScenes(make, enum, cframe, color, range, vector2)
	local library = make("Folder")
	library.Name = "CombatScenes"

	local effects = make("Folder")
	effects.Name = "Effects"
	effects.Parent = library
	local function emitter(name, asset, lifetime, speed, drag)
		local template = make("ParticleEmitter")
		template.Name = name
		template.Texture = "rbxassetid://" .. asset
		template.Enabled = false
		template.Rate = 0
		template.Lifetime = range(lifetime * 0.7, lifetime)
		template.Speed = range(speed * 0.45, speed)
		template.Drag = drag
		template.LightEmission = 0.42
		template.LightInfluence = 0
		template.SpreadAngle = vector2(28, 28)
		template.Parent = effects
	end
	emitter("Edges", "109794099273628", 0.25, 42, 4)
	emitter("Shards", "109940593152376", 0.39, 23, 3)
	emitter("Charge", "136075703348188", 0.22, 6, 4)
	local light = make("PointLight")
	light.Name = "Accent"
	light.Color = color(0, 229, 255)
	light.Brightness = 0
	light.Range = 6
	light.Enabled = false
	light.Parent = effects

	local art = make("Folder")
	art.Name = "Art"
	art.Parent = library
	local decals = {
		{ "dagger_cross_v2", "80998925338139" },
		{ "dagger_pair_v2", "91527464878806" },
		{ "sword_slash_v2", "127384129679189" },
		{ "sword_finisher_v2", "130817171624196" },
		{ "spear_thrust_v2", "84456665554641" },
		{ "spear_finisher_v2", "103249537096919" },
		{ "spear_crescent", "107590173721578" },
		{ "spear_vortex", "121758253507438" },
		{ "spear_rune_ring", "108677983998002" },
		{ "spear_gold_impact", "76842649802171" },
		{ "scythe_hook_v2", "91407172575600" },
		{ "scythe_finisher_v2", "88971206984021" },
		{ "shockwave_ring_v2", "83772391468363" },
		{ "shockwave_burst_v2", "121262777600769" },
		{ "contact_flash_v2", "136075703348188" },
		{ "directional_sparks_v2", "109794099273628" },
		{ "critical_gold_v2", "71022107749545" },
		{ "skill_q_fan_v2", "75170367283920" },
		{ "skill_e_vortex_v2", "75040690345469" },
		{ "dash_streak_v2", "113341747753693" },
	}
	for _, entry in decals do
		local decal = make("Decal")
		decal.Name = entry[1]
		decal.Texture = "rbxassetid://" .. entry[2]
		decal.Face = enum.NormalId.Top
		decal.Parent = art
	end

	local sounds = make("Folder")
	sounds.Name = "Sounds"
	sounds.Parent = library
	local audio = {
		{ "swingLight", "104187628681201" },
		{ "hitLight", "113322545585290" },
		{ "hitHeavy", "109150276258291" },
		{ "hitSkill", "140165091389765" },
		{ "crit", "98295496894130" },
		{ "finisher", "88577271498926" },
		{ "dash", "119337678745768" },
		{ "skillQ", "132785915289182" },
		{ "skillE", "140668909598454" },
		{ "skillWhirl", "108028616216831" },
		{ "skillBladeWave", "102231791926788" },
		{ "skillPierce", "117190116322777" },
		{ "skillSweep", "85644888692282" },
		{ "skillReap", "139524193932581" },
		{ "skillSoulHarvest", "103079006137709" },
	}
	for _, entry in audio do
		local sound = make("Sound")
		sound.Name = entry[1]
		sound.SoundId = "rbxassetid://" .. entry[2]
		sound.Parent = sounds
	end
	return library
end

return buildCombatScenes
