# Mid-sized stations: the page now follows their station maps

December 13th 2026. John asked Claude to use its own judgement on the remaining stations where National Rail's station
map and the page disagreed (198, from `mid-maps-2026-12-09.md` and `mid-maps-2026-12-13.md`). Four helpers wrote each
map reading in the strict shape (`exits-2026-12-09/strict-*.json`); `to_strict.py` puts them into the build. Busiest first.
Every sentence below is generated; nothing here was checked at a station.

- Changed on the page: 106 stations (part 1).
- Held back, page unchanged: 90 stations (part 2), with the reason.
- Skipped by the helpers: Grantham (the wrong map) and Southport (no platform numbers).

## 1. Changed

1. **Highbury & Islington** (HHY)
   - Was: At Highbury & Islington, the exits are by platforms 1 and 4.
   - Now: At Highbury & Islington, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to the Highbury Corner exit.
2. **Liverpool Central** (LVC)
   - Was: At Liverpool Central, there’s an exit by each platform.
   - Now: At Liverpool Central, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to the city centre exit.
3. **London Blackfriars** (BFR)
   - Was: At London Blackfriars, there are exits by platforms 1 and 4.
   - Now: At London Blackfriars, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is down from the platform to the north exit.
4. **Abbey Wood** (ABW)
   - Was: At Abbey Wood, there are exits by platforms 1 and 4.
   - Now: At Abbey Wood, there’s an exit by platform 3.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to the Harrow Manorway exit.
5. **London Marylebone** (MYB)
   - Was: At London Marylebone, there are exits by platforms 1 and 2.
   - Now: At London Marylebone, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
6. **London Fenchurch Street** (FST)
   - Was: At London Fenchurch Street, there are exits by platforms 1 and 3.
   - Now: At London Fenchurch Street, the exits are off the concourse.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
7. **Richmond (London)** (RMD)
   - Was: At Richmond (London), the exits are by platforms 2 and 4.
   - Now: At Richmond (London), the exit is by platform 2.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to the Quadrant, coming down from the bridge by platform 2.
8. **London Cannon Street** (CST)
   - Was: At London Cannon Street, there are exits by platforms 1 and 4.
   - Now: At London Cannon Street, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
9. **Moorfields** (MRF)
   - Was: At Moorfields, both exits are by platform 3.
   - Now: At Moorfields, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to Old Hall Street.
10. **London Waterloo East** (WAE)
   - Was: At London Waterloo East, there are two exits by platform D.
   - Now: At London Waterloo East, the exits are off the concourse.
   - For example, exit A: Your train is due into platform A. The exits are across the concourse at the end of the platform.
11. **Manchester Oxford Road** (MCO)
   - Was: At Manchester Oxford Road, there are exits by platforms 1, 4 and 5.
   - Now: At Manchester Oxford Road, the exit is by platform 4.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Station Approach.
12. **Willesden Junction** (WIJ)
   - Was: At Willesden Junction, both exits are by platform 4.
   - Now: At Willesden Junction, the exits aren’t on the platforms themselves.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to the station approach.
13. **Forest Gate** (FOG)
   - Was: At Forest Gate, the exit is by the station building on platform 1.
   - Now: At Forest Gate, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to Woodgrange Road.
14. **Bromley South** (BMS)
   - Was: At Bromley South, the exit is by the station building on platform 3.
   - Now: At Bromley South, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to High Street.
15. **Denmark Hill** (DMK)
   - Was: At Denmark Hill, there are exits by platforms 1 and 4.
   - Now: At Denmark Hill, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to the Champion Park exit.
16. **Balham** (BAL)
   - Was: At Balham, there are exits by platforms 1 and 2.
   - Now: At Balham, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway, where you can turn either way: to Balham Station Road, or to Oakmead Road. The Oakmead Road exit is open from Monday to Friday, peak times only.
17. **Shenfield** (SNF)
   - Was: At Shenfield, the exit is by the station building on platform 5.
   - Now: At Shenfield, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to Hutton Road.
18. **Dalston Junction** (DLJ)
   - Was: At Dalston Junction, there are two exits by platform 1.
   - Now: At Dalston Junction, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to the shopping centre exit.
19. **Manchester Airport** (MIA)
   - Was: At Manchester Airport, there are three exits by platform 1.
   - Now: At Manchester Airport, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
20. **Earlsfield** (EAD)
   - Was: At Earlsfield, both exits are by platform 3.
   - Now: At Earlsfield, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to Garratt Lane.
21. **Upminster** (UPM)
   - Was: At Upminster, there’s an exit by platform 1.
   - Now: At Upminster, there’s an exit by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit on Access Road is right there.
22. **Dartford** (DFD)
   - Was: At Dartford, the exits are by platforms 1 and 3.
   - Now: At Dartford, the exit is by platform 1.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to the town centre exit, coming down from the bridge by platform 3.
23. **Twickenham** (TWI)
   - Was: At Twickenham, both exits are by platform 2.
   - Now: At Twickenham, there’s an exit by platform 2.
   - For example, exit 2: Your train is due into platform 2. The way out from the platform leads to the town centre exit.
24. **Sutton (London)** (SUO)
   - Was: At Sutton (London), there’s an exit by platform 4.
   - Now: At Sutton (London), the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. Go up to the footbridge and come down by platform 4 for High Street or the car park.
25. **Manor Park** (MNP)
   - Was: At Manor Park, the exit is by the station building on platform 2.
   - Now: At Manor Park, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Station Road, coming down from the bridge by platform 2.
26. **Maryland** (MYL)
   - Was: At Maryland, there are exits by platforms 1 and 4.
   - Now: At Maryland, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Leytonstone High Road.
27. **Seven Kings** (SVK)
   - Was: At Seven Kings, the exit is by the station building on platform 1.
   - Now: At Seven Kings, both exits are by platform 2.
   - For example, exit 1: Your train is due into platform 1. Go up to the footbridge, where you can turn either way: to Station Road, or to Cameron Road.
28. **West Croydon** (WCY)
   - Was: At West Croydon, the exits are by platforms 3 and 4.
   - Now: At West Croydon, there’s an exit by platform 4.
   - For example, exit 1: Your train is due into platform 1. The North End exit is right there, or you can go over the footbridge for Station Road.
29. **Sevenoaks** (SEV)
   - Was: At Sevenoaks, the exits are by platforms 1 and 4.
   - Now: At Sevenoaks, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to London Road.
30. **West Drayton** (WDT)
   - Was: At West Drayton, there’s an exit by platform 1.
   - Now: At West Drayton, every platform reaches the exits over the footbridge.
   - For example, exit 2: Your train is due into platform 2. Go up to the footbridge, where you can turn either way: to Station Approach, or to Warwick Road.
31. **Ipswich** (IPS)
   - Was: At Ipswich, the exits are by platforms 2 and 3.
   - Now: At Ipswich, the exit is by platform 2.
   - For example, exit 1: Your train is due into platform 1. The exit on Burrell Road is right there.
32. **Raynes Park** (RAY)
   - Was: At Raynes Park, there are two exits by platform 1.
   - Now: At Raynes Park, both exits are by platform 1.
   - For example, exit 1: Your train is due into platform 1. The way out is down from the platform to Coombe Lane.
33. **Birmingham Snow Hill** (BSW)
   - Was: At Birmingham Snow Hill, the exit is by platform 1.
   - Now: At Birmingham Snow Hill, there’s an exit by platform 1.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to Colmore Row.
34. **Epsom (Surrey)** (EPS)
   - Was: At Epsom (Surrey), both exits are by platform 1.
   - Now: At Epsom (Surrey), the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway, where you can turn either way: to the shopping centre exit, or to the car park.
35. **Haymarket** (HYM)
   - Was: At Haymarket, there are two exits by platform 1.
   - Now: At Haymarket, the exits are up above the platforms.
   - For example, exit 0: Your train is due into platform 0, so you’ll want the footbridge to the A8.
36. **Bolton** (BON)
   - Was: At Bolton, the exits are by platforms 4 and 5.
   - Now: At Bolton, there’s an exit by platform 4.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Newport Street.
37. **Bishops Stortford** (BIS)
   - Was: At Bishops Stortford, the exits are by platforms 1 and 3.
   - Now: At Bishops Stortford, the exits are by platforms 1 and 3.
   - For example, exit 1: Your train is due into platform 1. The exit on Dane Street is right there, or you can go over the footbridge for the car park.
38. **Darlington** (DAR)
   - Was: At Darlington, there are two exits by platform 4.
   - Now: At Darlington, there’s an exit by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit on Victoria Road is right there, or you can go over the footbridge for Neasham Road.
39. **Hackney Downs** (HAC)
   - Was: At Hackney Downs, there’s an exit by each platform.
   - Now: At Hackney Downs, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to Dalston Lane.
40. **Canonbury** (CNN)
   - Was: At Canonbury, the exits are by platforms 1 and 2.
   - Now: At Canonbury, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Wallace Road.
41. **Crystal Palace** (CYP)
   - Was: At Crystal Palace, the exits are by platforms 2, 3 and 5.
   - Now: At Crystal Palace, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Station Road, coming down from the bridge by platform 2.
42. **Stratford International** (SFA)
   - Was: At Stratford International, the exits are by platforms 1 and 4.
   - Now: At Stratford International, the exits are up above the platforms.
   - For example, exit 2: Your train is due into platform 2. The way out is up from the platform to International Way.
43. **Lewes** (LWS)
   - Was: At Lewes, the exits are by platforms 1 and 2.
   - Now: At Lewes, there’s an exit by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit to the car park is right there.
44. **West Ealing** (WEA)
   - Was: At West Ealing, the exit is by platform 5.
   - Now: At West Ealing, the exit is by platform 5.
   - For example, exit 4: Your train is due into platform 4, so you’ll want the footbridge to Manor Road.
45. **Leamington Spa** (LMS)
   - Was: At Leamington Spa, the exits are by platforms 1 and 2.
   - Now: At Leamington Spa, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to Old Warwick Road.
46. **Gospel Oak** (GPO)
   - Was: At Gospel Oak, the exit is by platform 1.
   - Now: At Gospel Oak, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to Mansfield Road.
47. **Herne Hill** (HNH)
   - Was: At Herne Hill, both exits are by platform 1.
   - Now: At Herne Hill, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is down from the platform to Railton Road.
48. **Potters Bar** (PBR)
   - Was: At Potters Bar, the exits are by platforms 2 and 4.
   - Now: At Potters Bar, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway and come up by platform 2 for Station Close or the car park.
49. **Horsham** (HRH)
   - Was: At Horsham, the exits are by platforms 1 and 3.
   - Now: At Horsham, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. Go up to the footbridge and come down by platform 3 for North Street or Station Road.
50. **Shrewsbury** (SHR)
   - Was: At Shrewsbury, the exit is by platform 3.
   - Now: At Shrewsbury, both exits are by platform 3.
   - For example, exit 3: Your train is due into platform 3. The Castle Foregate exit is right there.
51. **Enfield Town** (ENF)
   - Was: At Enfield Town, the exit is by the station building on platform 1.
   - Now: At Enfield Town, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
52. **Norbury** (NRB)
   - Was: At Norbury, the exit is by platform 1.
   - Now: At Norbury, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway, where you can turn either way: to London Road, or to the car park.
53. **Barnes** (BNS)
   - Was: At Barnes, there’s an exit by each platform.
   - Now: At Barnes, the exits are by platforms 1 and 4.
   - For example, exit 1: Your train is due into platform 1. The exit on Station Road is right there, or you can go over the footbridge for Rocks Lane.
54. **Elephant & Castle** (EPH)
   - Was: At Elephant & Castle, there are exits by platforms 1 and 4.
   - Now: At Elephant & Castle, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is down from the platform to Elephant Road.
55. **Bradford Interchange** (BDI)
   - Was: At Bradford Interchange, the exit is by the station building on platform 1.
   - Now: At Bradford Interchange, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
56. **Rochester** (RTR)
   - Was: At Rochester, there’s an exit by each platform.
   - Now: At Rochester, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is down from the platform to the car park.
57. **Hove** (HOV)
   - Was: At Hove, every platform reaches the exit over the footbridge.
   - Now: At Hove, the exit is by platform 3.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to Station Approach, coming up from the subway by platform 3.
58. **Cardiff Queen Street** (CDQ)
   - Was: At Cardiff Queen Street, both exits are by platform 5.
   - Now: At Cardiff Queen Street, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to the shopping centre exit.
59. **Alexandra Palace** (AAP)
   - Was: At Alexandra Palace, the exit is by the station building on platform 1.
   - Now: At Alexandra Palace, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Buckingham Road.
60. **Weybridge** (WYB)
   - Was: At Weybridge, there’s an exit by each platform.
   - Now: At Weybridge, the exits are by platforms 1 and 3.
   - For example, exit 1: Your train is due into platform 1. Go up to the footbridge, where you can turn either way: to Station Approach, or to the long stay car park.
61. **Hanwell** (HAN)
   - Was: At Hanwell, the exit is by platform 3.
   - Now: At Hanwell, the exits are down below the platforms.
   - For example, exit 2: Your train is due into platform 2. Go down to the subway, where you can turn either way: to Station Approach, or to Campbell Road.
62. **Hemel Hempstead** (HML)
   - Was: At Hemel Hempstead, the exits are by platforms 1 and 4.
   - Now: At Hemel Hempstead, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to London Road, coming up from the subway by platform 4.
63. **Birkenhead Hamilton Square** (BKQ)
   - Was: At Birkenhead Hamilton Square, the exit is by the station building on platform 1.
   - Now: At Birkenhead Hamilton Square, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to Hamilton Street.
64. **Portsmouth & Southsea** (PMS)
   - Was: At Portsmouth & Southsea, the exits are by platforms 1 and 4.
   - Now: At Portsmouth & Southsea, the exits are off the concourse.
   - For example, exit 1: Your train is due into platform 1. The way out is down from the platform to the university exit.
65. **Cambridge North** (CMB)
   - Was: At Cambridge North, the exit is by the station building on platform 1.
   - Now: At Cambridge North, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to the square.
66. **Hunts Cross** (HNX)
   - Was: At Hunts Cross, the exit is by the station building on platform 1.
   - Now: At Hunts Cross, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Speke Road.
67. **Wigan North Western** (WGN)
   - Was: At Wigan North Western, the exit is by the station building on platform 1.
   - Now: At Wigan North Western, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to the Wallgate exit.
68. **St Mary Cray** (SMY)
   - Was: At St Mary Cray, the exits are by platforms 1 and 4.
   - Now: At St Mary Cray, both exits are by platform 1.
   - For example, exit 1: Your train is due into platform 1. Go up to the footbridge and come down by platform 4 for Furzehill Square or the car park.
69. **Radlett** (RDT)
   - Was: At Radlett, both exits are by platform 4.
   - Now: At Radlett, the exits are by platforms 1 and 4.
   - For example, exit 1: Your train is due into platform 1. The exit on Beaumont Gate is right there, or you can go over the footbridge for Station Approach.
70. **Bushey** (BSH)
   - Was: At Bushey, the exit is by platform 1.
   - Now: At Bushey, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway, where you can turn either way: to Eastbury Road, or to Pinner Road.
71. **Oxted** (OXT)
   - Was: At Oxted, the exits are by platforms 1 and 2.
   - Now: At Oxted, the exits are by platforms 1 and 2.
   - For example, exit 1: Your train is due into platform 1. The exit to the car park is right there, or you can go through the subway for the hospital exit.
72. **Preston Park** (PRP)
   - Was: At Preston Park, there’s an exit by each platform.
   - Now: At Preston Park, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway and come up by platform 3 for Woodside Avenue or Station Road.
73. **West Byfleet** (WBY)
   - Was: At West Byfleet, the exits are by platforms 1 and 3.
   - Now: At West Byfleet, there’s an exit by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit on Station Road is right there, or you can go over the footbridge for Station Approach.
74. **Hendon** (HEN)
   - Was: At Hendon, the exit is by platform 1.
   - Now: At Hendon, both exits are by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit on Access Road is right there.
75. **Motherwell** (MTH)
   - Was: At Motherwell, the exits are by platforms 1 and 2.
   - Now: At Motherwell, the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to the town centre exit.
76. **Bognor Regis** (BOG)
   - Was: At Bognor Regis, there’s an exit by each platform.
   - Now: At Bognor Regis, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
77. **Newark Northgate** (NNG)
   - Was: At Newark Northgate, the exit is by platform 1.
   - Now: At Newark Northgate, the exit is by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit to the car park is right there.
78. **Dover Priory** (DVP)
   - Was: At Dover Priory, both exits are by platform 1.
   - Now: At Dover Priory, the exit is by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit on Station Approach is right there.
79. **Barnham** (BAA)
   - Was: At Barnham, the exit is by platform 3.
   - Now: At Barnham, there’s an exit by platform 3.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway, where you can turn either way: to Yapton Road (subway), or to Yapton Road, coming up from the subway by platform 3.
80. **St Margarets (London)** (SMG)
   - Was: At St Margarets (London), there’s an exit by each platform.
   - Now: At St Margarets (London), the exits are up above the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to St Margarets Road.
81. **Lichfield Trent Valley** (LTV)
   - Was: At Lichfield Trent Valley, the exit is by the station building on platform 1.
   - Now: At Lichfield Trent Valley, there’s an exit by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit to the car park is right there.
82. **Perth** (PTH)
   - Was: At Perth, the exit is by platform 3.
   - Now: At Perth, there’s an exit by platform 4.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to Kings Place, or the footbridge to the car park.
83. **Clacton-on-Sea** (CLT)
   - Was: At Clacton-on-Sea, the exit is by the station building on platform 4.
   - Now: At Clacton-on-Sea, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
84. **Kent House** (KTH)
   - Was: At Kent House, the exit is by platform 4.
   - Now: At Kent House, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway, where you can turn either way: to the car park, or to Station Approach Road.
85. **Four Oaks** (FOK)
   - Was: At Four Oaks, the exits are by platforms 1 and 3.
   - Now: At Four Oaks, there’s an exit by each platform.
   - For example, exit 1: Your train is due into platform 1. The exit to the car park is right there, or you can go over the footbridge for Lichfield Road.
86. **Worcestershire Parkway** (WOP)
   - Was: At Worcestershire Parkway, the exit is by the station building on platform 1.
   - Now: At Worcestershire Parkway, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. The way out is down from the platform to the car park.
87. **Northfield** (NFD)
   - Was: At Northfield, there’s an exit by platform 1.
   - Now: At Northfield, there’s an exit by each platform.
   - For example, exit 1: Your train is due into platform 1. The exit to the car park is right there, or you can go through the subway for Station Road.
88. **Wakefield Kirkgate** (WKK)
   - Was: At Wakefield Kirkgate, every platform reaches the exits over the footbridge.
   - Now: At Wakefield Kirkgate, the exit is by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit to the car park is right there.
89. **Helensburgh Central** (HLC)
   - Was: At Helensburgh Central, there’s an exit by platform 1.
   - Now: At Helensburgh Central, the exits are by platforms 1 and 3.
   - For example, exit 1: Your train is due into platform 1. The exit on Princes Street East (ticket hall) is right there.
90. **Shoeburyness** (SRY)
   - Was: At Shoeburyness, the exit is by the station building on platform 2.
   - Now: At Shoeburyness, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
91. **Barrhead** (BRR)
   - Was: At Barrhead, the exits are by platforms 1 and 2.
   - Now: At Barrhead, there are exits by platforms 1 and 2.
   - For example, exit 1: Your train is due into platform 1. The way out is down from the platform to Carlibar Road.
92. **Purley Oaks** (PUO)
   - Was: At Purley Oaks, the exits are by platforms 1 and 4.
   - Now: At Purley Oaks, the exits are down below the platforms.
   - For example, exit 3: Your train is due into platform 3. Go down to the subway and come up by platform 1 for Brantwood Road or Purley Oaks Road.
93. **Dumbarton Central** (DBC)
   - Was: At Dumbarton Central, the exits are by platforms 1 and 2.
   - Now: At Dumbarton Central, the exits are down below the platforms.
   - For example, exit 1: Your train is due into platform 1. Go down to the subway and come up by platform 2 for Bankend Road or the town centre exit.
94. **Barnt Green** (BTG)
   - Was: At Barnt Green, the exits are by platforms 1, 2 and 4.
   - Now: At Barnt Green, the exits are by platforms 1 and 4.
   - For example, exit 1: Your train is due into platform 1. The exit on Fiery Hill Road is right there, or you can go over the footbridge for the car park.
95. **Okehampton** (OKE)
   - Was: At Okehampton, there’s an exit by each platform.
   - Now: At Okehampton, both exits are by platform 3.
   - For example, exit 3: Your train is due into platform 3. The exit on Approach Road is right there.
96. **Brookmans Park** (BPK)
   - Was: At Brookmans Park, the exit is by platform 4.
   - Now: At Brookmans Park, both exits are by platform 4.
   - For example, exit 1: Your train is due into platform 1. Go up to the footbridge and come down by platform 4 for Station Close or Station Road.
97. **Cholsey** (CHO)
   - Was: At Cholsey, the exit is by platform 4.
   - Now: At Cholsey, the exit is by platform 4.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the subway to Westfield Road, coming up from the subway by platform 4.
98. **Edge Hill** (EDG)
   - Was: At Edge Hill, the exits are by platforms 1 and 3.
   - Now: At Edge Hill, the exit is by platform 1.
   - For example, exit 1: Your train is due into platform 1. The exit on Tunnel Road is right there.
99. **Roby** (ROB)
   - Was: At Roby, there’s an exit by each platform.
   - Now: At Roby, there’s an exit by each platform.
   - For example, exit 1: Your train is due into platform 1. The exit on Church Road is right there, or you can go through the subway for Station Road.
100. **Church Fenton** (CHF)
   - Was: At Church Fenton, there’s an exit by platform 1.
   - Now: At Church Fenton, every platform reaches the exits over the footbridge.
   - For example, exit 1: Your train is due into platform 1. Go up to the footbridge, where you can turn either way: to Station Road, or to the car park.
101. **Tattenham Corner** (TAT)
   - Was: At Tattenham Corner, the exit is by the station building on platform 3.
   - Now: At Tattenham Corner, every platform leads to the concourse, where the exits are.
   - For example, exit 1: Your train is due into platform 1. The exits are across the concourse at the end of the platform.
102. **Shawford** (SHW)
   - Was: At Shawford, the exit is by platform 1.
   - Now: At Shawford, the exits aren’t on the platforms themselves.
   - For example, exit 1: Your train is due into platform 1. The way out is up from the platform to the car park.
103. **Greenford** (GFD)
   - Was: At Greenford, the exit is by platform 1.
   - Now: At Greenford, the exits are down below the platforms.
   - For example, exit 2: Your train is due into platform 2, so you’ll want the subway to Oldfield Lane North.
104. **West Allerton** (WSA)
   - Was: At West Allerton, the exit is by platform 4.
   - Now: At West Allerton, the exit is by platform 4.
   - For example, exit 4: Your train is due into platform 4, so you’ll want the footbridge to Booker Avenue.
105. **Acton Bridge (Cheshire)** (ACB)
   - Was: At Acton Bridge (Cheshire), the exit is by the station building on platform 1.
   - Now: At Acton Bridge (Cheshire), the exit is by platform 1.
   - For example, exit 1: Your train is due into platform 1, so you’ll want the footbridge to Station Hill.
106. **Ravenglass for Eskdale** (RAV)
   - Was: At Ravenglass for Eskdale, the exit is by platform 2.
   - Now: At Ravenglass for Eskdale, there’s an exit by each platform.
   - For example, exit 1: Your train is due into platform 1. The exit on Station Hill is right there.

## 2. Held back (the page as it was)

107. **Farringdon** (ZFD): an unnamed exit.
108. **Whitechapel** (ZLW): would lose the car park exit.
109. **Ealing Broadway** (EAL): John.
110. **Romford** (RMF): would lose the shopping centre exit.
111. **Ilford** (IFD): would lose the town centre exit.
112. **Stansted Airport** (SSD): an unnamed exit.
113. **Hayes & Harlington** (HAY): would lose the shopping centre exit.
114. **Oxford** (OXF): John.
115. **Surbiton** (SUR): would lose the car park exit.
116. **Coventry** (COV): would lose the bus station exit.
117. **Woking** (WOK): would lose the car park exit.
118. **Peckham Rye** (PMR): would lose the bus station exit.
119. **Wolverhampton** (WVH): an unnamed exit.
120. **Leicester** (LEI): an unnamed exit.
121. **Birmingham International** (BHI): an unnamed exit.
122. **Maidenhead** (MAI): John.
123. **Luton Airport Parkway** (LTN): would lose the car park exit.
124. **Stevenage** (SVG): would lose the town centre exit.
125. **New Cross Gate** (NXG): would lose the car park exit.
126. **Wembley Central** (WMB): an unnamed exit.
127. **Harrow & Wealdstone** (HRW): would lose the car park exit.
128. **Eastbourne** (EBN): would lose the town centre exit.
129. **Colchester** (COL): would lose the city centre exit.
130. **Liverpool James Street** (LVJ): would lose the bus station exit.
131. **Redhill** (RDH): would lose the town centre exit.
132. **Hull** (HUL): an unnamed exit.
133. **Streatham Common** (SRC): an unnamed exit.
134. **Northampton** (NMP): an unnamed exit.
135. **Newport (South Wales)** (NWP): an unnamed exit.
136. **Purley** (PUR): an unnamed exit.
137. **Plymouth** (PLY): an unnamed exit.
138. **Cheshunt** (CHN): an unnamed exit.
139. **Gillingham Kent** (GLM): would lose the car park exit.
140. **Rugby** (RUG): an unnamed exit.
141. **Welwyn Garden City** (WGC): an unnamed exit.
142. **Lancaster** (LAN): an unnamed exit.
143. **Blackpool North** (BPN): would lose the car park exit.
144. **Swansea** (SWA): would lose the city centre exit.
145. **Salisbury** (SAL): would lose the car park exit, the city centre exit.
146. **Chesterfield** (CHD): would lose the town centre exit.
147. **Harlow Town** (HWN): would lose the car park exit.
148. **Mill Hill Broadway** (MIL): an unnamed exit.
149. **Leigh-on-Sea** (LES): an unnamed exit.
150. **Witham** (WTM): would lose the car park exit.
151. **Dundee** (DEE): an unnamed exit.
152. **Bradford Forster Square** (BDQ): would lose the city centre exit.
153. **Swanley** (SAY): would lose the car park exit.
154. **Faversham** (FAV): would lose the car park exit.
155. **Keighley** (KEI): an unnamed exit.
156. **Berkhamsted** (BKM): would lose the car park exit.
157. **Southend Victoria** (SOV): would lose the shopping centre exit.
158. **Truro** (TRU): would lose the city centre exit.
159. **Tamworth** (TAM): an unnamed exit.
160. **Horley** (HOR): would lose the car park exit, the town centre exit.
161. **Blackburn** (BBN): an unnamed exit.
162. **Walsall** (WSL): an unnamed exit.
163. **Flitwick** (FLT): would lose the town centre exit, the bus station exit.
164. **Selhurst** (SRS): an unnamed exit.
165. **Strood (Kent)** (SOO): would lose the town centre exit.
166. **Inverness** (INV): an unnamed exit.
167. **Scarborough** (SCA): would lose the town centre exit.
168. **Ayr** (AYR): would lose the town centre exit.
169. **Wandsworth Common** (WSW): an unnamed exit.
170. **Brockenhurst** (BCU): an unnamed exit.
171. **Ascot (Berks)** (ACT): would lose the car park exit.
172. **Weymouth** (WEY): would lose the car park exit.
173. **Caerphilly** (CPH): would lose the bus station exit.
174. **Wrexham General** (WRX): would lose the stadium exit.
175. **Bromsgrove** (BMV): an unnamed exit.
176. **Wellington (Shropshire)** (WLN): would lose the car park exit.
177. **Filton Abbey Wood** (FIT): an unnamed exit.
178. **Penzance** (PNZ): an unnamed exit.
179. **Retford** (RET): an unnamed exit.
180. **Taplow** (TAP): would lose the car park exit.
181. **Kilmarnock** (KMK): an unnamed exit.
182. **Meridian Water** (MRW): an unnamed exit.
183. **Lowestoft** (LWT): an unnamed exit.
184. **Great Yarmouth** (GYM): an unnamed exit.
185. **Radyr** (RDR): an unnamed exit.
186. **Grimsby Town** (GMB): would lose the town centre exit.
187. **Theale** (THE): John.
188. **Springburn** (SPR): an unnamed exit.
189. **Gourock** (GRK): an unnamed exit.
190. **Goring & Streatley** (GOR): an unnamed exit.
191. **Iver** (IVR): an unnamed exit.
192. **Cleethorpes** (CLE): an unnamed exit.
193. **Holyhead** (HHD): would lose the car park exit.
194. **Oban** (OBN): an unnamed exit.
195. **Aviemore** (AVM): an unnamed exit.
196. **Chappel & Wakes Colne** (CWC): would lose the car park exit.
