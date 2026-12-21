// Editorial selections, grouped by listening era. Years are original releases, not reissues.
const albums=`Rumours|Fleetwood Mac|1977|1bt6q2SruMsBtcerNVtpZB
Sticky Fingers|The Rolling Stones|1971|192SXTtkShFKcmAIZGkSBY
Dire Straits|Dire Straits|1978|2rCS6Xwx32V27pvgFzLzlT
Abbey Road|The Beatles|1969|0ETFjACtuP2ADo6LFhL6HN
Transformer|Lou Reed|1972|5SqbMEyAt8332ISGiLX0St
What's Going On|Marvin Gaye|1971|2v6ANhWhZBUKkg6pJJBs3B
Blue|Joni Mitchell|1971|1vz94WpXDVYIEGja8cjFNa
Bridge over Troubled Water|Simon & Garfunkel|1970|0JwHz5SSvpYWuuCNbtYZoV
Exodus|Bob Marley & The Wailers|1977|2mBbV0Ad6B4ydHMZlzAY7S
Saturday Night Fever|Bee Gees|1977|6kFmH2VMMFaUrK4QhY4hLi

Brothers in Arms|Dire Straits|1985|6Pz06FAaeym0JSqVqIkN56
Face Value|Phil Collins|1981|1cM3r0WQZWNkCpEbmFjLln
Colour by Numbers|Culture Club|1983|51NPMfa9QfxsYtqzcB2VfY
Like a Prayer|Madonna|1989|48AGkmM7iO4jrELRnNZGPV
Thriller|Michael Jackson|1982|2ANVost0y2y52ema1E9xAZ
Back in Black|AC/DC|1980|6mUdeDZCsExyJLMdAfDuwh
Sweet Dreams (Are Made of This)|Eurythmics|1983|5jNDWA19BJbE24x1UUJGRY
Speak & Spell|Depeche Mode|1981|56wOOCoxJuiUh2bo67ydAX
London Calling|The Clash|1979|5sToefz0yoJSOK9jxxUcgY
Please|Pet Shop Boys|1986|0AwBxVtsvLVwmaVwwe5beS

Definitely Maybe|Oasis|1994|3F7qb5AiQdWxuMgSyQ9zyg
Parklife|Blur|1994|0YS25Dr3hMtMFlVTfuvzl4
Different Class|Pulp|1995|0rsgAaSfoND3OLUTMGmMhQ
Urban Hymns|The Verve|1997|2okCg9scHue9GNELoB8U9g
You've Come a Long Way, Baby|Fatboy Slim|1998|2ELLu16F9TTREQuU4OuAnN
The Fat of the Land|The Prodigy|1997|4FHd783Gm1k8Fj2JWS34eb
Spice|Spice Girls|1996|3x2jF7blR6bFHtk4MccsyJ
Travelling Without Moving|Jamiroquai|1996|4yrrPNjd9RcqnuDnoEhlER
Moon Safari|Air|1998|206GTDefY2qRMQxYXmfb0a
The Score|Fugees|1996|7m1r9h3wfPRm3Iv8uvq9vQ

Oracular Spectacular|MGMT|2007|6mm1Skz3JE6AXneya9Nyiv
Franz Ferdinand|Franz Ferdinand|2004|03akiuheNt5mJqltALnalP
Back to Black|Amy Winehouse|2006|0E4xv5gPjykrwBgBZzI8XG
A Rush of Blood to the Head|Coldplay|2002|0RHX9XECH8IVI3LNgWDpmQ
Fever|Kylie Minogue|2001|4WnLzmBgzwpotgPqqoIW9t
Lungs|Florence + The Machine|2009|1rLLyY5p6HXNl2lKzINWp5
Discovery|Daft Punk|2001|2noRn2Aes5aoNVsU6iWThc
Graduation|Kanye West|2007|4SZko61aMnmgvNhfhgTuD3
Favourite Worst Nightmare|Arctic Monkeys|2007|1XkGORuUX2QGOEIL4EbJKm
A Grand Don't Come for Free|The Streets|2004|4ZN0OxobNnRjukjbrZuDGV

This Wasn't Meant for You Anyway|Lola Young|2024|3uTpTaMOynCYKV5AtgeO2U
Short n' Sweet|Sabrina Carpenter|2024|3iPSVi54hsacKKl1xIR2eH
Fireworks & Rollerblades|Benson Boone|2024|168CdR21lfn0TTyw1Pkdcm
Harry's House|Harry Styles|2022|5r36AJ6VOJtp00oxSkBZ5h
IGOR|Tyler, The Creator|2019|5zi7WsKlIiUXv09tbGLKsE
Hollywood's Bleeding|Post Malone|2019|4g1ZRSobMefqF6nelkgibi
After Hours|The Weeknd|2020|4yP0hdKOZPNshxUOjY0cZj
Future Nostalgia|Dua Lipa|2020|7fJJK56U9fHixgO0HQkhtI
Seventeen Going Under|Sam Fender|2021|4FKOLaEGqA7ZFYYW5r4X9z
Split Decision|Dave & Central Cee|2023|0On7uutIu9rZRvP9aJbMog`.split('\n\n').map(era=>era.split('\n').map(line=>line.split('|')));
