# Al-Irchad-ila-sahih-al-itiqad

## L'application Android

- **APK (dernière version) :** https://github.com/almeldawy/Al-Irchad-ila-sahih-al-itiqad/releases/latest/download/Al-Irchad.apk

L'APK est reconstruit automatiquement (onglet **Actions**, « Construire l'APK ») à chaque modification du site
sur la branche `main`, puis publié dans **Releases** : le lien ci-dessus donne toujours la dernière version.
Pour mettre à jour, installer le nouvel APK par-dessus l'ancien : les marque-pages et la progression sont conservés.

### Signature de l'APK

L'APK est compilé en version de production (non débogable) et signé :

- avec la **clé privée de l'auteur** lorsque les secrets du dépôt `ANDROID_KEYSTORE_B64`,
  `ANDROID_KEYSTORE_PASSWORD` et `ANDROID_KEY_ALIAS` sont définis
  (Settings → Secrets and variables → Actions) ; empreinte SHA-256 attendue :
  `45:88:BC:67:C4:0B:16:39:7C:DB:06:28:5B:B1:78:A1:51:9F:88:68:92:9A:B1:69:86:C9:8E:00:E4:8D:23:E7` ;
- sinon, avec l'ancienne clé `apk/debug.keystore`, pour que les mises à jour continuent de s'installer.

Au passage de l'ancienne clé à la clé privée, Android refuse la mise à jour par-dessus : il faut désinstaller
l'application une seule fois puis installer le nouvel APK (les marque-pages enregistrés dans l'application sont alors perdus).
La clé privée ne doit jamais être déposée dans ce dépôt public.
