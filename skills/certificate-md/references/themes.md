# Themes

Five themes. Each one draws its own border, seal or badge in SVG and CSS, so no image files are needed. Each certificate is one landscape page, A4 or US Letter.

Show the user three of them with `preview` before rendering the full batch.

## engraved: Engraved classic

- Look: ivory paper, a banknote-style guilloche border of interlaced sine strands, rosette medallions in the corners, a faint rosette watermark, Cormorant Garamond in small caps, the name in oxblood italic.
- Seal: a guilloche medallion between the signatures with the issuer's initials (or `seal.center`). `"seal": false` hides it.
- Good for: courses, bootcamps, professional training, formal awards.
- Signatures: typed in Pinyon Script, or an image.

## minimal: Modern minimal

- Look: off-white paper, a hairline header with the check number, a large Instrument Serif name, a single vermilion dot by the title, and a footer grid for date, time and signatures.
- Seal: none. The logo sits next to the issuer.
- Good for: workshops, design studios, conferences, internal training.
- Note: the layout is left-aligned. Right-to-left names still read right to left.

## terminal: Hackathon terminal

- Look: a dark phosphor screen with a dot grid and faint scan lines, a ruler frame with corner brackets, JetBrains Mono, a glowing name with a block cursor, and a `key ..... value` table for date, hours and check ID.
- Seal: none.
- Good for: hackathons, game jams, meetups, coding clubs.
- Print: it prints a dark background, so it uses more ink. Suggest it for PDF or screen sharing, or pick another theme for paper.

## kids: Kids' award

- Look: a scalloped border in four bright colours, confetti in the margins, a rounded Fredoka title with each letter in a different colour, a wavy line under the name, and a rosette badge with ribbons.
- Seal: the badge. Its ring shows `seal.text` (or the issuer) and the year.
- Good for: kids' clubs, camps, classrooms, sports days, reading challenges.
- Tip: short, warm text works best. "This award goes to" as `intro`, and "for {{achievement}}" as `description`.

## diploma: Academic diploma

- Look: warm paper, a heavy outer rule with a diamond chain band, notched inner rules with red fleurons, a blackletter issuer name (UnifrakturMaguntia), EB Garamond text, and a gold starburst seal with red ribbons.
- Seal: ring text from `seal.text` (or the issuer) and the year; the centre shows `seal.center` or the initials.
- Good for: schools, academies, long courses, graduation-style awards.
- Note: blackletter has no Arabic or Chinese letters. Non-Latin issuer names fall back to a serif.

## Choosing three to preview

Start with the first choice for the audience, then add one formal and one contrasting option.

| Audience | Preview these |
| --- | --- |
| Course or training | `engraved`, `minimal`, `diploma` |
| Workshop or studio | `minimal`, `engraved`, `terminal` |
| Hackathon or meetup | `terminal`, `minimal`, `engraved` |
| Kids | `kids`, `engraved`, `minimal` |
| School or diploma | `diploma`, `engraved`, `minimal` |

## Fonts and scripts

Themes link Google Fonts and fall back to local fonts offline. Each theme also loads a matching Arabic font (Amiri, Noto Naskh Arabic, Noto Sans Arabic or Baloo Bhaijaan 2) and a Chinese font (Noto Serif SC or Noto Sans SC). Browsers only download them when a name needs them.
