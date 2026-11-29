import type { VoteChoice } from "@/lib/types";

export type GagKind = "santa" | "elf" | "burp" | "sprout" | "pop";

function pick(messages: readonly string[]): string {
  return messages[Math.floor(Math.random() * messages.length)] ?? messages[0] ?? "";
}

export function messageForName(name: string): string {
  return pick([
    `${name}, c’est noté. Le renne a roté pour sceller le pacte.`,
    `OK ${name}. Tes crimes culinaires seront signés.`,
    `${name} entre dans la légende. Enfin, dans le tableur.`,
  ]);
}

export function messageForNewDish(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("boudin")) {
    return "Du boudin. La famille est officiellement sans filtre.";
  }
  if (lower.includes("huître") || lower.includes("huitre")) {
    return "Des huîtres. Le renne a déjà un avis, et il est sonore.";
  }
  if (lower.includes("chou")) {
    return "Des choux. Quelqu’un ici veut divorcer avant le dessert.";
  }
  if (lower.includes("foie")) {
    return "Le foie gras est posé. Les artères aussi, quelque part.";
  }
  if (lower.includes("saucis")) {
    return "Saucisse notée. Le lutin a rougi, et c’est pas le vin chaud.";
  }
  if (lower.includes("pizza")) {
    return "Pizza à Noël. T’es courageux, ou t’as perdu un pari.";
  }
  if (lower.includes("raclette")) {
    return "Raclette. On ouvre les fenêtres en janvier, pas avant.";
  }
  if (lower.includes("bûche") || lower.includes("buche")) {
    return "La bûche. Tout le monde dira « juste une petite part ».";
  }
  return pick([
    "Le Père Noël s’est baissé pour poser le plat. Oups, la hotte était en bas.",
    "C’est noté. Tatie Monique a été prévenue par pigeon voyageur.",
    "Plat ajouté. Le nutritionniste a quitté le groupe.",
    "Hop, dans l’assiette. Les fantômes des régimes de janvier sont déjà là.",
    "Tonton va dire qu’il n’en reprend pas, puis en reprendre.",
  ]);
}

export function messageForVote(choice: VoteChoice, dishName: string, yesCount: number): string {
  if (choice === "yes") {
    if (yesCount >= 3) {
      return `${dishName} : la table va plier. Le lutin court déjà après son slip.`;
    }
    return pick([
      `Oui pour ${dishName}. Le lutin a validé et perdu son slip dans l’élan.`,
      "J’en veux. L’honneur est mort, l’appétit non.",
      "Validé. On rajoute une assiette et zéro dignité.",
    ]);
  }
  return pick([
    `Non pour ${dishName}. Même le chou de Bruxelles a fait la gueule.`,
    "Refusé. On dira à la personne que c’était délicieux quand même.",
    "Non. On garde de la place pour ce qui compte : le dessert.",
  ]);
}

export function messageForEdit(): string {
  return pick([
    "Modifié. Comme les bonnes résolutions, mais en plus gras.",
    "Texte retouché. Le renne a roté, c’est sa signature.",
  ]);
}

export function messageForDelete(name: string): string {
  return `${name} est retiré avant dégustation. Preuve détruite, chou témoin.`;
}

export function messageForSync(): string {
  return pick([
    "Resynchronisé. Même le wifi de papi a fait un effort.",
    "Le téléphone de mamie est revenu de sa sieste.",
    "C’est à jour. Le lutin a tapé sur la box, pour une fois ça a marché.",
  ]);
}

export function messageForSound(enabled: boolean): string {
  return enabled
    ? "Les rots sont déverrouillés. Désolé d’avance."
    : "Silence. Le renne boude.";
}
