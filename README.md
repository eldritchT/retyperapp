# retyperapp
Backend part of "typer.app" minigame, initially developed by [Nikita Kryukov](https://nikita-kryukov.itch.io) as a part of [passwordpassword.online](https://passwordpassword.online), reverse-engineered by me.

## Notice
This project was created for experimental and educational purposes. I did not create any of game-related materials and assets.

## Info
[passwordpassword.online](https://passwordpassword.online) is an alternative reality game (ARG) which plot is set in the same universe as [Milk outside a bag of milk outside a bag of milk](https://store.steampowered.com/app/1604000/). At some point, some security features were added, so players don't cheat and won't see what they're not meant to see.

When you open the "typer.app" minigame by entering `run typer.app` in the terminal (located at `/term`), the server sends an HTML document with an obfuscated script in it... **in a Socket.io event**.

![](docs/html-over-sio.png)

```
-> run "typer.app"
<- runData "<!DOCTYPE html>\\n<html[...]"
```

Upon receiving the `runData` event, the script writes the HTML code into local storage under `appdata` key and redirects to to `/app`, which then reads the code from local storage, opens it and immediately removes it from there.

```js
// code from /term
socket.on("runData", function (data) {
    localStorage.setItem("appdata", data);
    open("/app");
    showInput();
});
```

```js
// code from /app
let data = localStorage.getItem("appdata") || null;
// [truncated]
if (data) {
    document.open();
    document.write(data);
    localStorage.removeItem("appdata");
} else {
    // code that gets executed if you just go to /app directly
}
```

Then, the minigame itself connects to the server and emits `typerStart` after the player types "start" to, well, start the game, to which the server responds with a `newRound` event with a long string of random uppercase symbols and words hidden among them and a timestamp, until which the player has to find one or more words (depening on how many rounds have passed) and type them.

![](docs/typerstart.png)

```
-> typerStart
<- newRound <string> <timestamp>
```

![](docs/DEVIANT.png)

When time goes out, server emits a `typerGameOver` event with current highscore as its data. At the moment, this project doesn't implement highscore database and is far from complete, but at least it's there.

![](docs/typergameover.png)

```
<- typerGameOver <highscore>
```

## Usage
This project requires [uv](https://github.com/astral-sh/uv). Deobfuscated frontend along with assets is included. Host and port can be adjusted with environment variables or by modifying the `.env`.
```sh
uv sync
uv run retyperapp
```

## Related stuff
- [passwordpassword.online](https://passwordpassword.online) - original project
- [mitmproxy](https://github.com/mitmproxy/mitmproxy) - used for traffic analyzing