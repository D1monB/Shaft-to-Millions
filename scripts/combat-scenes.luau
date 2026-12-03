-- Studio animation authoring source. Run in Studio or export the same Instances with export-combat-scenes.luau.
local function buildCombatScenes(make, enum, cframe, color, range, vector2)
	local library = make("Folder")
	library.Name = "CombatScenes"

	-- Load yaw, contact yaw, load arm, contact arm, forward lean, stride emphasis, hold, duration.
	local shapes = {
		SpinSlash = { -72, 275, -75, -24, 8, 0.30, 0.04, 0.63 },
		PivotCut = { -58, 112, -98, -32, 7, 0.36, 0.02, 0.43 },
		RisingVortex = { -62, 242, 22, -143, -16, 0.25, 0.04, 0.66 },
		SpinningFinisher = { -90, 280, -106, -42, 18, 0.65, 0.06, 0.70 },
		DashSlash = { -39, 67, -110, -30, 23, 0.85, 0.03, 0.45 },
		PiercingLunge = { -29, 11, -56, -94, 24, 0.97, 0.02, 0.41 },
		BlinkStrike = { -54, 77, -83, -51, 22, 0.67, 0.02, 0.40 },
		BackstepCut = { -40, 69, -71, -28, -19, -0.74, 0.03, 0.47 },
		OverheadSlam = { -18, 12, -154, -31, 37, 0.51, 0.07, 0.64 },
		Launcher = { -28, 46, 26, -151, -20, 0.42, 0.03, 0.47 },
		DropFinisher = { -26, 22, -158, -26, 34, 0.48, 0.06, 0.64 },
		HeavyCleave = { -69, 84, -137, -36, 27, 0.57, 0.06, 0.63 },
		FastToHeavy = { 34, -72, -60, -35, 18, 0.48, 0.05, 0.57 },
		TwinCut = { 48, -55, -65, -79, 10, 0.35, 0.02, 0.39 },
		Flurry = { -29, 55, -78, -88, 14, 0.45, 0.03, 0.52 },
		FinisherHold = { -56, 73, -113, -45, 22, 0.55, 0.09, 0.65 },
	}
	local skillShapes = {
		sword = { "SpinSlash", "HeavyCleave" },
		daggers = { "Flurry", "BlinkStrike" },
		spear = { "PiercingLunge", "SpinSlash" },
		scythe = { "RisingVortex", "OverheadSlam" },
	}
	local grips = {
		sword = { 0, 0, 1, 0.74, 1 },
		daggers = { 15, -20, 0.78, 1.06, 0.85 },
		scythe = { -11, 28, 1.08, 0.68, 1.05 },
	}
	-- The support chain is keyed through hips, knees and ankles, with a different lead leg for each stance.
	-- Entries per beat are lead hip pitch, front knee, trail hip pitch, trail knee, and pelvis bank.
	local footwork = {
		sword = {
			{ -16, 29, 11, 34, -8 }, { -33, 40, 22, 16, -2 }, { -39, 49, 26, 12, 9 },
			{ -19, 28, 12, 29, 1 },
		},
		daggers = {
			{ -34, 54, 18, 30, -10 }, { 17, 26, -45, 59, 12 }, { -38, 48, 23, 28, -10 },
			{ 10, 30, -28, 47, 7 },
		},
		scythe = {
			{ -29, 50, 13, 39, -15 }, { -38, 47, 29, 19, -6 }, { -49, 59, 22, 29, 16 },
			{ -32, 46, 11, 40, 7 },
		},
	}
	local hierarchy = {
		{ "LowerTorso", "HumanoidRootPart", "Root" },
		{ "UpperTorso", "LowerTorso", "Waist" },
		{ "Head", "UpperTorso", "Neck" },
		{ "RightUpperArm", "UpperTorso", "RightShoulder" },
		{ "RightLowerArm", "RightUpperArm", "RightElbow" },
		{ "RightHand", "RightLowerArm", "RightWrist" },
		{ "LeftUpperArm", "UpperTorso", "LeftShoulder" },
		{ "LeftLowerArm", "LeftUpperArm", "LeftElbow" },
		{ "LeftHand", "LeftLowerArm", "LeftWrist" },
		{ "RightUpperLeg", "LowerTorso", "RightHip" },
		{ "RightLowerLeg", "RightUpperLeg", "RightKnee" },
		{ "RightFoot", "RightLowerLeg", "RightAnkle" },
		{ "LeftUpperLeg", "LowerTorso", "LeftHip" },
		{ "LeftLowerLeg", "LeftUpperLeg", "LeftKnee" },
		{ "LeftFoot", "LeftLowerLeg", "LeftAnkle" },
	}

	local function frame(sequence, time, label, joints, yaw, bank, ...)
		local key = make("Keyframe")
		key.Name = label
		key.Time = time
		key.Parent = sequence
		for _, markerName in { ... } do
			local marker = make("KeyframeMarker")
			marker.Name = markerName
			marker.Parent = key
		end
		local root = make("Pose")
		root.Name = "HumanoidRootPart"
		root.Weight = 0
		root.Parent = key
		local nodes = { HumanoidRootPart = root }
		for _, link in hierarchy do
			local bodyPart, parentPart, joint = table.unpack(link)
			local pose = make("Pose")
			local angles = joints[joint] or { 0, 0, 0 }
			pose.Name = bodyPart
			pose:SetAttribute("Joint", joint)
			if joints.transforms then
				pose.CFrame = joints.transforms[joint]
				pose.Weight = 1
			elseif joint == "Root" then
				pose.CFrame = cframe.Angles(0, math.rad(yaw), 0) * cframe.Angles(0, 0, math.rad(bank))
			elseif angles[1] ~= 0 or angles[2] ~= 0 or angles[3] ~= 0 then
				pose.CFrame = cframe.Angles(math.rad(angles[1]), math.rad(angles[2]), math.rad(angles[3]))
			end
			pose.Parent = nodes[parentPart]
			nodes[bodyPart] = pose
		end
	end


	-- Stance coordinates are relative to the nominal R15 rig (+X right, -Z forward).
	-- Each foot is { x, ankle lift above its planted height, z, toe yaw, heel pitch }.
	local leftGuard = { -0.60, 0, -0.40, 6, 0 }
	local rightGuard = { 0.59, 0, 0.34, -16, 0 }
	local leftReach = { -0.68, 0, -0.81, 5, 0 }
	local rightPush = { 0.61, 0.04, 0.42, -16, -24 }
	local leftWide = { -0.82, 0, -0.57, 14, 0 }
	local rightWide = { 0.76, 0, 0.49, -30, 0 }

	-- Beats specify pelvis drop/yaw, waist pitch/yaw/bank, then the rear fist and shaft aim.
	-- The last two columns locate the left and right feet. Reusing a foot target holds its plant.
	local guard = { { 0.13, -8, -4, -10, 0 }, { 0.36, -0.20, -0.51, 22, 23 }, leftGuard, rightGuard }
	local shortLoad = { { 0.16, -10, 1, -17, -3 }, { 0.46, -0.29, -0.26, 26, 7 }, leftGuard, rightGuard }
	local shortDrive = { { 0.17, -4, -7, -4, 2 }, { 0.35, -0.18, -0.61, 17, 3 }, leftGuard, rightGuard }
	local shortHit = { { 0.18, 3, -11, 6, 3 }, { 0.28, -0.12, -0.91, 13, 1 }, leftGuard, rightGuard }
	local shortCatch = { { 0.15, -3, -6, -6, 1 }, { 0.36, -0.21, -0.59, 22, 14 }, leftGuard, rightGuard }

	local loaded = { { 0.24, -16, 3, -21, -5 }, { 0.43, -0.33, -0.20, 33, 11 }, leftGuard, rightGuard }
	local reach = { { 0.25, -9, -9, -13, -1 }, { 0.38, -0.29, -0.57, 22, 0 }, { -0.64, 0.20, -0.63, 6, 8 }, rightGuard }
	local brace = { { 0.35, 2, -16, 0, 4 }, { 0.32, -0.24, -0.88, 16, -2 }, leftReach, rightPush }
	local deepHit = { { 0.43, 9, -24, 5, 6 }, { 0.29, -0.24, -1.01, 12, -1 }, leftReach, rightPush }
	local deepHold = { { 0.39, 5, -17, -2, 4 }, { 0.35, -0.30, -0.76, 18, 4 }, leftReach, rightPush }
	local gather = { { 0.25, -4, -8, -8, 2 }, { 0.39, -0.26, -0.48, 23, 16 }, { -0.62, 0.17, -0.61, 6, 0 }, rightGuard }
	local doubleCheck = { { 0.22, 1, -10, 3, 3 }, { 0.34, -0.20, -0.84, 15, 2 }, leftGuard, rightGuard }
	local rechamber = { { 0.25, -10, -2, -13, -3 }, { 0.46, -0.29, -0.33, 24, 5 }, leftGuard, rightGuard }

	-- Q coils lower than the combo lunge, then advances from the rear foot through a separate lead-foot catch.
	local qCoil = { { 0.33, -22, 6, -16, -7 }, { 0.47, -0.40, -0.22, 25, 16 }, leftGuard, rightWide }
	local qPush = { { 0.36, -12, -13, -8, -2 }, { 0.41, -0.37, -0.57, 19, 3 }, { -0.67, 0.21, -0.67, 8, 8 }, rightWide }
	local qHit = { { 0.45, 12, -23, 7, 7 }, { 0.29, -0.28, -1.02, 10, 2 }, leftReach, rightPush }
	local qHold = { { 0.44, 8, -17, 2, 5 }, { 0.35, -0.28, -0.81, 15, 9 }, leftReach, rightPush }

	-- E opens off the rear leg, passes through the center, then brakes on the wide lead foot.
	local sweepLoad = { { 0.27, -25, -2, -33, -6 }, { 0.53, -0.19, -0.34, -59, 9 }, leftGuard, rightWide }
	local sweepPass = { { 0.28, -12, -7, -21, -4 }, { 0.44, -0.17, -0.54, -32, 3 }, { -0.73, 0.17, -0.51, 17, 0 }, rightWide }
	local sweepAcross = { { 0.30, 2, -9, 8, 2 }, { 0.29, -0.17, -0.72, 26, 1 }, leftWide, rightWide }
	local sweepHit = { { 0.34, 22, -9, 27, 8 }, { -0.03, -0.13, -0.66, 82, 5 }, leftWide, { 0.76, 0.04, 0.49, -22, -14 } }
	local sweepBrake = { { 0.29, 24, -5, 30, 8 }, { -0.08, -0.20, -0.58, 97, 13 }, leftWide, { 0.72, 0.09, 0.46, -15, -14 } }
	local sweepCatch = { { 0.21, 4, -4, 2, 2 }, { 0.28, -0.20, -0.53, 38, 21 }, { -0.70, 0.15, -0.47, 10, 0 }, rightGuard }

	local liftLoad = { { 0.22, -10, -2, -12, -3 }, { 0.41, 0.54, -0.27, 18, 44 }, leftGuard, rightGuard }
	local highLoad = { { 0.22, -13, 5, -11, -4 }, { 0.32, 0.88, -0.22, 19, 61 }, leftGuard, rightGuard }
	local highPass = { { 0.24, -8, 2, -6, -2 }, { 0.31, 1.20, -0.40, 13, 36 }, { -0.61, 0.14, -0.56, 6, 5 }, rightGuard }
	local highHit = { { 0.41, 5, -25, 7, 6 }, { 0.30, -0.41, -0.80, 14, -28 }, leftReach, rightGuard }
	local highHold = { { 0.39, 4, -21, 3, 4 }, { 0.35, -0.38, -0.70, 17, -16 }, leftReach, rightGuard }
	local riseLoad = { { 0.32, -13, -15, -19, -5 }, { 0.41, -0.52, -0.43, 26, -30 }, leftGuard, rightWide }
	local risePass = { { 0.32, -8, -10, -6, -2 }, { 0.39, -0.36, -0.57, 22, -8 }, leftWide, rightWide }
	local riseHit = { { 0.22, 12, 4, 15, 5 }, { 0.31, 0.70, -0.49, 39, 43 }, leftWide, rightPush }

	-- F lowers the shoulder behind the shaft, passes the rear foot under the body, and catches forward.
	local dashLoad = { { 0.24, -14, -12, -8, -6 }, { 0.46, -0.02, -0.42, 48, 13 }, leftGuard, rightWide }
	local dashPush = { { 0.32, -20, -23, -8, -12 }, { 0.47, -0.16, -0.48, 54, 6 }, { -0.65, 0.20, -0.62, 7, 7 }, rightWide }
	local dashTuck = { { 0.40, -8, -24, -12, -11 }, { 0.40, -0.28, -0.50, 59, 10 }, leftReach, { 0.56, 0.36, -0.17, -4, 9 } }
	local dashLand = { { 0.34, 10, -13, 4, 6 }, { 0.31, -0.19, -0.61, 38, 13 }, { -0.65, 0.23, -0.30, 8, 5 }, { 0.58, 0, -0.52, -5, 0 } }
	local dashCatch = { { 0.23, 1, -5, -3, 3 }, { 0.37, -0.21, -0.53, 28, 19 }, leftGuard, { 0.58, 0.15, -0.07, -9, 0 } }

	local rearPlant = { 0.64, 0, 0.79, -16, 0 }
	local retreatLoad = { { 0.23, -8, -9, -14, 2 }, { 0.44, -0.21, -0.44, 30, 11 }, leftGuard, { 0.62, 0.20, 0.57, -16, 12 } }
	local retreatPass = { { 0.32, -5, 3, -15, -5 }, { 0.44, -0.23, -0.34, 34, 9 }, leftGuard, rearPlant }
	local retreatHit = { { 0.37, -10, 8, -4, -8 }, { 0.35, -0.14, -0.73, 18, 6 }, { -0.59, 0.19, -0.17, 5, 14 }, rearPlant }
	local retreatHold = { { 0.31, -11, 4, -8, -5 }, { 0.38, -0.20, -0.61, 24, 14 }, { -0.59, 0, -0.17, 6, 0 }, rearPlant }
	local retreatCatch = { { 0.22, -9, -1, -9, -2 }, { 0.39, -0.24, -0.52, 24, 21 }, { -0.58, 0.12, -0.31, 6, 0 }, rightGuard }

	local thrust = { loaded, reach, brace, deepHold, gather }
	local overhead = { highLoad, highPass, highHit, highHold, gather }
	local sweep = { sweepLoad, sweepPass, sweepHit, sweepBrake, sweepCatch, through = sweepAcross }
	local rise = { riseLoad, risePass, riseHit, shortCatch, sweepCatch, through = sweepAcross }
	local spearChoreography = {
		QuickThrust = { shortLoad, shortDrive, shortHit, shortCatch, guard },
		DoubleThrust = { shortLoad, shortDrive, brace, shortCatch, gather, first = doubleCheck, chamber = rechamber },
		LungeFinish = { loaded, reach, deepHit, deepHold, gather },
		SkillQ = { qCoil, qPush, qHit, qHold, gather },
		SkillE = sweep,
		DashF = { dashLoad, dashPush, dashTuck, dashLand, dashCatch },
		BackstepCut = { retreatLoad, retreatPass, retreatHit, retreatHold, retreatCatch },
		PiercingLunge = thrust,
		DashSlash = { loaded, qPush, brace, deepHold, gather },
		BlinkStrike = { shortLoad, dashPush, shortHit, shortCatch, guard },
		OverheadSlam = overhead,
		DropFinisher = { highLoad, highPass, highHit, deepHold, gather },
		HeavyCleave = overhead,
		FinisherHold = overhead,
		PivotCut = { sweepLoad, sweepPass, sweepAcross, sweepHit, sweepCatch },
		FastToHeavy = { liftLoad, highPass, highHit, highHold, gather },
		TwinCut = { sweepLoad, sweepPass, shortHit, shortCatch, guard },
		Flurry = { shortLoad, shortDrive, brace, shortCatch, gather, through = rechamber },
		SpinSlash = sweep,
		SpinningFinisher = sweep,
		Launcher = rise,
		RisingVortex = rise,
	}

	local function vec(x, y, z)
		return cframe.new(x, y, z).Position
	end

	local function rotation(pitch, yaw, roll)
		return cframe.Angles(math.rad(pitch), math.rad(yaw), math.rad(roll))
	end

	local shoulderX, shoulderY = 0.70, 0.43
	local upperArm, lowerArm = 0.71, 0.65
	local wristOffset = vec(0, 0.20, 0)
	local origin = vec(0, 0, 0)

	-- Limit the shaft as a unit so the guide hand never has to break away to reach its grip.
	local function reachableGrip(target, rightCenter, leftCenter)
		local middle = (rightCenter + leftCenter) * 0.5
		local offset = target - middle
		if offset.Magnitude < 0.001 then return target end
		local direction = offset.Unit
		local radius = upperArm + lowerArm - 0.06
		local function reach(center)
			local fromCenter = middle - center
			local along = fromCenter:Dot(direction)
			return -along + math.sqrt(radius ^ 2 - fromCenter:Dot(fromCenter) + along ^ 2)
		end
		return middle + direction * math.min(offset.Magnitude, reach(rightCenter), reach(leftCenter))
	end

	-- Bake both segments around a bend plane so the ankle/palm can stay at its authored target.
	-- Segment lengths and joint origins describe a nominal block R15; transforms stay local to the joints.
	local function limb(joint, target, pole, upperLength, lowerLength, bendSign)
		local offset = target - joint
		local aim = offset.Unit
		local length = math.clamp(offset.Magnitude, math.abs(upperLength - lowerLength) + 0.001, upperLength + lowerLength - 0.001)
		local bend = (pole - aim * pole:Dot(aim)).Unit
		local along = (upperLength ^ 2 - lowerLength ^ 2 + length ^ 2) / (2 * length)
		local bendPoint = aim * along + bend * math.sqrt(math.max(0, upperLength ^ 2 - along ^ 2))
		local axis = aim:Cross(bend) * bendSign
		local upper = cframe.fromMatrix(origin, axis, -bendPoint.Unit)
		local lower = cframe.fromMatrix(origin, axis, -(aim * length - bendPoint).Unit)
		return upper, upper:Inverse() * lower, lower:Inverse()
	end

	local function spearJoints(beat)
		local body, shaft, leftFoot, rightFoot = table.unpack(beat)
		local drop, pelvisYaw, pitch, chestYaw, bank = table.unpack(body)
		-- The Root motor only settles the hips vertically for knee flexion; locomotion owns travel.
		local pelvis = cframe.new(0, -drop, 0) * rotation(0, pelvisYaw, 0)
		local waist = rotation(pitch, chestYaw, bank)
		local chest = pelvis * cframe.new(0, 0.52, 0) * waist
		local transforms = {
			Root = pelvis,
			Waist = waist,
			Neck = rotation(-pitch * 0.7, -(pelvisYaw + chestYaw) * 0.65, -bank * 0.7),
		}

		local x, y, z, yaw, elevation = table.unpack(shaft)
		local aim = rotation(0, yaw, 0) * rotation(elevation, 0, 0)
		-- The spear weld tips the model's +Y shaft forward by 75 degrees from the right hand.
		local rightPalm = aim * rotation(-15, 0, 0)
		local leftPalm = rightPalm * rotation(0, 0, -18)
		local spacing = aim.LookVector * 0.78
		local rightWristOffset = rightPalm:VectorToWorldSpace(wristOffset)
		local leftWristOffset = leftPalm:VectorToWorldSpace(wristOffset) + spacing
		local rearGrip = reachableGrip(
			vec(x, y, z),
			chest:PointToWorldSpace(vec(shoulderX, shoulderY, 0)) - rightWristOffset,
			chest:PointToWorldSpace(vec(-shoulderX, shoulderY, 0)) - leftWristOffset
		)
		for _, side in { "Left", "Right" } do
			local left = side == "Left"
			local sign = left and -1 or 1
			local foot = left and leftFoot or rightFoot
			local footX, lift, footZ, toe, heel = table.unpack(foot)
			local footRotation = rotation(0, toe, 0) * rotation(heel, 0, 0)
			local ankle = vec(footX, -2.02 + lift, footZ)
			transforms[side .. "Hip"], transforms[side .. "Knee"], transforms[side .. "Ankle"] =
				limb(vec(sign * 0.38, 0, 0), pelvis:PointToObjectSpace(ankle), vec(sign * 0.20, 0, -1), 1.02, 0.98, 1)
			transforms[side .. "Ankle"] *= pelvis.Rotation:Inverse() * footRotation

			local palm = left and leftPalm or rightPalm
			local wrist = rearGrip + (left and leftWristOffset or rightWristOffset)
			transforms[side .. "Shoulder"], transforms[side .. "Elbow"], transforms[side .. "Wrist"] =
				limb(
					vec(sign * shoulderX, shoulderY, 0), chest:PointToObjectSpace(wrist),
					vec(sign * 0.78, -0.75, 0.42), upperArm, lowerArm, -1
				)
			transforms[side .. "Wrist"] *= chest.Rotation:Inverse() * palm
		end
		return { transforms = transforms }
	end

	local function blendBeat(before, after, alpha)
		local beat = {}
		for column, start in before do
			local target = after[column]
			local values = {}
			for index, value in start do
				values[index] = value + (target[index] - value) * alpha
			end
			if column >= 3 and start[2] == 0 and target[2] == 0 then
				local travel = math.sqrt((start[1] - target[1]) ^ 2 + (start[3] - target[3]) ^ 2)
				values[2] = math.sin(math.pi * alpha) * math.min(0.16, travel * 0.35)
			end
			beat[column] = values
		end
		return beat
	end

	local function createSpear(parent, name, hold, duration, attackPass, attackContact, hasThrough)
		local clip = make("KeyframeSequence")
		clip.Name = name
		clip.Priority = enum.AnimationPriority.Action2
		clip.Parent = parent
		local beats = spearChoreography[name]
		local previousTime, previousBeat = 0, guard
		local function pose(at, label, beat, ...)
			local time = duration * at
			-- Re-solve the plants between storytelling keys before Animator interpolates the local poses.
			local span = time - previousTime
			local steps = math.ceil(span * 24)
			for index = 1, steps - 1 do
				local alpha = index / steps
				local between = blendBeat(previousBeat, beat, alpha)
				frame(clip, previousTime + span * alpha, "Between", spearJoints(between), nil, nil)
			end
			frame(clip, time, label, spearJoints(beat), nil, nil, ...)
			previousTime, previousBeat = time, beat
		end
		pose(0, "Start", guard)
		pose(attackPass * 0.65, "Load", beats[1], "Charge")
		pose(attackPass, "Pass", beats[2], "Swing", "VFX")
		local interval = attackContact - attackPass
		if hasThrough then
			pose((attackPass + attackContact) * 0.5, "Through", beats.through)
		end
		if beats.first then
			pose(attackPass + interval * 0.32, "FirstExtension", beats.first, "TrailPause")
			pose(attackPass + interval * 0.61, "Rechamber", beats.chamber, "TrailResume")
		end
		pose(attackContact, "Contact", beats[3], "Hit")
		pose(attackContact + 0.08 + hold, "Hold", beats[4], "Recover")
		pose(0.91, "CatchStance", beats[5])
		pose(1, "Rest", guard)
	end

	local function create(parent, name, move, class, style)
		local loadYaw, contactYaw, loadArm, contactArm, pitch, stride, hold, duration = table.unpack(move)
		if class == "spear" and name == "SkillE" then duration = shapes.PivotCut[8] end
		local fullSpin = (math.abs(contactYaw) > 180 and name ~= "SkillQ") or style == "SpinSlash"
		local attackPass = hold >= 0.05 and 0.39 or 0.27
		local attackContact = hold >= 0.05 and 0.62 or 0.48
		if name == "SkillQ" or name == "SkillE" then
			attackPass, attackContact = 0.40, 0.59
		elseif name == "DashF" then
			attackPass, attackContact = 0.16, 0.29
		end
		if class == "spear" then
			createSpear(parent, name, hold, duration, attackPass, attackContact, fullSpin or style == "Flurry")
			return
		end
		local returnYaw = fullSpin and 360 or 0
		local right, left, turn, brace, travel = table.unpack(grips[class])
		local function stance(beat, lean, twist, arm, guard)
			local front, frontKnee, rear, rearKnee, bank = table.unpack(footwork[class][beat])
			if fullSpin then
				-- Load one leg, cross onto the other during the turn, then plant into the follow-through.
				if beat == 2 then front, rear, frontKnee, rearKnee = rear, front, rearKnee + 16, frontKnee end
				bank += beat == 2 and -8 or 4
			elseif style == "BackstepCut" then
				front, rear, bank = rear, front, -bank
			elseif style == "RisingVortex" or style == "Launcher" then
				frontKnee += beat == 1 and 14 or -8
				rearKnee -= beat == 1 and 0 or 10
			elseif style == "DropFinisher" or style == "OverheadSlam" then
				frontKnee += beat >= 3 and 17 or 0
				rearKnee += beat >= 3 and 13 or 0
			end
			local step = 0.66 + math.abs(stride) * travel * 0.47
			local leadLeft = class == "scythe"
			local joints = {
				Waist = { lean, twist * 0.32, -bank * 0.65 },
				Neck = { -lean * 0.42, -twist * 0.18, 0 },
				RightShoulder = { -arm * 0.78, twist * 0.21, 28 + right },
				RightElbow = { 29 + guard, 0, -11 },
				RightWrist = { -guard * 0.30, twist * 0.18, -19 + right },
				LeftShoulder = { -arm * brace * 0.77, -twist * 0.18, -22 - left },
				LeftElbow = { 32 + guard * brace, 0, 10 },
				LeftWrist = { -guard * 0.26, -twist * 0.13, 14 },
				RightHip = { (leadLeft and rear or front) * step, fullSpin and 14 or 5, 6 },
				LeftHip = { (leadLeft and front or rear) * step, fullSpin and -14 or -7, -6 },
				RightKnee = { -(leadLeft and rearKnee or frontKnee) * step, 0, 0 },
				LeftKnee = { -(leadLeft and frontKnee or rearKnee) * step, 0, 0 },
				RightAnkle = { (leadLeft and rearKnee or frontKnee) * (beat == 2 and 0.52 or 0.26), 0, -bank * 0.30 },
				LeftAnkle = { (leadLeft and frontKnee or rearKnee) * (beat == 2 and 0.45 or 0.26), 0, -bank * 0.30 },
			}
			if style == "TwinCut" or style == "Flurry" then
				-- Asymmetric cross: the offhand starts tucked, then crosses the leading blade.
				joints.LeftShoulder = { -arm * 0.46 + guard, -twist * 0.55, -29 - left }
				joints.RightWrist = { -guard * 0.2, twist * 0.28, 12 + right }
			end
			if class == "scythe" then
				-- Both arms describe the shaft's sweep. The rear elbow folds during the pull on E.
				joints.RightElbow = { beat == 4 and 62 or 22 + guard, 0, -13 }
				joints.LeftShoulder = { -arm * 0.59, 24 - twist * 0.25, -36 }
				joints.LeftWrist = { -guard * 0.38, 23, 15 }
			elseif class == "daggers" and style == "Flurry" and beat == 2 then
				joints.RightShoulder = { 42, -31, 50 }
				joints.LeftShoulder = { -arm * 0.91, 28, -18 }
				joints.LeftElbow = { 18, 0, 6 }
			end
			return joints, bank
		end
		local clip = make("KeyframeSequence")
		clip.Name = name
		clip.Priority = enum.AnimationPriority.Action2
		clip.Parent = parent
		local function pose(at, label, stage, yaw, lean, twist, arm, guard, ...)
			local joints, bank = stance(stage, lean, twist, arm, guard)
			frame(clip, duration * at, label, joints, yaw, bank, ...)
		end
		frame(clip, 0, "Start", {}, 0, 0)
		pose(attackPass * 0.65, "Load", 1, loadYaw * 0.30, -pitch * 0.52, loadYaw * turn, loadArm, 23, "Charge")
		pose(attackPass, "Pass", 2, fullSpin and 68 or loadYaw * 0.10, pitch * 0.41, loadYaw * 0.36, loadArm * 0.91, 13, "Swing", "VFX")
		if fullSpin or style == "Flurry" then
			local mid = (attackPass + attackContact) * 0.5
			pose(mid, "Through", fullSpin and 1 or 2, fullSpin and 169 or 15, pitch * 0.65, -18, contactArm * 0.74, 4)
		end
		pose(attackContact, "Contact", 3, fullSpin and 266 or contactYaw * 0.36, pitch, (fullSpin and -38 or contactYaw) * turn, contactArm, 1, "Hit")
		pose(attackContact + 0.08 + hold, "Hold", 4, fullSpin and 355 or contactYaw * 0.29, pitch * 0.75, (fullSpin and 30 or contactYaw * 0.81) * turn, contactArm * 0.9, 8, "Recover")
		frame(clip, duration, "Rest", {}, returnYaw, 0)
	end

	local order = {}
	for name in shapes do table.insert(order, name) end
	table.sort(order)
	for _, class in { "sword", "daggers", "spear", "scythe" } do
		local clips = make("Folder")
		clips.Name = class
		clips.Parent = library
		for _, name in order do
			create(clips, name, shapes[name], class, name)
		end
		if class == "spear" then
			create(clips, "QuickThrust", { -14, 5, -58, -90, 12, 0.27, 0.02, 0.41 }, class, "PiercingLunge")
			create(clips, "DoubleThrust", { -19, 8, -51, -96, 17, 0.42, 0.02, 0.43 }, class, "PiercingLunge")
			create(clips, "LungeFinish", { -35, 14, -43, -108, 31, 1, 0.065, 0.65 }, class, "PiercingLunge")
		end
		local q, e = table.unpack(skillShapes[class])
		create(clips, "SkillQ", shapes[q], class, q)
		create(clips, "SkillE", shapes[e], class, e)
		create(clips, "DashF", { -18, 14, -52, -75, 35, 0.48, 0.02, 0.40 }, class, "DashF")
	end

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
