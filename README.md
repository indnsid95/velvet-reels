# Velvet Reels

A pretend-money slot game with 290 machines. No ads, no real money.

## Put it online with GitHub Pages

1. On github.com, make a new **public** repository.
2. Choose **uploading an existing file** and drag in everything from this folder, including the `img` folder. Press **Commit changes**.
3. Open **Settings**, then **Pages**. Set **Source** to **Deploy from a branch**. Under **Branch**, pick `main` and `/ (root)`, then press **Save**.
4. Wait a minute or two. Your game's address shows at the top of that page.

`index.html` must sit at the top of the repository, not inside another folder.

## Send out an update

Upload the changed files to the same repository, with the same names. That is all. Players see a "New update" window the next time they open the game, or within a few minutes if it is already open. Their money and level stay.

## Where progress is kept

This copy saves on the player's own device. To move to another phone, tap **Save**, copy the backup code, and restore it on the new one.

## Files

- `index.html`: the page and its styles
- `game.js`: the lobby, reels, bonus rounds and saving
- `engine.js`: the slot maths
- `data.js`: the machines, their payouts and odds
- `music.js`: the music
- `update.js` and `sw.js`: the update window and offline play
- `img`: the pictures
