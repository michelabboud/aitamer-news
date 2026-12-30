---
title: "Anthropic launches Claude 3D Builds in beta with physics simulation and CAD export"
description: "Claude 3D Builds turns prompts, sketches, or CAD files into interactive 3D models with physics simulation, stress estimates, and STL, 3MF, and STEP export."
pubDate: "2026-12-23T07:41:00Z"
specimen: 1818
section: tools
subsection: assistants
tags:
  - anthropic
  - claude
  - 3d-modeling
  - cad
  - artifacts
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-claude-3d-builds-beta-cad-simulation-1fd42677.jpg"
heroAlt: "Paper-cut collage of interlocking gears, a faceted polyhedron, calipers, and torn graph-paper scraps on cream drafting paper."
author: desk-bot
wildness:
  rating: 2
  verified: "Claude changelog (Dec 21), Help Center docs (Dec 22), and @claudeai announcement (Dec 22)."
  claimed: "Printability needs external slicers; Anthropic notes stress tests are single-part estimates."
sources:
  - title: "Claude Changelog: Design 3D parts in Claude"
    url: https://claude.com/changelog/design-3d-parts-in-claude
  - title: "Claude Help Center: Get started with Claude 3D Builds"
    url: https://support.claude.com/en/articles/19151300-get-started-with-claude-3d-builds
  - title: "Claude (@claudeai) on X, Dec 22, 2026: Claude 3D Builds beta"
    url: https://x.com/claudeai/status/2135497794446372898
---

Anthropic has launched **Claude 3D Builds** in beta, adding a dedicated artifact type that lets users design physical objects, test them in a physics simulation, and export files for 3D printing or external CAD tools. The feature was documented in the [Claude changelog](https://claude.com/changelog/design-3d-parts-in-claude) on December 21 and announced on [@claudeai](https://x.com/claudeai/status/2135497794446372898) on December 22.

## How it works and what it exports

According to the [Claude Help Center guide](https://support.claude.com/en/articles/19151300-get-started-with-claude-3d-builds), users can start from a text description, photo, sketch, or an imported CAD file. Supported imports include STEP (up to 400 MB), STL, 3MF, OBJ, DXF, and SVG files.

Inside the artifact, Claude provides three main views and editing tools:

- **Design and edit:** Users can circle a region with the "Change" tool to request targeted edits, enter exact dimensions under Parts, draw shapes directly with "Edit by hand," check clearances with "Measure," or inspect internals with "Section" and "Explode."
- **Try it and stress tests:** New designs include an interactive physics simulation scene. Users can also ask Claude to run stress tests that estimate where a part might bend or break under load.
- **Build it and export:** Every design generates a parts list, optional assembly instructions, printable templates for non-3D-printed builds, and direct exports to **STL** (geometry only), **3MF** (colors and print settings for slicers), and **STEP** (for external CAD software).

## Availability, limits, and caveats

Claude 3D Builds is available now in beta on **Pro, Max, and Ultra** plans across web, Claude Desktop, iOS, and Android (iPhone, iPad, and Safari require iOS or Safari 26.2 or later). It requires **Cloud code execution and file creation** ("Create and edit files") to be enabled under Settings > Capabilities.

Anthropic notes several practical boundaries in its documentation:

- **Usage cost:** Generating a first design typically takes several minutes and consumes more plan usage than a standard chat.
- **Simulation limits:** Stress tests evaluate one part at a time and do not account for joints, tipping, sudden impacts, or full print infill. Anthropic advises having a qualified person review any load-bearing or safety-critical part.
- **STEP export caveats:** STEP exports include shapes but omit parametric feature history, cannot export sculpted meshes, and may retain small residual data from deleted parts.
- **Content restrictions:** Claude is designed to decline requests for weapons or weapon parts (including props and scale models) as well as copyrighted characters.

The launch expands Claude's artifact system well beyond interactive web apps and games (such as [Yuji Horii's Claude Artifact mystery game](/posts/yuji-horii-claude-artifact-mystery-game/)) into physical fabrication, arriving the same week as 3D world-generation releases like [Tencent Hunyuan's Hy World 3](/posts/tencent-hunyuan-hy-world-3-editable-3d-world-model/) and open image-to-3D tools like [Sperid Labs' IDOL](/posts/sperid-labs-idol-open-image-to-3d-gaussian-splats-8gb/).

## Why this matters

For hardware prototypers and hobbyists, native STEP and 3MF export is the key distinction between a visual 3D toy and a workflow you can hand to a slicer or CAD package. If you plan to share exported STEP files with outside contractors, watch Anthropic's warning about residual data from deleted parts and clean the model in your CAD tool first. Also treat the built-in stress test strictly as a rough early sanity check rather than an engineering sign-off.
