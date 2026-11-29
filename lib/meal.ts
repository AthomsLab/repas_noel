import type { DocumentData, Firestore, QuerySnapshot } from "firebase/firestore";
import type { CategoryId, Dish, Profile, Vote, VoteChoice } from "@/lib/types";

import { isCategoryId } from "@/lib/types";
import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

function millis(value: unknown): number {
  if (
    typeof value === "object" &&
    value !== null &&
    "toMillis" in value &&
    typeof value.toMillis === "function"
  ) {
    return value.toMillis();
  }
  return 0;
}

function asInt(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function mapDish(id: string, data: DocumentData): Dish | null {
  if (!isCategoryId(data.category) || typeof data.name !== "string" || typeof data.authorId !== "string") {
    return null;
  }
  const yesCount = asInt(data.yesCount);
  const noCount = asInt(data.noCount);
  const voteCount = asInt(data.voteCount);
  return {
    id,
    name: data.name,
    description: typeof data.description === "string" ? data.description : "",
    category: data.category,
    authorId: data.authorId,
    authorName: typeof data.authorName === "string" ? data.authorName : "Quelqu’un",
    createdAtMs: millis(data.createdAt),
    yesCount,
    noCount,
    voteCount,
    hasReceivedVote: data.hasReceivedVote === true || voteCount > 0,
  };
}

export function mapVote(id: string, data: DocumentData): Vote | null {
  if (data.choice !== "yes" && data.choice !== "no") return null;
  if (typeof data.dishId !== "string" || typeof data.voterId !== "string") return null;
  return {
    id,
    dishId: data.dishId,
    voterId: data.voterId,
    choice: data.choice,
    voterName: typeof data.voterName === "string" ? data.voterName : "Quelqu’un",
    updatedAtMs: millis(data.updatedAt),
  };
}

export function mapProfile(id: string, data: DocumentData): Profile | null {
  if (typeof data.displayName !== "string" || !data.displayName.trim()) return null;
  return { id, displayName: data.displayName };
}

function mapSnapshot<T>(snapshot: QuerySnapshot, map: (id: string, data: DocumentData) => T | null): T[] {
  const items: T[] = [];
  snapshot.forEach((item) => {
    const mapped = map(item.id, item.data());
    if (mapped) items.push(mapped);
  });
  return items;
}

export type MealSnapshot = {
  dishes: Dish[];
  votes: Vote[];
  profiles: Profile[];
};

export function subscribeMeal(
  db: Firestore,
  onData: (snapshot: MealSnapshot) => void,
  onError: (error: unknown) => void,
): () => void {
  let dishes: Dish[] = [];
  let votes: Vote[] = [];
  let profiles: Profile[] = [];
  const emit = () => onData({ dishes, votes, profiles });
  const unsubDishes = onSnapshot(
    collection(db, "dishes"),
    (snapshot) => {
      dishes = mapSnapshot(snapshot, mapDish);
      console.debug("[Plats]", { count: dishes.length });
      emit();
    },
    onError,
  );
  const unsubVotes = onSnapshot(
    collection(db, "votes"),
    (snapshot) => {
      votes = mapSnapshot(snapshot, mapVote);
      console.debug("[Vote]", { count: votes.length });
      emit();
    },
    onError,
  );
  const unsubProfiles = onSnapshot(
    collection(db, "profiles"),
    (snapshot) => {
      profiles = mapSnapshot(snapshot, mapProfile);
      console.debug("[Profil]", { count: profiles.length });
      emit();
    },
    onError,
  );
  return () => {
    unsubDishes();
    unsubVotes();
    unsubProfiles();
  };
}

export async function fetchMealFromServer(db: Firestore): Promise<MealSnapshot> {
  const [dishesSnap, votesSnap, profilesSnap] = await Promise.all([
    getDocsFromServer(collection(db, "dishes")),
    getDocsFromServer(collection(db, "votes")),
    getDocsFromServer(collection(db, "profiles")),
  ]);
  return {
    dishes: mapSnapshot(dishesSnap, mapDish),
    votes: mapSnapshot(votesSnap, mapVote),
    profiles: mapSnapshot(profilesSnap, mapProfile),
  };
}

export async function createProfile(db: Firestore, uid: string, displayName: string): Promise<void> {
  await setDoc(doc(db, "profiles", uid), {
    displayName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateProfile(db: Firestore, uid: string, displayName: string): Promise<void> {
  await updateDoc(doc(db, "profiles", uid), {
    displayName,
    updatedAt: serverTimestamp(),
  });
}

export async function createDish(
  db: Firestore,
  input: {
    name: string;
    description: string;
    category: CategoryId;
    authorId: string;
    authorName: string;
  },
): Promise<void> {
  const ref = doc(collection(db, "dishes"));
  console.debug("[Plats]", { action: "create", id: ref.id, category: input.category });
  await setDoc(ref, {
    name: input.name,
    description: input.description,
    category: input.category,
    authorId: input.authorId,
    authorName: input.authorName,
    createdAt: serverTimestamp(),
    yesCount: 0,
    noCount: 0,
    voteCount: 0,
    hasReceivedVote: false,
  });
}

export async function updateDish(
  db: Firestore,
  dishId: string,
  input: { name: string; description: string; category: CategoryId },
): Promise<void> {
  console.debug("[Plats]", { action: "update", dishId });
  await updateDoc(doc(db, "dishes", dishId), {
    name: input.name,
    description: input.description,
    category: input.category,
  });
}

export async function deleteDish(db: Firestore, dishId: string): Promise<void> {
  console.debug("[Plats]", { action: "delete", dishId });
  await deleteDoc(doc(db, "dishes", dishId));
}

export async function castVote(
  db: Firestore,
  dishId: string,
  voterId: string,
  voterName: string,
  choice: VoteChoice,
): Promise<void> {
  const dishRef = doc(db, "dishes", dishId);
  const voteRef = doc(db, "votes", `${dishId}_${voterId}`);
  console.debug("[Vote]", { dishId, choice, voterId });
  await runTransaction(db, async (transaction) => {
    const dishSnap = await transaction.get(dishRef);
    const voteSnap = await transaction.get(voteRef);
    if (!dishSnap.exists()) throw new Error("missing-dish");
    const dish = dishSnap.data();
    const previous = voteSnap.exists() ? voteSnap.data().choice : null;
    let yesCount = asInt(dish.yesCount);
    let noCount = asInt(dish.noCount);
    let voteCount = asInt(dish.voteCount);
    const votePayload = {
      dishId,
      voterId,
      choice,
      voterName,
      updatedAt: serverTimestamp(),
    };
    if (previous === choice) {
      transaction.set(voteRef, votePayload);
      return;
    }
    if (previous === null) {
      voteCount += 1;
      if (choice === "yes") yesCount += 1;
      else noCount += 1;
    } else if (previous === "yes" && choice === "no") {
      yesCount -= 1;
      noCount += 1;
    } else if (previous === "no" && choice === "yes") {
      noCount -= 1;
      yesCount += 1;
    } else {
      throw new Error("bad-vote");
    }
    transaction.set(voteRef, votePayload);
    transaction.update(dishRef, {
      yesCount,
      noCount,
      voteCount,
      hasReceivedVote: true,
    });
  });
}
