---
title: The system is the craft
date: "2026-12-23"
description: I spend more time refining my design system now than on the screens themselves.
cover: ./cover.jpg
coverAlt: A numbered grid of 24 pencil-drawn machine parts, including gears, bolts, springs and bearings
xUrl: https://x.com/lydiashan_/status/2135874453477400967
---

If there's one thing I learned this year, it’s to continuously refine the system that creates, not just the creation itself.

I know within a second or two when a design feels wrong. Too often, the reasoning stays in my head. When I'm designing with an agent, the output is only as polished as the system behind it. Here’s how I’m making my design system better:

## 1. Keep the rules and tokens

You still need them. They keep the work consistent and settle the everyday questions. But they only tell an agent what to use and, on the surface, how to use it. They don't explain why it was made that way.

## 2. Explain the why behind the rules

Each token or rule is a decision you made. Next to each, write down the use cases and your reasoning behind them. You might change your mind later about certain rationales and that’s okay. What matters is that every new project is an opportunity to refine your system.

Rules without context don't work because design isn't black and white. When I was exploring surface elevations, I started with the logical rule: the higher the surface, the lighter it gets. It works when you want to show depth, or reflect how things physically stack. But I quickly noticed it made the interface feel washed out. When it's more important to draw attention to a single element, its contrast against the rest of the screen matters more than its elevation rule.

The rule can’t tell you which situation you’re in. That’s why rationale and contextual cues are so important. The rationale explains what the rule is trying to achieve. The cues tell an agent what to look for: what’s in the background, what else is on the screen.

Here’s elevation saved as just a rule:

> Higher surfaces are lighter.

And here it is with the reasoning:

> Higher surfaces are lighter because things closer to us seem to catch more light, and that helps people see what's stacked on top. But contrast is what catches the eye. When the screen is already bright, a lighter card blends in. So if one element needs attention, its contrast against everything else comes first, because showing its height doesn't help if nobody notices it.

![Two versions of the same Animated icons screen: light cards on a gray panel, and gray cards on a light panel](./elevation-comparison.jpg)

## 3. Let the agent double check its work

Sometimes an agent gets a design wrong because it hasn’t taken a second pass. I created a design feedback loop skill that tells the agent to look at what it made, call out specific failures, propose a solution and carry it out.

This is where the reasoning pays off. It helps the agent discern with a contextual lens. Knowing why the elevation rule exists and when to break it, an agent can look at its own screen, notice that the most important card blends in, and fix the contrast before I say anything.

## 4. Pressure test your components

I built a sandbox environment of varying screens to test each component in context. That's how I find the gaps. A component that feels right on the dashboard can feel wrong on a canvas tool, and working out why shows me what my reasoning is missing. Every new project adds to that test by taking the system somewhere it hasn't been.

![Five sandbox screens built from the same components: a habit tracker, a code review tool, a poster canvas, and a payments dashboard on desktop and mobile](./sandbox-screens.jpg)

## Why it's important to create the system yourself

You could copy a design system or a skill online, and it might work well. But your agent would be learning someone else’s vision.

When you create it yourself, you’re giving the agent your design vision, along with the reasons behind it. It forces you to be opinionated, and that makes you sharper on the next project. That loop is how you continuously improve your craft and keep your agency as a designer.

The output shows what you decided. A really good system shows how you think.
