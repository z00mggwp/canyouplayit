# Contributing

`canyouplayit/rules.js` knows what a human can play and nothing about MuseScore. `reader.js` takes the notes out of the score. `canyouplayit.qml` is the window.

```sh
node --test tests/rules.test.js
bash tests/musescore.sh    # MuseScore 3.6.2, unpacked from its AppImage into squashfs-root, and a screen
```

Do you play an instrument that is missing or judged wrongly? Tell in an issue what cannot be played, with one chord that is just possible. Please keep the rules generous: a false alarm costs more trust than a miss.
