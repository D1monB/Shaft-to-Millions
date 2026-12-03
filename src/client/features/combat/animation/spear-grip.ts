import { HELD_WEAPON_NAME } from "shared/features/combat";

interface SupportGrip {
	readonly character: Model;
	readonly weapon: Instance;
	readonly control: IKControl;
	readonly target: Attachment;
	readonly pole: Attachment;
}

let support: SupportGrip | undefined;

export function updateSpearGrip(character: Model | undefined): void {
	if (
		support !== undefined &&
		support.character === character &&
		support.weapon.Parent === character &&
		support.control.Parent !== undefined
	)
		return;

	support?.control.Destroy();
	support?.target.Destroy();
	support?.pole.Destroy();
	support = undefined;
	if (character === undefined) return;

	const weapon = character.FindFirstChild(HELD_WEAPON_NAME);
	const shaft = weapon?.IsA("Model") ? weapon.PrimaryPart : undefined;
	const shoulder = character.FindFirstChild("LeftUpperArm");
	const hand = character.FindFirstChild("LeftHand");
	const torso = character.FindFirstChild("UpperTorso");
	const humanoid = character.FindFirstChildOfClass("Humanoid");
	if (
		weapon === undefined ||
		!shaft?.IsA("BasePart") ||
		!shoulder?.IsA("BasePart") ||
		!hand?.IsA("BasePart") ||
		!torso?.IsA("BasePart") ||
		humanoid?.RigType !== Enum.HumanoidRigType.R15 ||
		humanoid.FindFirstChildOfClass("Animator") === undefined
	)
		return;

	// +Y is the spear shaft's bladeward axis. A model can supply its own contact point.
	const authored = shaft.FindFirstChild("SupportGripAttachment");
	const target = new Instance("Attachment");
	target.Name = "SpearSupportTarget";
	target.Position = authored?.IsA("Attachment")
		? authored.Position
		: new Vector3(0, math.min(shaft.Size.Y * 0.25, torso.Size.X * 0.45), 0);
	target.Parent = shaft;
	const pole = new Instance("Attachment");
	pole.Name = "SpearElbowPole";
	pole.Position = new Vector3(-torso.Size.X, -torso.Size.Y * 0.5, 0.25);
	pole.Parent = torso;

	const control = new Instance("IKControl");
	control.Name = "SpearSupportHand";
	control.Type = Enum.IKControlType.Position;
	control.ChainRoot = shoulder;
	control.EndEffector = hand;
	const palm = hand.FindFirstChild("LeftGripAttachment");
	if (palm?.IsA("Attachment")) control.EndEffectorOffset = palm.CFrame;
	control.Target = target;
	control.Pole = pole;
	control.SmoothTime = 0.025;
	control.Parent = humanoid;
	support = { character, weapon, control, target, pole };
}

export function hasSpearSupport(character: Model): boolean {
	return support?.character === character && support.weapon.Parent === character;
}
