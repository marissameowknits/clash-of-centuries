# Battle of the Greats

A 3D fighting game that runs in the browser. Fifty-four people from history, from Ramesses II to Frida Kahlo, face off in twenty arenas, each with their own moves, supers and famous quotes.

![Blackbeard against Joan of Arc on a pirate ship](img/hero.jpg)

**Play now:** https://marissameowknits.github.io/battle-of-the-greats/

The PC and Android version, built in Godot 4.8, is on the [`godot` branch](https://github.com/marissameowknits/battle-of-the-greats/tree/godot).

## The paper fight

**Play now:** https://marissameowknits.github.io/battle-of-the-greats/paper/

A second, smaller game in the `paper` folder, drawn entirely as torn paper. It opens with a short film about the Narrator, who controls everyone in history with ink. Six fighters each have their own stage, power and full power. In the story you free the others one at a time and walk them home with Harriet Tubman, burning the ink hands that reach out of the road, then fight the Narrator. Finishing it unlocks Harriet as a fighter. He writes lines in ink during each fight, and three hits cross a line out before it comes true. The lines shown before a fight are real sayings with their sources, except the ones he has edited. It plays with touch, keyboard or gamepad and needs no build step.

## Play it on your computer

The game loads its own files, so it needs a small local web server. Double-clicking `index.html` will not work.

```bash
git clone https://github.com/marissameowknits/battle-of-the-greats.git
cd battle-of-the-greats
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step.

## Controls

| Action | Phone | Player 1 | Player 2 |
| --- | --- | --- | --- |
| Move, jump, crouch | Left pad | WASD | Arrows |
| Punch, Kick, Block | Buttons | F, G, H | K, L, J |
| Special, Super | Buttons | R, T | O, P |
| Throw | Button | Y | I |
| Dodge | Hold Block, tap left or right | Hold H, tap A or D | Hold J, tap left or right |

In solo matches the arrows also move player 1.

## What is inside

- **Characters:** human models with adjustable anatomy, fitted costumes, hair made of strands, and bones posed by code
- **Movement:** every joint is a spring, feet stay planted and step on their own, and faces blink, track the rival and react
- **Rendering:** physically based materials, shadows, reflections, bloom and color grading in WebGL 2 through three.js
- **Supers:** 83 sculpted models with 24 to 51 joints, from Caesar's legion to a steam train, plus smoke, fire, water and debris. See `a/super.js`
- **Adventure:** a map of the world with seven eras and 90 stops: fights, rides, escapes, vaults, riddles, markets, chariot races, sea battles and night watches. Coins buy 18 weapons that work in every mode, a smith improves each one three times, and marble pieces unlock fighters. `a/stops.js` runs the races, the sea battles, the night watch and the bosses' own places. `a/journey.js` holds every stop, so a new era only needs new entries there
- **Rival stories:** 31 pairs who knew each other, or should have, talk before and after a fight, with the real history under it. The lines are in `a/journey.js`
- **Arenas:** built from code when they load, including the textures
- **Game rules:** a fixed 60-step-per-second loop, combos, blocking, a computer opponent with three difficulty levels, and an arcade ladder
- **Fighting:** throws that beat a block, throw escapes, dodges, launchers and air combos
- **Styles:** twelve fighting styles in `a/styles.js`, each with its own stance, attacks, speed and reach. `STYLE_OF` says who uses which
- **Balance:** strength (`pow` in `a/roster.js`) was set by running more than 200,000 computer-against-computer fights, until every fighter won between 47% and 54%
- **Crowds:** onlookers have faces and clothes that fit the time and place, and they cheer on big hits
- **World titles:** up to three fights against one world, ending with its champion. `CHAMPIONS` in `a/roster.js` names them
- **Daily challenge:** the date picks the rival, the arena and a special rule, so everyone gets the same one
- **Install:** `manifest.webmanifest` and `sw.js` let phones install the game and open files they already have without a connection
- **Practice mode:** teaches every move one at a time against a partner who stands, blocks or fights back
- **Worlds:** Ancient Egypt, Kingdoms of Africa, Ancient Greece, Rome and its rebels, Asia, Rulers and raiders, Artists and thinkers, America, The Cold War, Dictators. `WORLDS` in `a/roster.js` sets who belongs where
- **Unlocks:** 12 fighters are open at the start. Turn a rival to stone and the next locked fighter from that world opens. Each locked fighter also has an event of their own, listed in `a/story.js`. Settings can unlock everyone
- **Endings:** beating the ladder shows that fighter's ending, with real history under it
- **Sound:** every hit, crowd and tune is made in the browser with Web Audio, with one theme per arena. Important sounds have captions
- **Cloth:** skirts, coats and capes are simulated, so they swing, trail and drape over the legs
- **Stage picker:** fight in the rival's home arena, a random one, or any of the twenty
- **Statue room:** finish a rival with your Special and their statue goes on show. 3 times turns it bronze, 5 turns it gold. Progress is saved in the browser
- **Graphics menu:** auto, light, high or ultra. Ultra draws at the screen's full sharpness. High adds floor reflections, contact shadows, background blur and sharper skin, and is the default on computers
- **Phones:** touch controls, and picture quality that drops by itself on slower devices

| Path | What it holds |
| --- | --- |
| `index.html` | Home page and game screen |
| `a/game.js` | Rules, controls, computer opponent, camera |
| `a/engine.js` | Materials, fighter bones, moving hair and cloth, final picture |
| `a/stage.js` | The arenas and the statue room |
| `a/fx.js` | Specials, sparks and lightning |
| `a/super.js` | Loads and moves the Super models, and draws smoke, fire, water and debris |
| `a/adventure.js`, `a/journey.js` | The adventure's rules, and its eras, stops, weapons and lines |
| `a/s_*.txt` | Super and weapon models. `tools/supers/` makes them |
| `a/map.jpg` | The world map, drawn from [Natural Earth](https://www.naturalearthdata.com) coastlines |
| `a/pats/` | Painted cloth for 14 fighters |
| `a/l_*.txt` | Soft light for each stage, worked out ahead of time in Blender |
| `a/roster.js` | Fighters, moves, quotes and sources |
| `a/story.js` | Move descriptions, unlock events, endings and sound captions |
| `a/sound.js` | Sound effects, crowds and music |
| `img/m_*.webp` | Moving fighters on the home page |
| `tools/` | Python scripts that build the fighters |

## Credits

- Human base mesh and shape data from [MakeHuman](https://github.com/makehumancommunity/makehuman) and [MPFB](https://github.com/makehumancommunity/mpfb2), both CC0 for assets. Skin photos come from the same CC0 set (the `makehuman-data` package); the builder reads them from `tools/skins`, or from the folder named in the `SKINS` variable
- Map coastlines from Natural Earth (public domain), through the [world-atlas](https://github.com/topojson/world-atlas) package
- [three.js](https://threejs.org), MIT license
- Built with Claude

Quotes list their source in the game. Lines marked "attributed" have no confirmed original source. The faces are artistic interpretations. The dictators are here as opponents to beat, and their win screens state what they did.

Raise `RELEASE` in `index.html` with every update. Every file address carries that number, so a browser never mixes saved old files with new ones.

## Movement

Punches, kicks, falls and running come from recordings of real people in the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), which is free for all uses. It was created with funding from NSF EIA-0196217.
