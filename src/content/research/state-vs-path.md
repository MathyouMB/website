---
title: "State vs. Path: Evaluating Outcome-Predictive Validity in Multi-Agent Tactical Precedent Retrieval"
description: Whether tactical precedent retrieval in soccer should compare the current state of play or the path that led to it.
date: 2026-12-18
link: /pdfs/research/2026/state-vs-path/paper.pdf
kind: Course paper
authors:
  - Matthew MacRae-Bovell
venue: COMP 5118, Carleton University
venueFull: Course paper · COMP 5118 · Carleton University
links:
  - label: Code
    href: https://github.com/MathyouMB/state-vs-path
abstract: >-
  Tactical precedent retrieval seeks to identify comparable historical situations and their subsequent outcomes. When extending ball-based similarity to multi-agent systems, it is unclear whether comparisons should emphasize the current state of play or the sequence of interactions through which it was reached. In this paper, we investigate state versus path similarity using soccer as an empirical domain. We construct a unified corpus of 7,415 situations from 73 matches across three tracking datasets. We develop a configurable distance framework incorporating 76 tactical features across 29 feature groups. We evaluate similarity by how well the outcomes of retrieved precedents predict the continuation of held-out situations. Our experiments show that state-based similarity improves mean Brier skill by 2.49 to 3.26 percentage points across matched multi-agent feature compositions. Recent motion further improves predictive validity, while temporal alignment and longer historical summaries provide limited benefit. These findings raise questions about the suitability of outcome-predictive validity as a proxy for tactical relevance, motivating complementary evaluation criteria that account for the temporal processes underlying comparable situations.
---
