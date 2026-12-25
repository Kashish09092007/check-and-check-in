# Check & Check-in

**Try it: https://kashish09092007.github.io/check-and-check-in/**

A friendly helper for skincare and hair care claims, in English and Hindi. Boond (बूंद), a small water drop, asks what you heard and gives you one short answer with its source.

> **Student draft for Brandstorm 2027.** No health professional has reviewed the answers. This is not medical advice. In an emergency in India, call 112. This is not a L'Oréal product.

## What it does

1. **Check.** Type or tap something you heard, such as "Lemon removes dark spots". Boond answers in one line. The reason, the limits and the source open when you tap them.
2. **Before buying.** One question at a time: is it easy to find near you, and can you use it where you live?
3. **Weeks later.** Tell Boond if you still use the product. If you stopped, it asks why and suggests one next step. It also says when a change can be expected, where a trusted source gives a time.

If none of our sources covers a claim, Boond says: "We recommend you consult a dermatologist before trying it."

## Two versions

| | Website | Computer version |
|---|---|---|
| Where | The link above | Your own computer |
| AI | None | Live AI, with your own Groq key |
| What you type | Stays in your browser | Sent to Groq only when you ask the AI. A few search words may go to MedlinePlus and PubMed |
| Screenshots of posts | No | Yes, read on your computer |

On a phone, the website can be added to the home screen. It has no offline copy, so a corrected answer reaches everyone the next time they open it.

## Run the computer version

You need [Node.js 22 or later](https://nodejs.org).

```
git clone https://github.com/Kashish09092007/check-and-check-in.git
cd check-and-check-in/app
npm install
npm run build
npm start
```

Then open http://127.0.0.1:8790. On Windows you can double-click `app/start.cmd` instead.

It works without a key, with the live AI off. To switch the AI on:

1. Get a key from [Groq](https://console.groq.com/keys).
2. In `app`, copy `.env.example` and name the copy `.env`.
3. Paste your key after `GROQ_API_KEY=`, save, and start again.

Git ignores `.env`. Never put a key in any other file.

## What the AI does, and what it does not do

- It finds the claim in a post you paste. You confirm it before you see an answer.
- It finds the reason in your own words when you stopped using something. You can change it.
- It picks one of our own answers for a question, or restates a passage from MedlinePlus or PubMed with the exact quote.
- It does **not** write the answers to claims. Those are fixed text, each with a source.
- Clear emergency words are checked on your computer first, before anything is sent. The check can miss some.

The live AI has been tried only with a stand-in, not yet with the real service.

## Sources

The answers link to pages from the US FDA and FTC, the American Academy of Dermatology, the NHS, WHO, IADVL, ICMR, Mayo Clinic, the US National Institutes of Health and others. Every answer shows its own link. The short quotes belong to their publishers.

The numbers in the brand view are made up, to show the idea.

## Files

- `index.html`, `manifest.webmanifest` and the icons: the public website.
- `app/`: the source. `npm run build` makes the computer version, and the website page in `app/website/`.
  - `page.html`, `words.json`, `friendly.json`, `timing.json`: the page, its words and the times.
  - `claim/`: the claim checker and its cards. `follow/`: the check-in.
  - `assistant/`: Boond.
  - `cloud/`: a small server that could give the website live AI without showing a key. It is not switched on.
- `npm test` checks everything with a stand-in AI and needs no key.
