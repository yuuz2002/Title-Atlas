# English–Chinese Book and Screen Title Corpus

Working project for the 2026R1 final assignment:

> Translating English Book and Screen Titles into Chinese:
> An Interactive Corpus Study

## Scope

- Source corpus: OPUS LinguaTools-WikiTitles v2014, English–Chinese package.
- `source_text`: the English work title.
- `target_text`: the corresponding Chinese work title.
- Chinese target forms: simplified characters or forms shared by Simplified
  and Traditional Chinese. Traditional-only and mixed-script titles are
  excluded, not converted.
- Included media: books, films, television series/programmes, and related
  screen works.
- Final corpus target: at least 500 entries.
- Interface languages: English and Traditional Chinese, with English as the
  default.

## Project stages

1. Confirm requirements and define corpus scope.
2. Build and test the annotation codebook on 20–30 entries.
3. Build the reproducible 500-entry corpus.
4. Manually verify at least 50 entries against the source.
5. Build the static website and the three linked visualizations.
6. Write the bilingual learning report and AI-use declaration.
7. Publish with GitHub Pages and run the submission checks.

Current progress: requirements audit, project definition, a reviewed
five-category Codebook, Simplified-Chinese filtering, two rounds of manual title
review, full category annotation, feedback resolution, and replenishment from
unseen eligible candidates. The analysis-ready `annotated_v3` checkpoint
contains 513 entries, including 66 marked `human_checked=yes`.

## Website

The static website is now available from the repository root:

- `index.html`: corpus explorer with linked Sankey, treemap, heatmap and a
  sortable, exportable table.
- `report.html`: bilingual eight-section Learning Report.
- `codebook.html`: bilingual five-category Codebook.
- `ai-use.html`: bilingual AI Use Declaration.
- `assets/`: CSS, bilingual interface strings, chart logic and report images.
- `data/web/`: generated JSON, all traced to the frozen baseline by hash.
- `scripts/build_website_data.py`: reproducible website-data generator.
- `scripts/test_website.js`: Playwright checks for rendering, interaction, URL
  state, CSV export, numerical agreement, mobile overflow and dark mode.

Run locally from the repository root:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/`.

Rebuild the public data after an authorised new baseline is created:

```powershell
python scripts/build_website_data.py
```

The script refuses to run if the frozen baseline SHA-256 changes.

For GitHub Pages, create a public repository, upload the root-level site files,
and select **Settings > Pages > Deploy from a branch > main > / (root)**. The
site uses relative paths and the included `.nojekyll` file.

### Clean public URL

Name the public GitHub repository **`Title-Atlas`** and publish from its root.
The GitHub Pages address will then be:

```text
https://<your-github-username>.github.io/Title-Atlas/
```

Do not place the site inside an additional `Title-Atlas` subfolder. GitHub Pages
uses the repository name as the project path. A shorter custom address such as
`https://title-atlas.example/` would require ownership of a custom domain and a
`CNAME` file; the local `127.0.0.1` preview address cannot be renamed from the
website code.

Data provenance and public-use notes are in `DATA_SOURCES.md`.

## Repository map

- `research/requirements_check.md`: assignment constraints and compliant
  direction of the corpus.
- `research/project_brief.md`: research questions, scope, sampling design, and
  milestones.
- `research/codebook_v1.md`: initial annotation scheme used for the pilot.
- `research/codebook_v2.md`: pilot-tested annotation scheme for the main
  corpus.
- `scripts/build_sample.py`: reproducible stratified extraction from the source
  ZIP.
- `data/pilot_30_title_pairs.csv`: fixed-seed pilot sample.
- `data/pilot_30_labels.csv`: provisional pilot decisions and categories.
- `data/corpus_650_candidates.csv`: oversampled main candidate pool.
- `data/corpus_650_cleaned_audit.csv`: all candidates with formatting, identity,
  and duplicate decisions.
- `data/corpus_650_auto_accepted.csv`: automatically retained candidates.
- `data/corpus_650_manual_review.csv`: unresolved title-identity cases.
- `data/corpus_650_manual_review_compact.csv`: short editable review queue
  with the online evidence for each unresolved pair.
- `data/corpus_650_auto_excluded.csv`: confirmed exclusions.
- `data/wikipedia_title_audit.csv`: English-to-Chinese Wikipedia link audit.
- `data/wikipedia_zh_title_audit.csv`: Chinese-to-English reverse-link audit.
- `data/manual_review_feedback.csv`: the 60 decisions supplied by the student.
- `data/corpus_verified_candidates.csv`: 506 cleaned, non-duplicated candidates
  after applying corrections and exclusions.
- `data/checkpoints/corpus_checkpoint_2026-12-01_cleaned_v1.csv`: stage
  checkpoint after manual-review feedback was applied. It is not the final
  dataset.
- `data/checkpoints/checkpoint_manifest.json`: row counts, SHA-256 checksum,
  and version status for the stage checkpoint.
- `data/manual_audit_sample_20.csv`: fixed-seed supplemental manual audit.
- `data/manual_audit_feedback_20.csv`: supplemental audit decisions.
- `data/category_scheme.csv`: proposed five-category annotation scheme.
- `data/category_test_30_reviewed.csv`: reviewed 30-entry category test.
- `data/corpus_annotated_503.csv`: full AI-assisted first-pass annotation.
- `data/category_uncertain_review.csv`: 34 category cases requiring review.
- `data/category_annotation_summary.csv`: current category and media counts.
- `data/category_annotation_summary_final.csv`: final category and media
  counts after full-annotation feedback and replenishment.
- `data/title_length_enriched.csv`: frozen corpus with derived English
  word-count fields.
- `data/title_length_strategy_summary.csv`: strategy frequencies at three
  title-length groupings.
- `data/title_length_tests.csv`: Pearson chi-square and Monte Carlo tests.
- `data/corpus_final_513.csv`: annotated corpus after review and replenishment.
- `data/analysis_baseline/corpus_analysis_baseline_2026-12-03_v1.csv`: frozen
  analysis baseline used by the website and report.
- `data/analysis_baseline/manifest.json`: baseline hash and counts.
- `data/full_annotation_feedback.csv`: reviewer decisions for the 34 uncertain
  entries.
- `data/corpus_650_excluded_after_review.csv`: all automatic and manual
  exclusions.
- `research/pilot_review.md`: the first codebook test and observed boundaries.
- `research/cleaning_report.md`: cleaning rules, results, and limitations.
- `research/checkpoint_record.md`: stage-checkpoint record and checksum.
- `research/manual_audit_20_outcome.md`: supplemental review corrections,
  exclusions, and final counts.
- `research/category_proposal.md`: category definitions, decision order, and
  pilot statistics.
- `research/codebook_v3.md`: revised five-category Codebook after student
  review.
- `research/category_test_30_review.md`: category test changes and distribution.
- `research/full_annotation_report.md`: full annotation method, statistics, and
  unresolved cases.
- `research/final_annotation_report.md`: post-feedback annotation and
  replenishment record.
- `research/title_length_analysis.md`: method, statistics, limitations, and
  visualization design for the title-length question.
- `research/analysis_baseline.md`: frozen baseline record and change policy.
- `requirements.txt`: Python dependency for deterministic script-variant
  classification.

The codebook is an AI-assisted draft. The student must review, rewrite its
categories in their own words, test it, and be able to explain it orally.

