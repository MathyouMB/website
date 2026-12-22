---
title: "The DORA Methodology: A Developer-First Approach for Resilience Testing"
description: My Carleton honours project, a methodology and test framework that bring resilience testing into everyday test suites.
date: 2025-12-13
link: https://github.com/MathyouMB/chaos-spec/blob/master/report.pdf
photo: /images/research/photos/chaos-spec-code.webp
kind: Course paper
authors:
  - Matthew MacRae-Bovell
venue: COMP 4905 Honours Project, Carleton University
venueFull: Honours Project · COMP 4905 · Carleton University · Supervised by Jean-Pierre Corriveau
links:
  - label: Code
    href: https://github.com/MathyouMB/chaos-spec
  - label: Project page
    href: https://report-hub.scs.carleton.ca/projectPage/2848/
ledTo: declarative-test-native-software-fault-injection
abstract: >-
  Resilience testing and chaos engineering evaluate how a system holds up under adverse conditions such as network delays, dependency outages, or resource exhaustion. Even though downtime poses obvious technical and business risks, these practices remain uncommon outside large organizations. Most current tools require substantial operational expertise, complex environment setup, and workflows that diverge from how developers normally write tests. This paper introduces DORA (Declarative test Orchestration for Resilient Applications), a methodology that brings resilience testing into the test layer by abstracting away the underlying infrastructure and operational complexity. With DORA, developers describe services, faults, workloads, and behavior assertions using the same idioms as their unit and integration tests. Every DORA test creates a temporary environment that sets up services, applies faults, drives traffic, and cleans everything up on its own. We also introduce ChaosSpec, a reference implementation that shows how developers can spin up containers, inject failures, and check system behavior directly from their usual test suites. Our qualitative and quantitative results show that DORA noticeably reduces the work needed to write and run resilience tests, and that it behaves consistently in CI environments. By lowering expertise and setup requirements, DORA makes resilience testing practical for teams of any size and enables further integration into everyday software development.
---
