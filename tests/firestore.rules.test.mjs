import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, describe, it } from "node:test";

const require = createRequire(import.meta.url);
const { assertFails, assertSucceeds, initializeTestEnvironment } = require("@firebase/rules-unit-testing");
const {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} = require("firebase/firestore");

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error("Lance les tests avec npm run test:rules (émulateur requis).");
}

let testEnv;
const contexts = new Map();

function db(uid) {
  if (!contexts.has(uid)) contexts.set(uid, testEnv.authenticatedContext(uid));
  return contexts.get(uid).firestore();
}

function anon() {
  return testEnv.unauthenticatedContext().firestore();
}

async function seedProfile(uid, displayName) {
  await assertSucceeds(
    setDoc(doc(db(uid), "profiles", uid), {
      displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
}

async function seedDish(uid, dishId, displayName, extra = {}) {
  await assertSucceeds(
    setDoc(doc(db(uid), "dishes", dishId), {
      name: "Buche",
      description: "",
      category: "dessert",
      authorId: uid,
      authorName: displayName,
      createdAt: serverTimestamp(),
      yesCount: 0,
      noCount: 0,
      voteCount: 0,
      hasReceivedVote: false,
      ...extra,
    }),
  );
}

async function castVote(uid, voterName, dishId, choice) {
  const database = db(uid);
  const dishRef = doc(database, "dishes", dishId);
  const voteRef = doc(database, "votes", `${dishId}_${uid}`);
  await runTransaction(database, async (transaction) => {
    const dishSnap = await transaction.get(dishRef);
    const voteSnap = await transaction.get(voteRef);
    const dish = dishSnap.data();
    let yesCount = dish.yesCount;
    let noCount = dish.noCount;
    let voteCount = dish.voteCount;
    const previous = voteSnap.exists() ? voteSnap.data().choice : null;
    const payload = {
      dishId,
      voterId: uid,
      choice,
      voterName,
      updatedAt: serverTimestamp(),
    };
    if (previous === choice) {
      transaction.set(voteRef, payload);
      return;
    }
    if (previous == null) {
      voteCount += 1;
      if (choice === "yes") yesCount += 1;
      else noCount += 1;
    } else if (previous === "yes") {
      yesCount -= 1;
      noCount += 1;
    } else {
      noCount -= 1;
      yesCount += 1;
    }
    transaction.set(voteRef, payload);
    transaction.update(dishRef, {
      yesCount,
      noCount,
      voteCount,
      hasReceivedVote: true,
    });
  });
}

describe("règles du réveillon", { concurrency: false }, () => {
  before(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: "demo-repas-noel",
      firestore: {
        rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"),
      },
    });
  });

  after(async () => {
    await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  it("refuse la lecture publique des trois collections", async () => {
    await assertFails(getDocs(collection(anon(), "dishes")));
    await assertFails(getDocs(collection(anon(), "votes")));
    await assertFails(getDocs(collection(anon(), "profiles")));
    await assertFails(getDoc(doc(anon(), "dishes", "buche01")));
  });

  it("laisse un invité authentifié lire les collections utilisées par l’app", async () => {
    await seedProfile("alice", "Alice");
    await assertSucceeds(getDocs(collection(db("alice"), "dishes")));
    await assertSucceeds(getDocs(collection(db("alice"), "votes")));
    await assertSucceeds(getDocs(collection(db("alice"), "profiles")));
  });

  it("n’accepte un profil que pour soi, sans e-mail", async () => {
    await assertFails(
      setDoc(doc(anon(), "profiles", "alice"), {
        displayName: "Alice",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await seedProfile("alice", "Alice");
    await assertFails(
      setDoc(doc(db("bob"), "profiles", "alice"), {
        displayName: "Pirate",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db("alice"), "profiles", "alice"), {
        displayName: "   ",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    const snap = await getDoc(doc(db("alice"), "profiles", "alice"));
    await assertFails(
      setDoc(doc(db("alice"), "profiles", "alice"), {
        displayName: snap.data().displayName,
        createdAt: snap.data().createdAt,
        updatedAt: serverTimestamp(),
        email: "alice@example.com",
      }),
    );
    const visible = await getDoc(doc(db("bob"), "profiles", "alice"));
    assert.equal(visible.data().displayName, "Alice");
    assert.equal(visible.data().email, undefined);
  });

  it("crée un plat valide et refuse les usurpations", async () => {
    await seedProfile("alice", "Alice");
    await seedProfile("bob", "Bob");
    await seedDish("alice", "buche01", "Alice");
    await assertFails(
      setDoc(doc(db("bob"), "dishes", "vol01"), {
        name: "Vol",
        description: "",
        category: "plat",
        authorId: "alice",
        authorName: "Bob",
        createdAt: serverTimestamp(),
        yesCount: 0,
        noCount: 0,
        voteCount: 0,
        hasReceivedVote: false,
      }),
    );
    await assertFails(
      setDoc(doc(db("alice"), "dishes", "faux01"), {
        name: "Faux",
        description: "",
        category: "plat",
        authorId: "alice",
        authorName: "Bob",
        createdAt: serverTimestamp(),
        yesCount: 0,
        noCount: 0,
        voteCount: 0,
        hasReceivedVote: false,
      }),
    );
    await assertFails(
      setDoc(doc(db("alice"), "dishes", "pizza01"), {
        name: "Pizza",
        description: "",
        category: "pizza",
        authorId: "alice",
        authorName: "Alice",
        createdAt: serverTimestamp(),
        yesCount: 0,
        noCount: 0,
        voteCount: 0,
        hasReceivedVote: false,
      }),
    );
    await assertFails(
      setDoc(doc(db("alice"), "dishes", "deja01"), {
        name: "Deja",
        description: "",
        category: "plat",
        authorId: "alice",
        authorName: "Alice",
        createdAt: serverTimestamp(),
        yesCount: 2,
        noCount: 0,
        voteCount: 2,
        hasReceivedVote: true,
      }),
    );
    await assertFails(
      setDoc(doc(db("alice"), "dishes", "date01"), {
        name: "Vieux",
        description: "",
        category: "plat",
        authorId: "alice",
        authorName: "Alice",
        createdAt: new Date("2000-01-01T00:00:00.000Z"),
        yesCount: 0,
        noCount: 0,
        voteCount: 0,
        hasReceivedVote: false,
      }),
    );
    await assertFails(
      setDoc(doc(db("alice"), "dishes", "long01"), {
        name: "a".repeat(81),
        description: "",
        category: "plat",
        authorId: "alice",
        authorName: "Alice",
        createdAt: serverTimestamp(),
        yesCount: 0,
        noCount: 0,
        voteCount: 0,
        hasReceivedVote: false,
      }),
    );
    await assertFails(
      setDoc(doc(db("alice"), "dishes", "extra01"), {
        name: "Extra",
        description: "",
        category: "plat",
        authorId: "alice",
        authorName: "Alice",
        createdAt: serverTimestamp(),
        yesCount: 0,
        noCount: 0,
        voteCount: 0,
        hasReceivedVote: false,
        evil: true,
      }),
    );
  });

  it("laisse l’auteur modifier le texte, pas les autres, ni le propriétaire", async () => {
    await seedProfile("alice", "Alice");
    await seedProfile("bob", "Bob");
    await seedDish("alice", "buche01", "Alice");
    await assertSucceeds(
      updateDoc(doc(db("alice"), "dishes", "buche01"), {
        name: "Buche au beurre",
        description: "Beaucoup de beurre",
      }),
    );
    await assertFails(updateDoc(doc(db("bob"), "dishes", "buche01"), { name: "Sabotage" }));
    await assertFails(updateDoc(doc(db("alice"), "dishes", "buche01"), { authorId: "bob" }));
    await assertFails(updateDoc(doc(db("alice"), "dishes", "buche01"), { name: "x".repeat(5000) }));
    await assertFails(
      updateDoc(doc(db("alice"), "dishes", "buche01"), { createdAt: serverTimestamp() }),
    );
  });

  it("autorise la suppression tant que personne n’a voté", async () => {
    await seedProfile("alice", "Alice");
    await seedProfile("bob", "Bob");
    await seedDish("alice", "buche01", "Alice");
    await assertFails(deleteDoc(doc(db("bob"), "dishes", "buche01")));
    assert.equal((await getDoc(doc(db("alice"), "dishes", "buche01"))).exists(), true);
    await assertSucceeds(deleteDoc(doc(db("alice"), "dishes", "buche01")));
    assert.equal((await getDoc(doc(db("alice"), "dishes", "buche01"))).exists(), false);
  });

  it("compte les votes de plusieurs personnes et bloque ensuite la suppression", async () => {
    await seedProfile("alice", "Alice");
    await seedProfile("bob", "Bob");
    await seedDish("alice", "buche01", "Alice");
    await assertSucceeds(castVote("alice", "Alice", "buche01", "yes"));
    await assertSucceeds(castVote("bob", "Bob", "buche01", "yes"));
    const snap = await getDoc(doc(db("alice"), "dishes", "buche01"));
    assert.equal(snap.data().yesCount, 2);
    assert.equal(snap.data().noCount, 0);
    assert.equal(snap.data().voteCount, 2);
    assert.equal(snap.data().hasReceivedVote, true);
    await assertFails(deleteDoc(doc(db("alice"), "dishes", "buche01")));
    await assertSucceeds(updateDoc(doc(db("alice"), "dishes", "buche01"), { name: "Buche survivante" }));
    await assertFails(updateDoc(doc(db("alice"), "dishes", "buche01"), { hasReceivedVote: false, voteCount: 0, yesCount: 0, noCount: 0 }));
  });

  it("transfère un oui vers un non sans rouvrir la suppression", async () => {
    await seedProfile("alice", "Alice");
    await seedDish("alice", "buche01", "Alice");
    await assertSucceeds(castVote("alice", "Alice", "buche01", "yes"));
    await assertSucceeds(castVote("alice", "Alice", "buche01", "no"));
    const snap = await getDoc(doc(db("alice"), "dishes", "buche01"));
    assert.equal(snap.data().yesCount, 0);
    assert.equal(snap.data().noCount, 1);
    assert.equal(snap.data().voteCount, 1);
    await assertFails(deleteDoc(doc(db("alice"), "dishes", "buche01")));
    await assertFails(deleteDoc(doc(db("alice"), "votes", "buche01_alice")));
  });

  it("refuse un vote sans mise à jour honnête du plat", async () => {
    await seedProfile("alice", "Alice");
    await seedProfile("bob", "Bob");
    await seedDish("alice", "buche01", "Alice");
    await assertFails(
      setDoc(doc(db("bob"), "votes", "buche01_bob"), {
        dishId: "buche01",
        voterId: "bob",
        choice: "yes",
        voterName: "Bob",
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db("bob"), "votes", "buche01_alice"), {
        dishId: "buche01",
        voterId: "bob",
        choice: "yes",
        voterName: "Bob",
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(updateDoc(doc(db("bob"), "dishes", "buche01"), { yesCount: 5, voteCount: 5, hasReceivedVote: true }));
    await assertFails(
      setDoc(doc(db("bob"), "votes", "fantome_bob"), {
        dishId: "fantome",
        voterId: "bob",
        choice: "yes",
        voterName: "Bob",
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it("refuse les collections inconnues", async () => {
    await assertFails(setDoc(doc(db("alice"), "hackers", "x"), { a: 1 }));
  });

  it("met à jour le prénom du vote après un renommage, pas l’ancien", async () => {
    await seedProfile("alice", "Alice");
    await seedDish("alice", "buche01", "Alice");
    await assertSucceeds(castVote("alice", "Alice", "buche01", "yes"));
    await assertSucceeds(
      updateDoc(doc(db("alice"), "profiles", "alice"), {
        displayName: "Alicia",
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(castVote("alice", "Alice", "buche01", "yes"));
    await assertSucceeds(castVote("alice", "Alicia", "buche01", "yes"));
    const vote = await getDoc(doc(db("alice"), "votes", "buche01_alice"));
    assert.equal(vote.data().voterName, "Alicia");
    assert.equal(vote.data().choice, "yes");
    const dish = await getDoc(doc(db("alice"), "dishes", "buche01"));
    assert.equal(dish.data().yesCount, 1);
  });
});
