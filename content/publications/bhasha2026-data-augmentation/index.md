---
title: 'Linguistically Aware Data Augmentation in Indian Languages: A Comparative Evaluation on Semantic Parsing'

# Authors
# `me` is replaced with the site owner's name and linked to their profile.
authors:
  - Akash Rawat
  - Sagar Swaraj Mahapatra
  - Karthika Nhayakkat
  - me
  - Arnab Bhattacharya
  - Hrishikesh Terdalkar
  - Ganesh Ramakrishnan

date: '2026-12-20T00:00:00Z'
publishDate: '2026-12-19T00:00:00Z'

# Publication type (CSL standard).
publication_types: ['paper-conference']

publication: 'In *Proceedings of the 2nd Workshop on BHASHA: Benchmarks, Harmonization, Annotation, and Standardization for Human-Centric AI in Indian Languages (BHASHA 2026)*, co-located with ICON 2026, Gauhati University, Assam, India'
publication_short: 'In *BHASHA 2026 (ICON 2026 workshop)*'

abstract: Indian languages permit considerable word-order variation without change in meaning, yet semantic parsers trained on canonical data may not generalize across such variation. We study structured data augmentation for multilingual semantic parsing and compare two strategies, dependency-tree (DT) rotation, which reorders syntactic fragments, and word-grouping (WG) augmentation, which reorders semantically cohesive word groups as atomic units. We construct human-reordered test sets for Hindi (493) and Malayalam (450) and a verified LLM-reordered test set for Bengali (213). Starting from a 5K-example low-resource setting, we evaluate both methods, with and without a contrastive objective, against random word shuffling and a larger-data reference across two encoder–decoder models and three small decoder-only language models. Structured augmentation significantly improves over the 5K baseline in 6 of 15 model–language pairs, but its benefits depend strongly on the model and language, it outperforms random shuffling only in some settings and does not match the gains from additional naturally occurring training data.

summary: Compares dependency-tree rotation and word-grouping augmentation for word-order-robust semantic parsing in Hindi, Bengali and Malayalam.

tags:
  - Data Augmentation
  - Semantic Parsing
  - Indian Languages
  - Computational Linguistics

featured: true

# Buttons under the paper. Cite comes from cite.bib in this folder.
links:
  - type: pdf
    url: https://bhasha-workshop.github.io/assets/files/proceedings/2026.bhasha.25.pdf

projects: []
---
