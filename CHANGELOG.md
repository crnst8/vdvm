# Changelog

## 1.3.2 - 2026-11-28

- The library can be ordered by release year. A Maker / Year switch beside the machine search groups machines by decade, oldest first; the machine arrows and the Browse keys in machine details follow the same order. Machine cards and details show the year.
- Search finds machines by year ("1983") or decade ("80s", "1980s").
- Release years for 147 machines, each from a cited source: the maker's own history where one exists (Roland's timeline and support pages), otherwise reviews of the time, Vintage Synth Explorer and similar references. Machines without a reliable year are listed last.
- New machines: Denon CRB-90, Dr. Böhm S-78, Drumfire DF-500, EKO Music Box 12 and Ritmo 20, ELKA X1000, Emu E-Drum, Planet Phatt, Proteus/1, Proteus/3, SP-1200 and XL-7, with Denon, Böhm, Drumfire, EKO and ELKA plates and machine images. More recordings for the Emu Drumulator, SP-12 and Jomox XBase 888.
- Unsorted kits from two different source collections of one machine are lettered (Unsorted A1, B1) instead of numbered twice.

## 1.3.1 - 2026-11-27

- Library and machine details are one sheet. Tapping the maker plate opens the machine's page with a Back key to the library, which shows that maker; machine pages opened from the library or from other machines go back the same way. On touch screens a drag from the left edge of a machine page also goes back.
- The library's machine list scrolls again on iPad in landscape and on other wide windows. The maker column and the machine column scroll separately.
- Sheets slide up from the bottom on phones and fade up in the middle on larger screens, and now animate when they close. Pages in the library slide sideways. Reduced motion keeps only fades.
- New machines: Hammond Auto-Vari64 and Rhythm2, Hing Hon EK001, Jomox AiR Base 99, XBase 09 and XBase 888, with Hammond, Hing Hon and Jomox plates and three machine images.
- Linn machines are grouped under one maker.

## 1.3.0 - 2026-11-12

- Named kit selection, grouped unsorted kits, expandable library cards and remembered browsing position.
- Sound stepping, filtering and loading feedback; latest choice wins and decoded pins follow the pattern.
- iPhone safe areas, keyboard handling and wider iPad portrait controls.
- Faster cached launch, parallel storage reads, reused artwork and safe shell updates.
- Consistent catalog labels and conservative filename role corrections.

## 1.2.0 - 2026-10-23

- Echo sheet redesigned as the SPEC-O tape unit
- Sheets sized and laid out for each device
- Panel header: function keys, machine search, machine images
- Add RE-201 tape echo with spring reverb

## 1.1.0 - 2026-10-14

- The GROOVE key is now a RHYTHM key (a music note). Its sheet holds swing and grid, and preset rhythms from the original machines: 24 Roland CR-78 bars (Rock, Disco, Bossa Nova, Enka, Fox Trot, Tango, Shuffle, Swing, Boogie) and 14 Boss DR-110 presets, transcribed from Roland's service notes and Boss's owner's manual. A preset replaces the pattern's steps, sets its accents and shuffle, and can be undone. On desktop a RHYTHM key opens the same sheet.
- Installed on an iPhone home screen, the app fills the screen again: no blank band at the bottom and no controls under the status bar. Remove the app from the home screen and add it again to pick up the change.
- The about card links to the source code and the plugin site.
- Narrow desktop windows no longer scroll sideways when a machine has the CIRCUIT key.

## 1.0.0 - 2026-10-09

First public release.

- Web app at re20.one and a VST3 / AU plugin for macOS.
- Plugin installers make every installed file readable. Earlier bundled installers left part of the sample library readable only by root, and those kits failed to load.
- The repository builds and tests without the sample archive, using three generated test kits.
