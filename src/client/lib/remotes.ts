// Client side of networking. The server creates all RemoteEvents; the client only waits for them.
import { ReplicatedStorage } from "@rbxts/services";
import { REMOTES_FOLDER_NAME } from "shared/lib/remote-names";

/** How long to wait for the server to create its remotes before giving up with a warning. */
const REMOTE_WAIT_SECONDS = 15;

function findRemote(name: string): Instance | undefined {
	const folder = ReplicatedStorage.WaitForChild(REMOTES_FOLDER_NAME, REMOTE_WAIT_SECONDS);
	const remote = folder?.WaitForChild(name, REMOTE_WAIT_SECONDS);
	if (remote === undefined) {
		warn(`Remote "${name}" never appeared: the server did not start its networking.`);
	}
	return remote;
}

function getRemote(name: string): RemoteEvent | undefined {
	const remote = findRemote(name);
	return remote?.IsA("RemoteEvent") === true ? remote : undefined;
}

/** Sends an intent to the server. The server validates everything; the client never decides outcomes. */
export function sendToServer(name: string, ...args: Array<unknown>): void {
	task.spawn(() => getRemote(name)?.FireServer(...args));
}

/** Listens for visual-only messages from the server (an UnreliableRemoteEvent: some may never arrive). */
export function onServerUnreliable(name: string, callback: (...args: Array<unknown>) => void): void {
	task.spawn(() => {
		const remote = findRemote(name);
		if (remote?.IsA("UnreliableRemoteEvent") === true) {
			remote.OnClientEvent.Connect(callback);
		}
	});
}

/** Listens for messages from the server. */
export function onServerMessage(name: string, callback: (...args: Array<unknown>) => void): void {
	task.spawn(() => {
		getRemote(name)?.OnClientEvent.Connect(callback);
	});
}
