# LoopRUA project page

Project page of **LoopRUA: A Self-Improving Robot-Use Agent: the Winning Solution to PhyRC 2027 Phase 1** by Jiaming Wang.

**<https://jiaming.im/looprua/>** · [Paper](https://arxiv.org/abs/2612.40549) · [Video](assets/video/looprua.mp4) · [Official results](https://emprise.cs.cornell.edu/phyrc/challenge-2027/#results)

LoopRUA is a robot-use agent that improves its own robot program in a loop of hypotheses, experiments and verification.
The resulting program dresses a seated manikin in a T-shirt with two mobile manipulators, from camera observations. It
ranked first of 35 teams in Phase 1 of the [PhyRC 2027 challenge](https://emprise.cs.cornell.edu/phyrc/challenge-2027/),
which takes place in simulation.

## Files

| Path | Content |
| --- | --- |
| `index.html` | All text of the page |
| `assets/css/page.css`, `assets/js/page.js` | Style and behaviour, no framework and no build step |
| `assets/video/`, `assets/img/` | Clips, stills and the one-minute video |
| `assets/fonts/` | Inter Tight and JetBrains Mono, with their licences |
| `looprua.pdf` | Copy of the paper, so that earlier links to it keep working |

## Preview

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

GitHub Pages serves the `gh-pages` branch from its root.

## Citation

```bibtex
@misc{wang2026looprua,
  title         = {{LoopRUA}: A Self-Improving Robot-Use Agent:
                   the Winning Solution to {PhyRC} 2027 Phase 1},
  author        = {Wang, Jiaming},
  year          = {2026},
  eprint        = {2612.40549},
  archivePrefix = {arXiv},
  primaryClass  = {cs.RO},
  url           = {https://arxiv.org/abs/2612.40549}
}
```
