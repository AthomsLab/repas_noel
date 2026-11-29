function readCode(error: unknown): string {
  if (typeof error === "object" && error && "code" in error) {
    return String(error.code);
  }
  return "";
}

export function frenchError(error: unknown): string {
  const code = readCode(error);
  if (code.includes("permission-denied")) {
    return "Interdit par le règlement de la table.";
  }
  if (code.includes("unavailable") || code.includes("network")) {
    return "Le réseau a glissé sur une plaque de verglas.";
  }
  if (code.includes("unauthenticated")) {
    return "T’es pas connecté. Recharge la page.";
  }
  return "Ça a planté. Réessaie, ou secoue le téléphone comme un paquet.";
}

export function frenchAuthError(error: unknown): string {
  const code = readCode(error);
  if (code.includes("operation-not-allowed")) {
    return "L’auth anonyme n’est pas activée sur le projet Firebase.";
  }
  if (code.includes("network") || code.includes("unavailable")) {
    return "Pas de réseau. Même le Père Noël ne passe pas.";
  }
  return "La connexion anonyme a trébuché sur une guirlande.";
}
