---
title: Can AI Agents Identify What State Their Actions Depend On?
description: A benchmark for identifying which observed facts an AI agent should revalidate before acting.
date: 2026-10-03
link: https://doi.org/10.5281/zenodo.23125166
kind: Preprint
authors:
  - Matthew MacRae-Bovell
venue: October 2026
bibtex: |
  @misc{macrae_bovell_2026_23125166,
    author = {MacRae-Bovell, Matthew},
    title = {Can AI Agents Identify What State Their Actions Depend On?},
    month = oct,
    year = {2026},
    publisher = {Zenodo},
    doi = {10.5281/zenodo.23125166},
    url = {https://doi.org/10.5281/zenodo.23125166}
  }
abbr: Zenodo
venueFull: Preprint on Zenodo · October 2026
abstract: >-
  Long-running AI agents may act on state observed earlier in their execution, creating a risk that relevant information changes before an action is performed. Revalidating the entire observed state before every action is costly and unnecessary; instead, an agent should revalidate only the facts on which its action depends. We formulate action dependency identification: given a user task, observed state represented as atomic facts, and a proposed action, identify the facts that should be revalidated before execution. We construct a benchmark derived from WebArena-Verified tasks and evaluate models across capability levels and reasoning configurations. High-capability models achieve up to 0.99 F1, while controlled comparisons show that inference-time reasoning improves dependency identification at substantial latency cost. Error analysis further shows that categorical and relational state are more frequently missed than numeric, temporal, and attribute state.
---
