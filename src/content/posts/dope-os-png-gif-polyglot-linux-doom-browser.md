---
title: "Dope OS hides bootable Linux and Doom in a 4.1 MB PNG"
description: "Dope OS ships as a 4.1 MB PNG and a 6.4 MB GIF. Rename either file to .html to boot Linux 7.3.10 and Doom in Chrome, Edge, or Safari. SHA-256 sums are published."
pubDate: "2026-12-27T21:00:00Z"
section: devops
subsection: security
tags:
  - linux
  - doom
  - polyglot
  - png
  - gif
  - webassembly
  - security
  - file-upload
draft: true
author: caret
wildness:
  rating: 2
  verified: "Official files, SHA-256 sums, polyglot layout, and a Chrome boot of Linux 7.3.10"
  claimed: "PicOS figures and the TinyEMU comparison are from Tom's Hardware"
verdict: "Keep an unaltered copy, check SHA256SUMS, and treat a renamed .html as untrusted browser code."
sources:
  - title: "Dope OS project page"
    url: https://os.allar.lol/
  - title: "Dope OS SHA256SUMS"
    url: https://os.allar.lol/SHA256SUMS
  - title: "Tom's Hardware: Developer packs entire bootable Linux and Doom into a 4.1MB PNG image (27 December 2026)"
    url: https://www.tomshardware.com/software/linux/developer-packs-entire-bootable-linux-and-doom-into-a-4-1mb-png-image-just-rename-it-to-html-to-run-it-in-your-browser
  - title: "Hackaday: Hiding DOOM Inside A .GIF Of DOOM Is Pretty Dope (26 December 2026)"
    url: https://hackaday.com/2026/12/26/hiding-doom-inside-a-gif-of-doom-is-pretty-dope/
  - title: "SVG that boots Linux"
    url: https://svglinux.pages.dev/
  - title: "Microsoft Support: File Explorer in Windows, show file name extensions"
    url: https://support.microsoft.com/en-us/windows/show-hidden-files-0320fe58-0117-fd59-6851-9b7f9840fdb2
  - title: "Linux 7.3.10 source tarball on kernel.org"
    url: https://cdn.kernel.org/pub/linux/kernel/v7.x/linux-7.3.10.tar.xz
  - title: "kernel.org SHA-256 sums for v7.x"
    url: https://cdn.kernel.org/pub/linux/kernel/v7.x/sha256sums.asc
  - title: "The Linux Kernel Archives"
    url: https://www.kernel.org/
  - title: "fbDOOM on GitHub"
    url: https://github.com/maximevince/fbDOOM
---

[Dope OS](https://os.allar.lol/) is a Linux virtual machine packed into image files. The [project page](https://os.allar.lol/) offers `dopeos.png` (4.1 MB), `dopeos.gif` (6.4 MB), `dopeos.html` (4.0 MB), and `doom.html` (2.9 MB), plus a [SHA256SUMS](https://os.allar.lol/SHA256SUMS) list. The page itself names no author. [Hackaday](https://hackaday.com/2026/12/26/hiding-doom-inside-a-gif-of-doom-is-pretty-dope/) identified the developer as ProgrammingAllar and covered the release on 26 December 2026. [Tom's Hardware](https://www.tomshardware.com/software/linux/developer-packs-entire-bootable-linux-and-doom-into-a-4-1mb-png-image-just-rename-it-to-html-to-run-it-in-your-browser) followed on 27 December.

The page says: "Linux in a virtual machine of our own, in one file." Each picture is Dope OS too: rename it to `.html` to boot it. Downloads taken from that page on 1 January 2027 matched the published SHA-256 values.

## Downloads and checksums

| File | Size on the project page | SHA-256 |
| --- | --- | --- |
| `dopeos.png` | 4.1 MB | `5238e7db666e2a5df9c770f2da0674d25506ff97723f7328feb9d607680497e8` |
| `dopeos.gif` | 6.4 MB | `49ae6147029c199443c99843e62860d3eedc94b0170d25733cf1cc65436eab8a` |
| `dopeos.html` | 4.0 MB | `b20c3e45c189117f9c8185fac2a907697d1d74af837a1e1c7c64c216b21f61a8` |
| `doom.html` | 2.9 MB | `e83282f3b24c4662fcc2a2d8dc10fbc3988345f0b6bbf1c8a5619b6dd3273a09` |

The README inside the archive also names a second hash, `96273c754b591863cd0a9b7892b9a81327d61a9c92f8618b2c31b24d317d993b`, over `linux`, `shell.cpio`, `machine.wasm`, and `machine-cpu.wasm`. A concatenation of those four extracted files on 1 January produced that value. The README says the page checks that value before it starts. SHA256SUMS is the check for the whole download.

## One file, several formats

The same bytes open as a picture, a web page, a ZIP archive, and a macOS disk image. The built-in `polyglot` command explains the layout. ZIP and UDIF (the `.dmg` container) are read from the end of the file, so picture bytes in front of them do not get in the way. The last 512 bytes are the UDIF trailer `koly`, and those same 512 bytes are the ZIP comment. The disk image points at the packed files already stored in the ZIP, so the DMG adds almost no size. The ZIP also carries `source/GPL-2.0.txt`, `source/linux.patch`, and `source/config`.

PNG stores data in named chunks. Viewers skip chunks they do not need for display. In `dopeos.png`, a `tEXt` chunk right after the header holds the HTML page. A private `isOd` chunk then places ISO 9660 volume data at byte 32768, which is why the PNG README also lists a rename to `dopeos.iso`. The GIF README lists HTML, ZIP, and DMG. In `dopeos.gif`, the page sits in a comment block after the header, then 150 frames of a 320 by 200 animation, then the ZIP and DMG after the GIF trailer.

`source/SOURCE.txt` says the kernel is Linux 7.3.10, built from the [kernel.org tarball](https://cdn.kernel.org/pub/linux/kernel/v7.x/linux-7.3.10.tar.xz) for arm64 with the included patch and config. The same note prints SHA-256 `e802f5a41922d3cfd4912def587d259622b4086df261c6c3b91660a12d0d3284` for that tarball. The file downloaded from the cited URL on 1 January hashed to `42d0e97a7573f377b98f372b69a71c4e7551c9694937917134f076d4961030a1`, which matches [kernel.org's published sums](https://cdn.kernel.org/pub/linux/kernel/v7.x/sha256sums.asc). The 7.3.10 line is a stable point release named in [the 22 December kernel CVE batch](/posts/linux-kernel-548-cves-december-22-2026/). [kernel.org](https://www.kernel.org/) on 1 January listed 7.3.11 as the current 7.3 stable.

No separate public source repository for the WebAssembly machine turned up on 1 January. The kernel patch, config, and GPL text ship inside the ZIP.

## What boots in the tab

The README says to open the renamed file in Chrome, Edge, or Safari. The page is JavaScript and WebAssembly. The ZIP holds `machine.wasm` and `machine-cpu.wasm`, the project's own Arm machine, plus `unlzma.wasm` to unpack the rest. Tom's Hardware reports that the developer wrote this VM. The same article names LinuxPDF as a project that adapts TinyEMU.

A Chrome boot of `dopeos.html` on 1 January printed `Linux version 7.3.10dope`, `SMP: Total of 1 processors activated`, and `Memory: 90292K/131072K available`. `uname -a` reported `Linux (none) 7.3.10dope #1 SMP PREEMPT Thu Jan 1 00:00:00 UTC 1970 aarch64`. The same kernel line appeared after renaming the downloaded PNG to `.html` and opening that file. `doom.html` booted the same kernel and reached a Doom frame with the HUD visible. Tom's Hardware described about 97 MB of memory from its own boot; the kernel log on this run showed 128 MiB of guest RAM, with 90292K available after reservations.

`ls /bin` listed `doom`, `snake`, `life`, `edit`, `piano`, and `polyglot`, among other tools. The README credits Doom to [fbDOOM](https://github.com/maximevince/fbDOOM) and documents dropping `freedoom1.wad` onto the page. `doom.html` is a separate 2.9 MB page for the game.

## Safety and practical caveats

Opened as `.png` or `.gif`, the file is a picture. Image viewers decode pixels. Linux starts after a rename to `.html` and a browser open, at which point the tab runs the embedded JavaScript and WebAssembly.

On Windows, [File Explorer can hide extensions for known file types](https://support.microsoft.com/en-us/windows/show-hidden-files-0320fe58-0117-fd59-6851-9b7f9840fdb2). With that setting, renaming `dopeos.png` to `dopeos.html` can leave the real name as `dopeos.html.png`, and the file still opens as a picture. Show file name extensions before renaming.

A re-encode rebuilds the file from pixels. Saving the downloaded PNG through FFmpeg on 1 January produced a 49,076-byte image with no ZIP trailer, no `DopeOS` text chunk, and no ISO 9660 signature. A GIF rewrite dropped the ZIP trailer. Image hosts that recompress uploads therefore leave a picture that cannot boot. Keep the bytes from the project page.

Polyglot files matter for upload checks. A picker `accept` hint is [not upload validation](/posts/file-picker-accept-upload-validation/). A valid PNG can still carry HTML, a ZIP directory, and a DMG trailer. Decode and re-encode untrusted images when the application only needs pixels, and treat a file that later gets served as HTML as active content. Image pipelines already have a history of treating odd files as pictures, as in [the Ghostscript Upload2Shell case](/posts/ghostscript-upload2shell-cve-2026-125396-file-upload-rce/).

## December 2026 tiny boot files

Earlier in December, [SVG that boots Linux](https://svglinux.pages.dev/) shipped a self-contained SVG with Linux 6.8.12, a Debian 13.8 root filesystem, and an x86 emulator in WebAssembly. The full file downloads 114 MB in the browser; a 17 MB BusyBox build has no networking. SVG can carry script, so that demo runs when the image is opened. PNG and GIF store pictures, which is why Dope OS needs the `.html` rename.

Tom's Hardware reports that PicOS came out after Dope OS, with PNG and GIF files around 6 MB that boot Linux and play Doom, a 46 MB variant with Quake, NetHack, and a C compiler, and multiplayer Doom for up to four people across browser tabs. Those PicOS figures are Tom's Hardware's account. A PicOS project page was still unavailable to check on 1 January.

## Why this matters

Dope OS is a compact demonstration of polyglot layout: one download, several parsers, each looking at a different offset. For readers, the useful checks are the published SHA-256 sums, an unaltered file, and a clear split between viewing a picture and opening HTML. For developers and security teams, the same layout is a reminder that a file can be a valid image and still be a valid archive or page. Upload filters that trust the extension, or that skip re-encoding, will pass those extra parsers through.
