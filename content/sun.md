---
title: Comparing Cosmic Celebrities
deck: What is Popularity? 
byline: By **Elinor Tu**, Maya Dixit, Emmett Ferguson, Saanvi Movva, Sophia Wang · Cornell Data Journal
kicker: THE SUN · START HERE
---

### Introduction

Why are things popular? Is it a bright color, unique shape, striking portrait, or some intangible hook that attracts us? We may define beauty differently, but despite our preferences, do we tend to chase patterns that reveal common inclinations in our perception? Through astronomy, we hope to understand what influences popularity. 

From ancient star charts to the night sky above rural scapes, we have been entranced by the universe’s stunning colors, dramatic appearances, and beautiful forms. Some celestial bodies are more colorful than others; some are more researched than others; some are more Earth-like than others. So, with our astronomers, resources, and media attention devoted to those objects, *what makes an astronomical body popular?*

Popularity is complicated, though; what makes an object popular? How do you compare objects routinely boasting thousands of views to ones with momentary spotlight? The Lemon Slice Nebula, which was named after a discolored image, has two views depending on which imaging technique is used. Its viewcounts spiked by over 200% on a random Wednesday, and its name is much more cohesive than another nebula like SNR G126.2+01.6. So, *how do we measure its popularity?*

![Figure 1: The Lemon Slice Nebula](img/Intro_1.svg "Source: [Credit_Line] ")


We measured an object’s popularity through the number of views its Wikipedia page received over a span of several years through [[pageview analytics | [Pageview Analysis](https://pageviews.wmcloud.org/) provided us with charts of a wikipedia page's view counts over time]]. We analyzed how properties, events, and media attention impacted various objects’ popularities through frequency, consistency, and spikes in view counts. 

![Figure 2: SNR G126.2+01.6](img/figure_2.svg "Source: [Credit Line] ")

Our investigation initially considered the tangible factors: image coloring, object names, and physical properties. After, we guided our research through less tangible factors: manually selected [[Science Olympiad | Science Olympiad is a grade school competition where students compete in events centered around scientific fields of study, such as astronomy.]] seasons, graphs for objects with [['spike | We defined an object with a ‘spike’ to be an object whose view count surged by over 250% in one week]] and [[Social Media Posts | Our scope includes a batch of hand selected YouTube videos, though we did extend to some studies of instagram reels as well. Perhaps the team had too much fun scrolling during that segment, though.] Using these methods, we deciphered which types of events or content bolstered popularity and why.

Our research hit many roadblocks—every one explanation had exceptions and many objects did not have enough data sets—but pulling apart the data revealed some surprising results. 

So, *what makes an object a celestial celebrity?* It's complicated. 

Longer notes can be written at the bottom of the file and pointed to by name, like this [[second example|^long-note]].

### Stat cards

```stats
Share of the solar system's mass | 99.8% | everything else: 0.2%
Light travel time to Earth | ~8 min 20 s | at 1 AU
Diameter | ~109 Earths | 1.39 million km
```

### Interactive chart

```chart
{
  "type": "bar",
  "data": "data/section2_graph2.csv",
  "x": "name_length",
  "y": "avg_total_views",
  "highlight": "Saturn",
  "title": "Sample chart · placeholder numbers",
  "ylabel": "Mentions (placeholder)",
  "note": "PLACEHOLDER DATA: replace data/sample-fame.csv with the group's real numbers.",
  "source": "[your source]"
}
```
```chart
{
  "type": "scatter",
  "data": "data/section2_graph1.csv"
  "x": "adjusted_colorfulness",
  "y": "pageviews",
  "highlight": "199",
  "title": "Sample chart · placeholder numbers",
  "ylabel": "Mentions (placeholder)",
  "note": "PLACEHOLDER DATA: replace data/sample-fame.csv with the group's real numbers.",
  "source": "[your source]"
```
### Image with caption

![Sample figure: put your own PNG or SVG in the img/ folder](img/sample-figure.svg "Source: [credit line]")

[^long-note]: Footnotes written this way can be as long as you like and can span several lines. Each one is also listed under "Notes" at the end of the page.
