> **Note:** This project is no longer actively developed. The code and releases stay available.

# Can You Play It

**A computer plays everything that you write. A human has two hands and one pair of lungs.**

A plugin for MuseScore that reads your score and lists what nobody can play, before the rehearsal does.

![The plugin beside a score, with the notes that cannot be played in red](docs/window.png)

## What it finds

| | |
| --- | --- |
| **Piano, organ, celesta** | Chords that two hands cannot hold, however they share the notes. Held notes count. You choose how far a hand reaches: an octave, a ninth or a tenth. |
| **Harp** | More than four notes in a hand, or wider than a tenth |
| **Violin, viola, cello, double bass** | Two notes that are only on the lowest string, chords that do not fit the left hand, or that would need the bow to jump over a string |
| **Guitar, bass, ukulele and others** | Chords that four fingers cannot hold in the tuning of your staff, barre included |
| **Drum set** | More than two sticks at once. What the feet play does not count. |
| **Winds, brass, voices** | Notes that are held too long, and 40 seconds without a rest or a breath mark |

MuseScore itself already colours notes that are too high or too low, so this plugin leaves them alone.

## Install

1. Download `canyouplayit.zip` from the [newest release](https://github.com/z00mggwp/canyouplayit/releases/latest) and unpack it into the plugins folder of MuseScore: `Documents/MuseScore3/Plugins` or `Documents/MuseScore4/Plugins`.
2. Switch it on: **Plugins > Plugin Manager** in MuseScore 3, **Home > Plugins** in MuseScore 4.
3. Open a score and choose **Plugins > Can You Play It**.

Tested in MuseScore 3.6. It is written for MuseScore 4 as well, but **not tried there yet**. If you do, please [tell how it went](https://github.com/z00mggwp/canyouplayit/issues/1).

## Use

Click a line to select its notes in the score. **Mark in red** colours all of them, and **Remove the red** makes them black again.

## Good to know

- It says "nobody can", not "this is hard". A chord that is only uncomfortable is not reported, and neither are fast passages.
- Rolled chords are fine for a piano, so they are left out where MuseScore tells the plugin about the arpeggio sign.
- `div.` over a string part switches the check of double stops off, until `unis.`
- Two voices in one string staff count as two players.
- Repeats and gradual changes of tempo are not followed when it counts seconds.

MIT
