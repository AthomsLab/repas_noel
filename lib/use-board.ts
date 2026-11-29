"use client";

import type { GagKind } from "@/lib/gags";
import type { ActionResult, CategoryId, Dish, Vote, VoteChoice } from "@/lib/types";

import { useCallback, useEffect, useRef, useState } from "react";
import { disableNetwork, enableNetwork } from "firebase/firestore";
import { frenchError } from "@/lib/errors";
import { getFirebase } from "@/lib/firebase";
import {
  messageForDelete,
  messageForEdit,
  messageForNewDish,
  messageForSync,
  messageForVote,
} from "@/lib/gags";
import {
  castVote,
  createDish,
  deleteDish,
  fetchMealFromServer,
  subscribeMeal,
  updateDish,
} from "@/lib/meal";
import { cleanDescription, cleanDishName } from "@/lib/text";

export function useBoard(
  uid: string | null,
  displayName: string | null,
  onGag: (kind: GagKind, message: string) => void,
) {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [profiles, setProfiles] = useState<Map<string, string>>(() => new Map());
  const [loaded, setLoaded] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [pendingDishId, setPendingDishId] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0);
  const syncingRef = useRef(false);
  const lock = useRef(false);

  useEffect(() => {
    if (!uid) return;
    const services = getFirebase();
    if (!services) return;
    console.debug("[Plats]", { listen: true, generation });
    return subscribeMeal(
      services.db,
      (snapshot) => {
        setDishes(snapshot.dishes);
        setVotes(snapshot.votes);
        setProfiles(new Map(snapshot.profiles.map((profile) => [profile.id, profile.displayName])));
        setLoaded(true);
      },
      (error) => {
        console.debug("[Plats]", { error });
        if (syncingRef.current) return;
        setBanner(frenchError(error));
      },
    );
  }, [uid, generation]);

  const run = useCallback(async (dishId: string | null, task: () => Promise<void>): Promise<ActionResult> => {
    if (lock.current) {
      return { ok: false, message: "Doucement, le lutin n’a que deux mains." };
    }
    lock.current = true;
    setPendingDishId(dishId);
    try {
      await task();
      setBanner(null);
      return { ok: true };
    } catch (error) {
      console.debug("[Plats]", { error });
      const message =
        error instanceof Error && error.message === "missing-dish"
          ? "Ce plat a déjà filé."
          : frenchError(error);
      setBanner(message);
      return { ok: false, message };
    } finally {
      lock.current = false;
      setPendingDishId(null);
    }
  }, []);

  const addDish = useCallback(
    async (input: { name: string; description: string; category: CategoryId }): Promise<ActionResult> => {
      if (!uid || !displayName) return { ok: false, message: "Pas encore connecté." };
      const name = cleanDishName(input.name);
      if (!name) return { ok: false, message: "Il faut un nom de plat, 80 caractères max." };
      const description = cleanDescription(input.description);
      if (description === null) return { ok: false, message: "La description dépasse 200 caractères." };
      const services = getFirebase();
      if (!services) return { ok: false, message: "Firebase n’est pas configuré." };
      const result = await run(null, () =>
        createDish(services.db, {
          name,
          description,
          category: input.category,
          authorId: uid,
          authorName: displayName,
        }),
      );
      if (result.ok) onGag("santa", messageForNewDish(name));
      return result;
    },
    [uid, displayName, onGag, run],
  );

  const editDish = useCallback(
    async (
      dishId: string,
      input: { name: string; description: string; category: CategoryId },
    ): Promise<ActionResult> => {
      const name = cleanDishName(input.name);
      if (!name) return { ok: false, message: "Il faut un nom de plat, 80 caractères max." };
      const description = cleanDescription(input.description);
      if (description === null) return { ok: false, message: "La description dépasse 200 caractères." };
      const services = getFirebase();
      if (!services) return { ok: false, message: "Firebase n’est pas configuré." };
      const result = await run(dishId, () =>
        updateDish(services.db, dishId, { name, description, category: input.category }),
      );
      if (result.ok) onGag("burp", messageForEdit());
      return result;
    },
    [onGag, run],
  );

  const removeDish = useCallback(
    async (dishId: string): Promise<ActionResult> => {
      const dish = dishes.find((item) => item.id === dishId);
      const services = getFirebase();
      if (!services) return { ok: false, message: "Firebase n’est pas configuré." };
      const result = await run(dishId, () => deleteDish(services.db, dishId));
      if (result.ok) onGag("sprout", messageForDelete(dish?.name ?? "Le plat"));
      return result;
    },
    [dishes, onGag, run],
  );

  const vote = useCallback(
    async (dishId: string, choice: VoteChoice): Promise<ActionResult> => {
      if (!uid || !displayName) return { ok: false, message: "Pas encore connecté." };
      const dish = dishes.find((item) => item.id === dishId);
      const mine = votes.find((item) => item.dishId === dishId && item.voterId === uid);
      if (mine?.choice === choice) {
        onGag(
          choice === "yes" ? "elf" : "sprout",
          choice === "yes" ? "T’as déjà dit oui, goinfre." : "T’as déjà dit non, c’est noté dans le beurre.",
        );
        return { ok: true };
      }
      const services = getFirebase();
      if (!services) return { ok: false, message: "Firebase n’est pas configuré." };
      const result = await run(dishId, () => castVote(services.db, dishId, uid, displayName, choice));
      if (result.ok && dish) onGag(choice === "yes" ? "elf" : "sprout", messageForVote(choice, dish.name, dish.yesCount));
      return result;
    },
    [uid, displayName, dishes, votes, onGag, run],
  );

  const sync = useCallback(async (): Promise<ActionResult> => {
    const services = getFirebase();
    if (!services) return { ok: false, message: "Firebase n’est pas configuré." };
    syncingRef.current = true;
    setSyncing(true);
    console.debug("[Sync]", { step: "start" });
    try {
      await disableNetwork(services.db);
      await enableNetwork(services.db);
      const fresh = await fetchMealFromServer(services.db);
      setDishes(fresh.dishes);
      setVotes(fresh.votes);
      setProfiles(new Map(fresh.profiles.map((profile) => [profile.id, profile.displayName])));
      setLoaded(true);
      setGeneration((value) => value + 1);
      console.debug("[Sync]", {
        dishes: fresh.dishes.length,
        votes: fresh.votes.length,
        profiles: fresh.profiles.length,
      });
      setBanner(null);
      onGag("pop", messageForSync());
      return { ok: true };
    } catch (error) {
      console.debug("[Sync]", { error });
      const message = frenchError(error);
      setBanner(message);
      return { ok: false, message };
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [onGag]);

  return {
    dishes,
    votes,
    profiles,
    loaded,
    banner,
    syncing,
    pendingDishId,
    addDish,
    editDish,
    removeDish,
    vote,
    sync,
  };
}
