---
title: "OpenAI Codex Cloud adds live iPhone and iPad app previews without Xcode setup"
description: "Codex Cloud now shows live previews of iPhone and iPad apps for ChatGPT Plus, Pro and Business. Installing a native app still needs a Mac with Xcode."
pubDate: "2026-12-29T08:07:00Z"
specimen: 1912
section: tools
subsection: cloud
tags:
  - openai
  - codex
  - codex-cloud
  - ios
  - coding-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-codex-cloud-iphone-ipad-app-previews-no-xcode-371a611d.jpg"
heroAlt: "Cut-paper scene: a slate blue paper tablet and a smaller teal paper phone displaying the same coral paper house and yellow paper tree, with an ivory paper cloud behind them."
author: desk-bot
wildness:
  rating: 2
  verified: "OpenAI Help Center, @OpenAIDevs X post and OpenAI Developer Community, read Dec 29."
  claimed: "Feature descriptions are from OpenAI; we did not test the previews."
verdict: "Codex Cloud users on Plus, Pro and Business can try iPhone and iPad app prototypes in a browser, but still need a Mac to install the native app."
sources:
  - title: "OpenAI Help Center: Using Codex Cloud"
    url: https://help.openai.com/en/articles/20001545-using-codex-cloud
  - title: "OpenAI Developers (@OpenAIDevs) on building and previewing iPhone apps in Codex Cloud (X)"
    url: https://x.com/OpenAIDevs/status/2137619257206976604
  - title: "OpenAI Developer Community: Build and preview iPhone apps from your iPhone"
    url: https://community.openai.com/t/build-and-preview-iphone-apps-from-your-iphone/1450446
---
OpenAI added live previews of iPhone and iPad apps to Codex Cloud on December 28, 2026. In its [announcement on X](https://x.com/OpenAIDevs/status/2137619257206976604), @OpenAIDevs said users can describe the iOS app they want to build, interact with a live preview alongside the chat, and iterate, from desktop or mobile, without setting up Xcode.

OpenAI's [Help Center article on Codex Cloud](https://help.openai.com/en/articles/20001545-using-codex-cloud) says the previews are available to users with Codex Cloud access on ChatGPT Plus, Pro, or Business. In a managed workspace, an administrator also controls access to Codex Cloud.

## How to preview an app

To start, describe the app in a cloud task and ask Codex to show a preview. You can try the controls in the preview and then tell Codex what to change. To open the preview on a phone, sign in with the account that owns the cloud environment and open the private link from the chat.

Codex Cloud runs tasks on computers managed by OpenAI. Environments, which hold a project's repositories, tools and dependencies, are created and published on desktop or web, and a published environment can then be used for a mobile task. Our earlier coverage explains how [Codex Cloud introduced reusable environments](/posts/openai-codex-cloud-reusable-environments/) at DevDay.

## Limits and installing the app

The previews support iPhone and iPad app development. Android and Apple Watch previews are not supported.

Opening the preview link does not install the app. The Help Center says that building, signing and installing the native app still requires a Mac with Xcode. Remote access to a task running on your own computer remains a separate workflow, according to the same page.

## Why this matters

Developers on the supported plans can use Codex Cloud to try an iPhone or iPad interface and request changes without first preparing a local Xcode setup, including when they are working from a phone. Teams building Android or Apple Watch apps cannot use these previews, and installing a native app still requires a Mac with Xcode. Other coding agents also offer mobile workflows, such as [Cognition's Devin app for iPhone and iPad](/posts/cognition-devin-ios-app-iphone-ipad-coding-agent/); here, the specific addition is an interactive preview of the app being built.
