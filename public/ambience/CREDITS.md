# Ambience recordings

Taken from [Blanket](https://github.com/rafaelmardojai/blanket) (commit `88127f2`), which lists its sources in `SOUNDS_LICENSING.md`. Changes made here: trimmed, filtered, levelled, looped and converted to MP3. Wind, Fireplace and Coffee shop are also layered with themselves to make the loop longer.

| File | Recording | Author | Licence |
| --- | --- | --- | --- |
| `rain.mp3` | [rain ambience](https://freesound.org/people/alex36917/sounds/524605/) | alex36917 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `waves.mp3` | [oceanwavescrushing.wav](https://freesound.org/people/Luftrum/sounds/48412/) | Luftrum | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `stream.mp3` | [stream2.wav](https://freesound.org/people/gluckose/sounds/333987/) | gluckose | CC0 |
| `birds.mp3` | [WoodThrushinMorningShawneeForestMay272012.wav](https://freesound.org/people/kvgarlic/sounds/156826/) | kvgarlic | CC0 |
| `wind.mp3` | [Wind blowing in a field in Texas, USA](https://freesound.org/people/felix.blume/sounds/217506/) | felix.blume | CC0 |
| `summer-night.mp3` | [Crickets Chirping At Night](https://soundbible.com/2083-Crickets-Chirping-At-Night.html) | Lisa Redfern | Public Domain |
| `fireplace.mp3` | [Fireplace](https://soundbible.com/1543-Fireplace.html) | ezwa | Public Domain |
| `coffee-shop.mp3` | [Restaurant Ambiance](https://soundbible.com/1664-Restaurant-Ambiance.html) | stephan | Public Domain |

Each file starts and ends with 0.25 s of the other end of its loop. The player loops between those margins, so the silence that MP3 adds never falls inside the loop. The loop lengths are in `src/lib/ambient.ts`.
