import { AsyncLocalStorage } from "async_hooks";

export type ActorRole = "admin" | "viewer";

export type Actor = {
  actor: string;
  role: ActorRole;
  writer: boolean;
};

const storage = new AsyncLocalStorage<Actor>();

export function currentActor(): Actor {
  return storage.getStore() ?? { actor: "system", role: "viewer", writer: false };
}

export function runWithActor<T>(actor: Actor, work: () => T): T {
  return storage.run(actor, work);
}
