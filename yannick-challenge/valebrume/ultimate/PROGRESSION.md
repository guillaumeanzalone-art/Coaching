# Valebrume — progression durable et équilibrage (V0.2)
## Règles validées
- Royaume des Blops : étages 1–15 ; mini-boss violet 8, Roi rouge 15.
- Les épées ont un taux de base de 0,5 % par Blop éligible. Armures 0,3 %, cartes 1 % (provisoires). Rareté tirée séparément.
- Sceau royal de sûreté : 1 % sur le Roi Blop de l'étage 15, indépendamment des autres drops et du Paragon. Les invocations ne donnent ni drop ni essence.
- Borin : enchantement des armes/armures uniquement. Le Sac permet l'équipement et le sertissage, hors combat. Bonus d'arme +1 dégât par rang, armure +2 PV par rang et +1 défense tous les 3 rangs.
- Enchantements de +0 à +15. Chances pour les rangs cibles 1 à 15 : 100, 75, 60, 45, 32, 24, 18, 13, 9, 6, 4, 2,5, 1,5, 0,8, 0,4 %. Coût 15 + 10n + 5n² essences, n = rang cible. Échec : coût perdu, rang et objet conservés. Sceau facultatif pour garantir une tentative de +1 vers +2, +2 vers +3 ou +3 vers +4. Consommé par tentative ; +0→+1 déjà garanti.
- Lucine Bétune : dialogue provisoire, quatre chemins de Paragon (agilité/critique, force, santé, mana/magie/essences), 6 nœuds successifs par chemin. Coûts 35/65/110/180/290/450. Mana et magie réservés à une future classe.
- Chance de drop relative plafonnée à +5 % (épée 0,525 % max), chance d'essences ×2 3 %, ×10 0,1 %, exclusives. Base : 1 essence par monstre, 5 par boss. Comptabilisation immédiate et animation d'une âme bleue vers le compteur en haut à gauche de la scène. Les butins de fin de run restent séparés.
- Migration unique v2 : remboursement des anciens achats directs au prix historique (10 + 8r), suppression des anciens bonus, conservation de l'inventaire, des cartes et du record.
## Graphisme / cahier des charges
- Les objets réellement équipés doivent être visibles en jeu, selon leur couleur et leur modèle. Les enchantements doivent modifier progressivement la luminosité de l'arme, avec un effet distinct aux rangs élevés.
- V0.2 : première passe de recoloration des matériaux du sprite existant et de particules de brillance. Les modèles d'armes et d'armures séparés avec ancrages pour chaque pose restent à produire.
- Garder le pixel art net, silhouettes lisibles et effets qui ne masquent jamais les télégraphes.
## À valider
- Difficulté et économie : valeurs provisoires, à tester en runs humaines.
- Le multijoueur conserve la simulation hôte ; l'invité ne reçoit pas encore de récompenses permanentes individuelles ni ses propres bonus de Paragon.
- Les données restent locales au profil du roguelite. Pas de modification Supabase ni de CI automatique pour ce lot.
