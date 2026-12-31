# SecretWord

A social bluffing word game for 3 to 16 players, each on their own phone or
sharing a single one. Most
players share a secret word, Drifters get a slightly different one, and a Blank
gets none. The game is in French and made for people in the same room: clues and
votes happen out loud, and the host taps who was voted out.

It is an original game in the "undercover word" party genre: the *Intrus*
(Drifter) plays the undercover role, the *Sans-mot* (Blank) has no word, and
everyone else is a *Civil*.

## Bonus roles

The host can switch these on in the lobby. They are dealt at random on top of a
player's camp, so they never change who wins.

- **Juge** (Judge): settles tied votes on their phone.
- **Vengeur** (Avenger): when eliminated, takes another player along.
- **Bouffon** (Fool): 2 bonus points if the first vote eliminates them.
- **Voleur** (Thief): once per game, secretly looks at another player's word.
  Never dealt to a Blank.
- **Amoureux** (Lovers): two linked players; if one falls, so does the other.
  Needs at least 5 players.
- **Mime**: each round, one player picked at random mimes their clue.

## One phone for everyone

"Jouer sur un seul téléphone" on the home page needs no connection between
devices: add everyone's name, then pass the phone around so each player can look
at their paper in secret. The Judge, the Avenger and a Blank's guess use the same
phone.

## Put it online

In the GitHub repository, open **Settings > Pages**, choose **Deploy from a
branch**, then `main` and `/ (root)`. There is no build step.

## Run it locally

    python3 -m http.server 8000

Then open http://localhost:8000 in several tabs. Each tab is a separate player.

## How it works

- The host's browser runs the game (`game.js`) and sends each player only what
  they may see. The host must keep the page open while people play.
- Devices connect over WebRTC with [PeerJS](https://peerjs.com) (bundled in
  `vendor/`). Its free public server introduces them to each other.
- Refreshing the page keeps your seat. If a player closes the page, they can
  rejoin with the same name once they show as "Hors ligne".
- Add word pairs in `words.js`, or type some in the lobby.
