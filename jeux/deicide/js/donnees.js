// Stockage JSON libre par jeu.
//   await lireDonneesJSON()      -> la valeur stockée (null si rien)
//   await ecrireDonneesJSON(obj) -> true si écrit
// VERSION PORTFOLIO : il n'y a pas de base de données de borne sur un site web. Le panthéon est donc rangé
// directement dans le navigateur du joueur (localStorage), sans essayer d'appeler /api/donnees/... :
// cet appel échouait forcément et affichait une erreur 404 dans la console.
(function () {
  if (window.lireDonneesJSON && window.ecrireDonneesJSON) return;

  function gameId() {
    if (window.GAME_ID) return window.GAME_ID;
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts.length && parts[parts.length - 1].includes(".")) parts.pop();
    return parts.length ? decodeURIComponent(parts[parts.length - 1]) : "jeu";
  }

  const cleLocale = () => "arcade_donnees_" + gameId();

  window.lireDonneesJSON = async function () {
    try {
      const brut = localStorage.getItem(cleLocale());
      return brut === null ? null : JSON.parse(brut);
    } catch (e) {
      return null;
    }
  };

  window.ecrireDonneesJSON = async function (donnees) {
    try {
      localStorage.setItem(cleLocale(), JSON.stringify(donnees));
      return true;
    } catch (e) {
      console.error("Écriture impossible :", e);
      return false;
    }
  };
})();
