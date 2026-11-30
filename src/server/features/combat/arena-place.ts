// Where the arena is. The map author can build their own: a Part tagged "ArenaFloor" (its top is the floor, enemies
// stay inside its smaller side). Until then a grey-box platform is built high above and far from the map.
import { CollectionService, Workspace } from "@rbxts/services";
import { TAGS } from "shared/config/map-contract";

export interface ArenaPlace {
	/** The middle of the floor, on its surface. */
	readonly center: Vector3;
	/** Fighting happens inside this many studs from the middle. */
	readonly radius: number;
}

const PLACEHOLDER_CENTER = new Vector3(3_000, 600, 3_000);
const PLACEHOLDER_SIZE = 140;
const WALL_HEIGHT = 40;

let place: ArenaPlace | undefined;

function part(parent: Instance, name: string, size: Vector3, position: Vector3, color: Color3): Part {
	const created = new Instance("Part");
	created.Name = name;
	created.Size = size;
	created.Position = position;
	created.Color = color;
	created.Anchored = true;
	created.Material = Enum.Material.SmoothPlastic;
	created.TopSurface = Enum.SurfaceType.Smooth;
	created.BottomSurface = Enum.SurfaceType.Smooth;
	created.Parent = parent;
	return created;
}

function buildPlaceholder(): ArenaPlace {
	const model = new Instance("Model");
	model.Name = "ArenaPlaceholder";
	// The whole platform streams in at once: a player must never arrive before the floor does.
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic;
	const size = PLACEHOLDER_SIZE;
	const center = PLACEHOLDER_CENTER;
	part(model, "Floor", new Vector3(size, 4, size), center.sub(new Vector3(0, 2, 0)), Color3.fromRGB(34, 30, 70));
	const rim = Color3.fromRGB(176, 104, 255);
	for (const side of [-1, 1]) {
		for (const alongX of [true, false]) {
			const offset = side * (size / 2);
			const edge = alongX ? new Vector3(0, 0.6, offset) : new Vector3(offset, 0.6, 0);
			const edgeSize = alongX ? new Vector3(size, 1.2, 2) : new Vector3(2, 1.2, size);
			const neon = part(model, "Rim", edgeSize, center.add(edge), rim);
			neon.Material = Enum.Material.Neon;
			// Invisible walls: nobody falls off or leaves in the middle of a fight by accident.
			const wallSize = alongX ? new Vector3(size, WALL_HEIGHT, 1) : new Vector3(1, WALL_HEIGHT, size);
			const wall = part(model, "Wall", wallSize, center.add(edge).add(new Vector3(0, WALL_HEIGHT / 2, 0)), rim);
			wall.Transparency = 1;
		}
	}
	model.Parent = Workspace;
	return { center, radius: size / 2 - 4 };
}

/** The arena, built the first time somebody needs it. */
export function arenaPlace(): ArenaPlace {
	if (place !== undefined) {
		return place;
	}
	for (const instance of CollectionService.GetTagged(TAGS.ArenaFloor)) {
		if (instance.IsA("BasePart") && instance.IsDescendantOf(Workspace)) {
			place = {
				center: instance.Position.add(new Vector3(0, instance.Size.Y / 2, 0)),
				radius: math.min(instance.Size.X, instance.Size.Z) / 2 - 4,
			};
			return place;
		}
	}
	place = buildPlaceholder();
	return place;
}

/** True while a position is in the arena (with a margin for jumps and the walls). */
export function insideArena(position: Vector3, margin = 8): boolean {
	const { center, radius } = arenaPlace();
	const offset = position.sub(center);
	return (
		math.abs(offset.X) <= radius + margin &&
		math.abs(offset.Z) <= radius + margin &&
		offset.Y > -20 &&
		offset.Y < WALL_HEIGHT + 20
	);
}
