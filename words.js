// Chaque ligne est une paire de mots proches mais différents. Ajoutez les vôtres ici.
const WORD_PAIRS = `
Thé/Café
Lac/Piscine
Vélo/Trottinette
Oreiller/Matelas
Violon/Violoncelle
Crêpe/Gaufre
Hôtel/Camping
Bougie/Lampe de poche
Beurre/Fromage
Musée/Bibliothèque
Bonhomme de neige/Épouvantail
Train/Tramway
Citron/Pamplemousse
Moustache/Barbe
Parapluie/Imperméable
Mariage/Anniversaire
Pingouin/Mouette
Pizza/Quiche
Dentiste/Coiffeur
Échelle/Escalier
Miroir/Fenêtre
Cuillère/Fourchette
Volcan/Geyser
Pirate/Viking
Fantôme/Vampire
Miel/Confiture
Ballon/Cerf-volant
Valise/Sac à dos
E-mail/Carte postale
Loup/Renard
Soupe/Ragoût
Château/Palais
Lunettes/Lentilles
Bain/Douche
Désert/Plage
Ascenseur/Escalator
Guitare/Ukulélé
Oignon/Ail
Magicien/Clown
Crabe/Homard
Tapis/Couverture
Cinéma/Théâtre
Pluie/Neige
Écureuil/Hamster
Montre/Réveil
Échecs/Dames
Infirmier/Vétérinaire
Pop-corn/Chips
Île/Presqu'île
Parfum/Savon
Taxi/Bus
Chameau/Cheval
Journal/Magazine
Chaussette/Gant
Robot/Extraterrestre
Boulangerie/Boucherie
Frigo/Four
Ski/Surf
Fraise/Framboise
Pont/Tunnel
Journal intime/Agenda
Hibou/Chauve-souris
Professeur/Entraîneur
Karaoké/Concert
Abeille/Papillon
Sandwich/Burrito
Parachute/Montgolfière
Cuisine/Restaurant
Roi/Président
Tatouage/Cicatrice
Lune/Soleil
Crayon/Pinceau
Hôpital/Pharmacie
Chocolat/Caramel
Rêve/Souvenir
Phare/Moulin
Jardin/Forêt
Collier/Bracelet
Marathon/Randonnée
Raclette/Fondue
Croissant/Brioche
Pétanque/Bowling
Champagne/Cidre
Minuit/Midi
Confettis/Serpentins
Feu d'artifice/Pétard
Résolution/Promesse
Réveillon/Pique-nique
Compte à rebours/Chronomètre
Huître/Moule
Foie gras/Pâté
Saumon fumé/Thon
Bûche/Tiramisu
Smoking/Costume
Paillettes/Maquillage
Calendrier/Horloge
Gueule de bois/Migraine
Boule à facettes/Guirlande
Discothèque/Bar
Cotillons/Déguisement
Toast/Discours
Bisou/Câlin
Père Noël/Lutin
Sapin/Palmier
Cadeau/Surprise
Playlist/Radio
Selfie/Portrait
Canapé/Fauteuil
Avion/Hélicoptère
Tigre/Lion
Dauphin/Requin
Grenouille/Crapaud
Poule/Canard
Âne/Zèbre
Araignée/Scorpion
Escargot/Tortue
Tomate/Poivron
Banane/Ananas
Carotte/Radis
Riz/Semoule
Sushi/Tartare
Hamburger/Hot-dog
Glace/Yaourt
Mayonnaise/Ketchup
Bière/Vin
Piano/Accordéon
Batterie/Tambour
Football/Rugby
Tennis/Badminton
Judo/Boxe
Yoga/Méditation
Poker/Belote
Puzzle/Mots croisés
Roman/Bande dessinée
Policier/Pompier
Avocat/Juge
Astronaute/Pilote
Princesse/Sorcière
Dragon/Dinosaure
Aspirateur/Balai
Lave-linge/Lave-vaisselle
Marteau/Tournevis
Cravate/Écharpe
Chapeau/Casquette
Basket/Sandale
Jupe/Robe
Tente/Cabane
Bateau/Sous-marin
Métro/Trottoir roulant
Orage/Tempête
Étoile/Planète
Rivière/Cascade
Montagne/Colline
Piscine à balles/Trampoline
Zoo/Cirque
Musicien/Danseur
Mot de passe/Code secret
Télévision/Ordinateur
Secret/Mensonge
`.trim().split('\n').map(l => l.split('/'));
