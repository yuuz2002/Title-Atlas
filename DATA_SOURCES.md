# Data Sources and Public-Use Notes

## Corpus source

The frozen analysis baseline is derived from:

- OPUS LinguaTools-WikiTitles v2014, English-Chinese package:
  https://object.pouta.csc.fi/OPUS-LinguaTools-WikiTitles/v2014/moses/en-zh.txt.zip
- Corpus catalogue page:
  https://opus.nlpl.eu/LinguaTools-WikiTitles-v2014.php

The frozen baseline used by the website is:

- `data/analysis_baseline/corpus_analysis_baseline_2026-12-03_v1.csv`
- SHA-256: `CE51FE129D3A4996CF92CF0498CC78EDDC3DA113D4F63925873B2368C8FCB069`

The CSV is read-only for website work. The generator
`scripts/build_website_data.py` checks the hash before producing any public
JSON files.

## Website content

The website publishes title pairs, medium labels, category labels, short
analytical notes and aggregate statistics. It does not publish full books,
episodes, subtitles, lyrics or other long copyrighted texts.

The package metadata identifies the corpus as **CC-BY-SA**. The included
`LICENSE` also states that OPUS does not own the underlying Wikipedia text and
offers files it believes may be redistributed. Users reusing the corpus should
retain the attribution and licence requirements supplied by OPUS and by the
upstream Wikipedia/LinguaTools resource.

The OPUS package requests citation of:

J. Tiedemann (2012), *Parallel Data, Tools and Interfaces in OPUS*, LREC 2012.

## Regional labels

The frozen corpus has no reliable field linking a Chinese title to Mainland
China, Hong Kong or Taiwan. The website therefore uses `region=unverified` for
all title variants. This is a deliberate evidence limitation, not a missing
translation of the interface.
