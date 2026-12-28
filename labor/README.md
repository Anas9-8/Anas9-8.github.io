<a href="https://anas9-8.github.io/labor/"><img src="og.jpg" width="100%" alt="A modern biology laboratory in the evening: pipettes, centrifuge, tubes and a large screen with the current step"></a>

<h1 align="center">Virtual Lab: a protocol you can watch</h1>

<p align="center">Turns the text of a laboratory protocol into a 3D procedure, step by step, <b>with the source of every step</b>.</p>

<p align="center"><a href="https://anas9-8.github.io/labor/"><img src="demo.svg" height="48" alt="Try it live in the browser"></a></p>

> [!IMPORTANT]
> **This is a working program, not only a 3D animation.**
> **[▶ Try it yourself](https://anas9-8.github.io/labor/#eigenes)** – write your own protocol, one step per line, and see it shown step by step. No sign-up.
> The 3D room above the tool explains how the process works.

<p align="center"><code>JavaScript</code> <code>three.js</code> <code>Blender</code> <code>BPMN 2.0</code> <code>node:test</code></p>

> [!TIP]
> **Make a mistake on purpose.** Forget the ethanol in the wash buffer, shake the tube too hard or leave out the drying spin. The last station shows what happens to the DNA, and on which page of the handbook this is written.

<table><tr><td width="33%" valign="top"><b>The problem</b><br><br>New staff read a protocol as text and often see the procedure only at the bench, with real samples.</td><td width="33%" valign="top"><b>The lab</b><br><br>reads the text line by line, puts only the tools on the bench that it needs and carries out all steps: how much, how long, how fast, and why.</td><td width="33%" valign="top"><b>Your own text</b><br><br>Paste a protocol of your own. Steps that the program does not know are named. It never shows anything invented.</td></tr></table>

## The protocol and its source

The built-in example is a plasmid miniprep, one of the most common procedures in molecular biology. All 21 steps follow the **[QIAprep Miniprep Handbook](https://www.qiagen.com/en-us/resources/download/kithandbookandprotocol/hb-1206-006-hb-qiaprep-miniprep-0320-ww) of QIAGEN, December 2020, pages 26 and 27**. Every step on the screen carries its number and a link to its page. The three mistakes and their results are described on pages 19 and 36 to 38. The wording is my own, and this page is not from QIAGEN.

## How it works

![BPMN plan of the project](prozess.en.svg)

The plan is a real BPMN 2.0 file: [prozess.en.bpmn](prozess.en.bpmn). It opens, for example, at [bpmn.io](https://demo.bpmn.io/).

## Files and folders

```text
protokoll.js                  reads the text with fixed words and patterns, no AI
miniprep.js                   the example in German and English, with page, reason and the three mistakes
szene.js                      tools and movements in 3D
lupe.js                       the round picture that shows what happens inside the tube
labor.js, index.html          the page
../tests/protokoll.test.mjs   all 21 steps are recognised, every mistake changes exactly one line
```

## Run it

```bash
git clone https://github.com/Anas9-8/Anas9-8.github.io.git
cd Anas9-8.github.io
python -m http.server 8000      # then open http://localhost:8000/labor/
npm test                        # needs Node 24
```

## Limits

- It knows pipetting, mixing, centrifuging, waiting, heating, cooling, transferring and discarding. Other steps are named as not shown.
- The picture inside the tube is a sketch and not to scale.
- It does not replace training at the device or an approved protocol.
- I did not measure whether people learn faster with it.

Built with the help of AI tools. Simple explanation in German, with interview questions: [ERKLAERUNG.md](ERKLAERUNG.md).
