<a href="https://anas9-8.github.io/plan-to-package/"><img src="og.jpg" width="100%" alt="A data archive in the evening: a plan, a laptop with files, a wall screen with ten rules and a parcel with a label"></a>

<h1 align="center">Plan to Package: does the folder match the plan?</h1>

> [!IMPORTANT]
> **This is a working program, not only a 3D animation.**
> **[▶ Try it yourself](https://anas9-8.github.io/plan-to-package/#eigene)** – choose a folder on your device, see what is missing and download the finished data package. Nothing is uploaded. No sign-up.
> The 3D room above the tool explains how the process works.

<p align="center">Compares a data management plan with the real files, asks about every gap and packs <b>an RO-Crate with a FAIR report</b>.</p>

<p align="center"><a href="https://anas9-8.github.io/plan-to-package/"><b>Try it live</b></a> (German and English)</p>

> [!TIP]
> **Practise the job.** One folder contains mistakes on purpose. Find the files that must not enter the archive, then compare your choice with the reasons.

## The problem

A data management plan is written at the start of a research project. The folder grows until the end. In a [study of 376 clinical trials](https://pmc.ncbi.nlm.nih.gov/articles/PMC12403310/), the promise to share data did not match the later article in 57%.

## What it does

1. Reads the plan in the [RDA standard for machine-readable plans](https://github.com/RDA-DMP-Common/RDA-DMP-Common-Standard) and opens every file: rows, columns, checksum.
2. Checks ten fixed rules. Every result has a reason.
3. Asks one question at a time if something is missing. It never guesses. Mistakes in the files cannot be answered away.
4. Packs files, plan, FAIR report and label as [RO-Crate 1.1](https://www.researchobject.org/ro-crate/).

![BPMN plan of the project](prozess.en.svg)

## Use it with your own folder

In the browser, nothing is uploaded. Or on the command line with Node.js, without installing anything else:

```bash
git clone https://github.com/Anas9-8/Anas9-8.github.io.git
cd Anas9-8.github.io
node tools/plan-to-package.mjs plan.json my-folder --out package.zip
```

It ends with 0 if the package is complete, with 2 if something is open and with 1 if the input is wrong.

## Tests

`node --test tests/plan.test.mjs` runs 15 tests. Two finished packages were also checked with the official [rocrate-validator](https://github.com/crs4/rocrate-validator): unpacked, all 38 required checks pass. (On Windows, version 0.14.0 of the validator does not find files in subfolders of a ZIP, so unpack the package first.) One recommendation stays open, because the tool does not ask for the institution of the author.

## Files

```text
pruefen.js           the ten rules, questions, label, report and ZIP file
beispiele.json       five example folders
scene.js             the archive in 3D
plan.js, index.html  the page
ERKLAERUNG.md        the project explained in simple German
```

## Limits

- Ten simple rules are not an official FAIR assessment.
- Personal data are recognised only by column names and e-mail addresses.
- Only a person can say whether an explanation is right.
- Not a project of EMBL and not in use at any institution.

The TREC example uses public data by Matej Troják and Stéphane Pesant ([Zenodo](https://doi.org/10.5281/zenodo.15830268), CC BY 4.0). Its plan was written for practice and is not theirs. All other folders are invented.

Built with the help of AI tools. There is no AI inside the program.
