# Atoms for the Future

An interactive guide to nuclear energy, built for the Multimedia course at the University of Dunaújváros (2026).

It explains how a nuclear power plant works, then shows a real one: the Beloyarsk NPP, which the Global HackAtom finalists visited in September 2026. The last chapters cover the two projects our team **N-Hack** made for the competition. **Paks-Agro** turns the power and heat of Hungary's Paks NPP into fertilizer. **ATOLL-1** is a nuclear city that grows from zero people in 2027 to a full city by 2050.

The site is plain HTML, CSS and JavaScript. It runs offline and needs no build step or libraries.

Live here [Click](https://annapolovkova.github.io/atoms-for-the-future/)

![Home page](docs/screen-home.png)

## What's inside

| Chapter | Content | Interactive part |
|---|---|---|
| 1. How it works | Fission, chain reaction, from heat to electricity | Chain reaction animation, clickable plant diagram, a reactor you have to keep stable |
| 2. Inside a plant | Reactor hall, cooling water and the town of Zarechny | Photo galleries with a lightbox |
| 3. Paks & Danube | Hungary's nuclear plant and the Paks-Agro idea | Step-by-step process diagram, project video |
| 4. Nuclear city | ATOLL-1 and how the plan handles tsunamis, typhoons, earthquakes and heat | 4D city viewer: drag the year and watch the city grow |
| 5. Global HackAtom | The competition, from the national stage to the Grand Final | Timeline and photo gallery |
| 6. Quiz | 10 questions | Multiple choice, true/false and drag-and-drop, with automatic scoring |

There is also background music, sound effects (with on/off switches), a Back button on every page and an Exit screen.

<p>
  <img src="docs/screen-how-sim.png" width="49%" alt="Reactor simulator">
  <img src="docs/screen-paks-idea.png" width="49%" alt="Paks-Agro process diagram">
</p>

## How to run

Download the repository (green **Code** button → **Download ZIP**, or `git clone`) and open `index.html` in Chrome, Edge or Firefox. You don't need a server or an internet connection.

## Project structure

```
index.html        all pages (single-page app, hash navigation)
css/style.css     layout, colours, animations
js/app.js         navigation, tabs, lightbox, sound, plant and Paks-Agro diagrams
js/fission.js     chain reaction animation (canvas)
js/reactor.js     reactor simulator (canvas)
js/atoll4d.js     ATOLL-1 isometric 4D viewer (SVG)
js/quiz.js        quiz logic and scoring
assets/           photos, video, audio, fonts
docs/             screenshots for this README
```

## Credits

- **Author:** Anna Polovkova, Computer Science Engineering, University of Dunaújváros
- **Team N-Hack:** Anna Polovkova, Uwimana Chantal, Oyasola Yussuf, Hebatollah Hassan, Ilyass Jebraoui. Paks-Agro and ATOLL-1 are the team's projects. The 4D viewer was also made by the team.
- **Photos:** the author's own photos and photographers of the International Youth Festival 2026
- **Music and sound effects:** made by the author
- **Fonts:** [Exo 2](https://fonts.google.com/specimen/Exo+2) and [Orbitron](https://fonts.google.com/specimen/Orbitron), SIL Open Font License
- **Sources:** IAEA PRIS, World Nuclear Association country profiles (Hungary, Russia) and Rosenergoatom (Beloyarsk NPP). Links are on the About page.

The photos and the video are not covered by any open license. Please do not reuse them without permission.
