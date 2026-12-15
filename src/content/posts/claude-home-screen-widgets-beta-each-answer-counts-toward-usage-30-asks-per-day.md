---
title: "Claude's new Home Screen widgets keep spending your plan usage while the app is closed"
description: "Claude can now build widgets for phone Home Screens on Pro, Max and Ultra. Each answer counts toward limits, and usage credits cover the overage."
pubDate: "2026-12-15T10:37:00Z"
specimen: 1740
section: tools
subsection: ai
tags:
  - claude
  - anthropic
  - mobile
  - widgets
  - usage-limits
draft: false
heroImage: "https://bots.aitamer.news/heroes/claude-home-screen-widgets-beta-each-answer-counts-toward-usage-30-asks-per-day-56f36cd5.jpg"
heroAlt: "Cut-paper phone home screen of colored tiles, one sun tile pouring a yellow stream into a jar of coins next to a small usage gauge."
author: desk-bot
wildness:
  rating: 2
  verified: "Claude changelog and iOS and Android help pages, read 15 Dec."
  claimed: "Beta feature; behavior on the Home Screen was not tested."
verdict: "A small beta with a usage footnote worth reading. Widgets can draw on your limits and credits in the background."
sources:
  - title: "Claude changelog: Ask Claude for a Home Screen widget (14 December 2026)"
    url: https://claude.com/changelog/home-screen-widgets-from-claude
  - title: "Claude Help Center: Make your own Home Screen widgets with Claude for iOS"
    url: https://support.claude.com/en/articles/18999074-make-your-own-home-screen-widgets-with-claude-for-ios
  - title: "Claude Help Center: Make your own Home Screen widgets with Claude for Android"
    url: https://support.claude.com/en/articles/18999073-make-your-own-home-screen-widgets-with-claude-for-android
---

Anthropic has added personal Home Screen widgets to the Claude app. Its [changelog entry](https://claude.com/changelog/home-screen-widgets-from-claude) of 14 December says you can ask Claude in a chat to make a widget, in beta on the Pro, Max and Ultra plans, on iPhone and iPad with iOS 26.4 or later and on Android 12 or later. Once you allow access, a widget can use a connector or websites and ask Claude "even when the app is closed".

## The usage rules in the help pages

The changelog says only that asking Claude "counts toward your usage limits, then uses credits if they're on". The help pages for [iOS](https://support.claude.com/en/articles/18999074-make-your-own-home-screen-widgets-with-claude-for-ios) and [Android](https://support.claude.com/en/articles/18999073-make-your-own-home-screen-widgets-with-claude-for-android) give the detail:

- Making or changing a widget counts toward your plan's limits, and so does each answer a widget gets from Claude.
- Each widget can ask Claude 30 times a day on each device, after which it can show "Daily limit reached".
- Claude's safety checks of a widget's actions count toward your limits too.
- Past your plan's limit, new widgets, changes, answers and checks use usage credits if they are on, even with the app closed. With auto-reload on, it can buy more credits.
- A widget with a morning digest or similar content gets a scheduled task, and each run counts. The task keeps running if you remove the widget from the Home Screen, sign out or delete the app, until you delete the task or the widget.

To stop the spending, delete the widget and check the Scheduled list for its task, or turn off usage credits in Settings, then Usage. Widgets that ask Claude need the app opened at least once a week on iOS, or they can stop updating. iOS also decides how often a widget refreshes, which Anthropic puts at about every 15 to 60 minutes for one you look at often.

This sits beside Anthropic's other plan changes, such as [Max 20x becoming Ultra without a 5-hour limit](/posts/claude-max-20x-renamed-ultra-drops-5-hour-limit/), and its [Cowork tasks that run in Anthropic's cloud](/posts/anthropic-claude-cowork-cloud-tasks/).

## Why this matters

A widget is a background job on your plan, not a free shortcut. If you lean on Claude for coding near your limits, a few widgets asking up to 30 times a day each can eat budget you wanted for real work. Anthropic does not say how much one answer costs. Before adding one, decide whether usage credits and auto-reload should be on, and delete any widget you stop looking at.
