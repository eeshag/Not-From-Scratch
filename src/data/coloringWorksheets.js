// Vector coloring worksheets defined in an 800x600 world coordinate system.
// Regions are ordered back-to-front so foreground shapes naturally occlude
// background shapes when filled, and reverse-order hit-testing selects the
// topmost shape under the pointer.

function regularStarPath(cx, cy, outerR, innerR, points = 5, startAngleDeg = -90) {
  const coords = []
  const step = Math.PI / points
  const start = (startAngleDeg * Math.PI) / 180
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = start + i * step
    const x = +(cx + Math.cos(angle) * r).toFixed(1)
    const y = +(cy + Math.sin(angle) * r).toFixed(1)
    coords.push(`${i === 0 ? 'M' : 'L'} ${x} ${y}`)
  }
  return `${coords.join(' ')} Z`
}

function circlePath(cx, cy, r) {
  return `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)} A ${r} ${r} 0 1 0 ${(cx + r).toFixed(1)} ${cy.toFixed(1)} A ${r} ${r} 0 1 0 ${(cx - r).toFixed(1)} ${cy.toFixed(1)} Z`
}

function ellipsePath(cx, cy, rx, ry) {
  return `M ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} A ${rx} ${ry} 0 1 0 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)} A ${rx} ${ry} 0 1 0 ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Z`
}

function roundedRectPath(x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2)
  return [
    `M ${x + rr} ${y}`,
    `H ${x + w - rr}`,
    `Q ${x + w} ${y} ${x + w} ${y + rr}`,
    `V ${y + h - rr}`,
    `Q ${x + w} ${y + h} ${x + w - rr} ${y + h}`,
    `H ${x + rr}`,
    `Q ${x} ${y + h} ${x} ${y + h - rr}`,
    `V ${y + rr}`,
    `Q ${x} ${y} ${x + rr} ${y}`,
    'Z',
  ].join(' ')
}

function rotatedPetalPath(cx, cy, angleDeg, innerDist, length, halfWidth) {
  const rad = (angleDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const pt = (along, perp) => [
    +(cx + along * cos - perp * sin).toFixed(1),
    +(cy + along * sin + perp * cos).toFixed(1),
  ]

  const [sx, sy] = pt(innerDist, 0)
  const [c1x, c1y] = pt(innerDist + length * 0.35, -halfWidth)
  const [c2x, c2y] = pt(innerDist + length * 0.85, -halfWidth * 0.85)
  const [tx, ty] = pt(innerDist + length, 0)
  const [c3x, c3y] = pt(innerDist + length * 0.85, halfWidth * 0.85)
  const [c4x, c4y] = pt(innerDist + length * 0.35, halfWidth)

  return `M ${sx} ${sy} C ${c1x} ${c1y} ${c2x} ${c2y} ${tx} ${ty} C ${c3x} ${c3y} ${c4x} ${c4y} ${sx} ${sy} Z`
}

function rotatedTrianglePath(cx, cy, angleDeg, innerDist, outerDist, halfBase) {
  const rad = (angleDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const pt = (along, perp) => [
    +(cx + along * cos - perp * sin).toFixed(1),
    +(cy + along * sin + perp * cos).toFixed(1),
  ]

  const [ax, ay] = pt(innerDist, -halfBase)
  const [bx, by] = pt(outerDist, 0)
  const [px, py] = pt(innerDist, halfBase)
  return `M ${ax} ${ay} L ${bx} ${by} L ${px} ${py} Z`
}

function buildSunnyGarden() {
  const sunCx = 148
  const sunCy = 132
  const sunRays = Array.from({ length: 8 }, (_, index) => ({
    id: `sun-ray-${index}`,
    label: `Sun ray ${index + 1}`,
    path: rotatedTrianglePath(sunCx, sunCy, index * 45, 58, 92, 13),
  }))

  const flowerCx = 465
  const flowerCy = 295
  const flowerPetals = Array.from({ length: 6 }, (_, index) => ({
    id: `flower-petal-${index}`,
    label: `Flower petal ${index + 1}`,
    path: rotatedPetalPath(flowerCx, flowerCy, index * 60 - 90, 26, 86, 44),
  }))

  return {
    id: 'sunny-garden',
    name: 'Sunny Garden',
    width: 800,
    height: 600,
    regions: [
      { id: 'sky', label: 'Sky', path: 'M 28 28 H 772 V 572 H 28 Z' },
      {
        id: 'back-hill',
        label: 'Far hill',
        path: 'M 28 430 Q 220 330 430 415 Q 610 475 772 385 V 572 H 28 Z',
      },
      {
        id: 'front-hill',
        label: 'Front meadow',
        path: 'M 28 468 Q 210 420 390 468 Q 585 520 772 448 V 572 H 28 Z',
      },
      ...sunRays,
      { id: 'sun-face', label: 'Sun', path: circlePath(sunCx, sunCy, 50) },
      {
        id: 'cloud-left',
        label: 'Cloud 1',
        path: 'M 332 152 H 498 C 520 152 534 136 532 118 C 530 100 513 88 494 92 C 488 68 462 56 438 66 C 424 52 396 54 385 74 C 362 72 344 88 344 108 C 324 112 316 130 322 142 C 325 148 328 152 332 152 Z',
      },
      {
        id: 'cloud-right',
        label: 'Cloud 2',
        path: 'M 594 176 H 718 C 734 176 744 164 742 150 C 740 138 727 130 714 133 C 708 115 688 108 672 116 C 660 106 640 108 632 124 C 614 123 600 135 600 150 C 586 154 582 176 594 176 Z',
      },
      // Flower stem & leaves
      {
        id: 'flower-stem',
        label: 'Flower stem',
        path: 'M 456 340 Q 450 430 456 520 H 474 Q 468 430 474 340 Z',
      },
      {
        id: 'flower-leaf-left',
        label: 'Left leaf',
        path: 'M 458 446 C 412 440 374 410 364 384 C 398 380 438 398 460 426 Z',
      },
      {
        id: 'flower-leaf-right',
        label: 'Right leaf',
        path: 'M 472 466 C 518 456 558 424 568 396 C 534 394 494 412 470 444 Z',
      },
      ...flowerPetals,
      { id: 'flower-center', label: 'Flower center', path: circlePath(flowerCx, flowerCy, 42) },
      // Small tulip on the left
      { id: 'tulip-stem', label: 'Tulip stem', path: 'M 176 420 H 190 V 525 H 176 Z' },
      {
        id: 'tulip-leaf',
        label: 'Tulip leaf',
        path: 'M 188 492 C 224 484 248 458 252 436 C 224 438 200 454 188 474 Z',
      },
      {
        id: 'tulip-head',
        label: 'Tulip blossom',
        path: 'M 142 366 L 164 384 L 183 354 L 202 384 L 224 366 C 228 408 210 432 183 432 C 156 432 138 408 142 366 Z',
      },
      // Butterfly
      {
        id: 'butterfly-wing-tl',
        label: 'Top left wing',
        path: 'M 656 266 C 618 218 574 224 578 262 C 580 284 614 294 656 286 Z',
      },
      {
        id: 'butterfly-wing-tr',
        label: 'Top right wing',
        path: 'M 672 266 C 710 218 754 224 750 262 C 748 284 714 294 672 286 Z',
      },
      {
        id: 'butterfly-wing-bl',
        label: 'Bottom left wing',
        path: 'M 656 290 C 618 294 596 322 612 342 C 626 358 652 338 658 308 Z',
      },
      {
        id: 'butterfly-wing-br',
        label: 'Bottom right wing',
        path: 'M 672 290 C 710 294 732 322 716 342 C 702 358 676 338 670 308 Z',
      },
      { id: 'butterfly-body', label: 'Butterfly body', path: ellipsePath(664, 290, 10, 34) },
      { id: 'butterfly-head', label: 'Butterfly head', path: circlePath(664, 248, 12) },
    ],
    details: [
      // Sun face
      { type: 'fill', path: circlePath(132, 124, 4.5) },
      { type: 'fill', path: circlePath(164, 124, 4.5) },
      { type: 'stroke', path: 'M 130 144 Q 148 160 166 144' },
      // Flower face
      { type: 'fill', path: circlePath(451, 288, 4.5) },
      { type: 'fill', path: circlePath(479, 288, 4.5) },
      { type: 'stroke', path: 'M 449 306 Q 465 320 481 306' },
      // Butterfly antennae
      { type: 'stroke', path: 'M 658 238 Q 644 216 634 220' },
      { type: 'stroke', path: 'M 670 238 Q 684 216 694 220' },
      // Leaf veins
      { type: 'stroke', path: 'M 452 434 Q 416 414 382 396' },
      { type: 'stroke', path: 'M 476 454 Q 514 434 548 412' },
    ],
  }
}

function buildSpaceRocket() {
  return {
    id: 'space-rocket',
    name: 'Space Rocket',
    width: 800,
    height: 600,
    regions: [
      { id: 'space-bg', label: 'Outer space', path: 'M 28 28 H 772 V 572 H 28 Z' },
      // Ringed planet (top left)
      { id: 'planet-body', label: 'Planet', path: circlePath(158, 162, 58) },
      {
        id: 'planet-ring',
        label: 'Planet ring',
        path: 'M 74 176 C 64 156 108 134 158 144 C 208 154 252 152 242 170 C 232 190 190 196 154 190 C 118 184 82 194 74 176 Z',
      },
      // Moon (bottom right)
      { id: 'moon-body', label: 'Moon', path: circlePath(652, 456, 72) },
      { id: 'moon-crater-1', label: 'Moon crater 1', path: circlePath(628, 434, 16) },
      { id: 'moon-crater-2', label: 'Moon crater 2', path: circlePath(678, 472, 12) },
      { id: 'moon-crater-3', label: 'Moon crater 3', path: circlePath(634, 488, 9) },
      // Stars
      { id: 'star-1', label: 'Big star 1', path: regularStarPath(666, 134, 40, 18, 5) },
      { id: 'star-2', label: 'Star 2', path: regularStarPath(146, 424, 34, 15, 5) },
      { id: 'star-3', label: 'Small star 3', path: regularStarPath(264, 96, 22, 10, 5) },
      { id: 'star-4', label: 'Small star 4', path: regularStarPath(556, 232, 24, 11, 5) },
      { id: 'star-5', label: 'Small star 5', path: regularStarPath(224, 502, 22, 10, 5) },
      // Rocket flames
      {
        id: 'flame-outer',
        label: 'Outer flame',
        path: 'M 364 434 C 350 486 376 534 400 554 C 424 534 450 486 436 434 Z',
      },
      {
        id: 'flame-inner',
        label: 'Inner flame',
        path: 'M 380 434 C 374 470 388 498 400 512 C 412 498 426 470 420 434 Z',
      },
      // Rocket fins
      {
        id: 'fin-left',
        label: 'Left fin',
        path: 'M 332 332 C 286 356 268 404 274 452 L 340 420 Z',
      },
      {
        id: 'fin-right',
        label: 'Right fin',
        path: 'M 468 332 C 514 356 532 404 526 452 L 460 420 Z',
      },
      // Rocket thruster
      {
        id: 'thruster',
        label: 'Thruster',
        path: 'M 358 416 H 442 L 430 442 H 370 Z',
      },
      // Rocket body sections
      {
        id: 'rocket-body',
        label: 'Rocket body',
        path: 'M 342 186 C 324 252 324 344 346 416 H 454 C 476 344 476 252 458 186 Z',
      },
      {
        id: 'rocket-stripe',
        label: 'Rocket stripe',
        path: 'M 334 356 H 466 L 458 390 H 342 Z',
      },
      {
        id: 'rocket-nose',
        label: 'Rocket nose cone',
        path: 'M 400 72 C 368 106 350 144 342 186 H 458 C 450 144 432 106 400 72 Z',
      },
      // Center fin
      {
        id: 'fin-center',
        label: 'Center fin',
        path: 'M 390 364 H 410 L 414 436 H 386 Z',
      },
      // Porthole window
      { id: 'window-frame', label: 'Window frame', path: circlePath(400, 268, 42) },
      { id: 'window-glass', label: 'Window glass', path: circlePath(400, 268, 28) },
    ],
    details: [
      { type: 'stroke', path: 'M 384 256 A 18 18 0 0 1 404 248' },
      { type: 'fill', path: circlePath(522, 92, 4) },
      { type: 'fill', path: circlePath(714, 272, 4) },
      { type: 'fill', path: circlePath(92, 294, 4) },
      { type: 'fill', path: circlePath(524, 520, 4) },
    ],
  }
}

function buildCozyCastle() {
  return {
    id: 'cozy-castle',
    name: 'Cozy Castle',
    width: 800,
    height: 600,
    regions: [
      { id: 'castle-sky', label: 'Sky', path: 'M 28 28 H 772 V 572 H 28 Z' },
      {
        id: 'castle-hill',
        label: 'Green hill',
        path: 'M 28 460 Q 220 418 400 448 Q 590 478 772 438 V 572 H 28 Z',
      },
      {
        id: 'castle-path',
        label: 'Castle path',
        path: 'M 358 466 C 344 506 312 536 286 572 H 514 C 482 534 452 504 442 466 Z',
      },
      // Clouds
      {
        id: 'castle-cloud-1',
        label: 'Left cloud',
        path: 'M 80 144 H 204 C 218 144 228 134 226 122 C 224 110 212 104 200 107 C 194 90 176 82 160 90 C 148 80 128 84 122 98 C 104 98 92 108 92 122 C 78 124 72 144 80 144 Z',
      },
      {
        id: 'castle-cloud-2',
        label: 'Right cloud',
        path: 'M 588 134 H 712 C 726 134 736 124 734 112 C 732 100 720 94 708 97 C 702 80 684 72 668 80 C 656 70 636 74 630 88 C 612 88 600 98 600 112 C 586 114 580 134 588 134 Z',
      },
      // Flags
      { id: 'flag-left', label: 'Left flag', path: 'M 218 118 L 274 134 L 218 150 Z' },
      { id: 'flag-center', label: 'Center flag', path: 'M 400 62 L 462 78 L 400 94 Z' },
      { id: 'flag-right', label: 'Right flag', path: 'M 582 118 L 638 134 L 582 150 Z' },
      // Center tall tower
      { id: 'center-tower', label: 'Center tower', path: 'M 332 190 H 468 V 330 H 332 Z' },
      { id: 'center-roof', label: 'Center roof', path: 'M 314 190 L 400 96 L 486 190 Z' },
      // Main castle wall with battlements
      {
        id: 'castle-wall',
        label: 'Main wall',
        path: 'M 262 308 H 294 V 330 H 326 V 308 H 362 V 330 H 394 V 308 H 430 V 330 H 462 V 308 H 498 V 330 H 538 V 468 H 262 Z',
      },
      // Left tower & roof
      { id: 'left-tower', label: 'Left tower', path: 'M 164 242 H 272 V 468 H 164 Z' },
      { id: 'left-roof', label: 'Left roof', path: 'M 148 242 L 218 152 L 288 242 Z' },
      // Right tower & roof
      { id: 'right-tower', label: 'Right tower', path: 'M 528 242 H 636 V 468 H 528 Z' },
      { id: 'right-roof', label: 'Right roof', path: 'M 512 242 L 582 152 L 652 242 Z' },
      // Door & windows
      {
        id: 'castle-door',
        label: 'Castle gate',
        path: 'M 356 468 V 400 A 44 44 0 0 1 444 400 V 468 Z',
      },
      {
        id: 'window-center',
        label: 'Center window',
        path: 'M 378 274 V 236 A 22 22 0 0 1 422 236 V 274 Z',
      },
      {
        id: 'window-left-top',
        label: 'Left tower window',
        path: 'M 198 334 V 298 A 20 20 0 0 1 238 298 V 334 Z',
      },
      {
        id: 'window-right-top',
        label: 'Right tower window',
        path: 'M 562 334 V 298 A 20 20 0 0 1 602 298 V 334 Z',
      },
      // Bushes beside castle
      {
        id: 'bush-left',
        label: 'Left bush',
        path: 'M 86 474 C 86 446 112 432 134 442 C 148 424 182 430 186 454 C 198 456 204 468 200 474 Z',
      },
      {
        id: 'bush-right',
        label: 'Right bush',
        path: 'M 600 474 C 596 466 604 454 616 452 C 622 428 656 424 670 442 C 692 434 716 448 714 474 Z',
      },
    ],
    details: [
      // Flagpoles
      { type: 'stroke', path: 'M 218 152 V 114' },
      { type: 'stroke', path: 'M 400 96 V 58' },
      { type: 'stroke', path: 'M 582 152 V 114' },
      // Gate planks & handle
      { type: 'stroke', path: 'M 400 356 V 468' },
      { type: 'stroke', path: 'M 378 362 V 468' },
      { type: 'stroke', path: 'M 422 362 V 468' },
      { type: 'fill', path: circlePath(390, 424, 4) },
      { type: 'fill', path: circlePath(410, 424, 4) },
      // Window mullions
      { type: 'stroke', path: 'M 400 214 V 274' },
      { type: 'stroke', path: 'M 378 248 H 422' },
      { type: 'stroke', path: 'M 218 278 V 334' },
      { type: 'stroke', path: 'M 582 278 V 334' },
    ],
  }
}

function buildHappyCat() {
  return {
    id: 'happy-cat',
    name: 'Happy Cat',
    width: 800,
    height: 600,
    regions: [
      { id: 'cat-bg', label: 'Backdrop', path: roundedRectPath(28, 28, 744, 544, 24) },
      { id: 'cat-rug', label: 'Floor mat', path: ellipsePath(400, 502, 270, 54) },
      // Curly tail
      {
        id: 'cat-tail',
        label: 'Tail',
        path: 'M 470 434 C 550 438 614 390 606 322 C 600 278 552 268 544 300 C 538 324 568 334 574 316 C 580 344 548 398 470 398 Z',
      },
      // Body & belly
      {
        id: 'cat-body',
        label: 'Cat body',
        path: 'M 294 494 C 282 406 312 322 396 322 C 480 322 510 406 498 494 Z',
      },
      { id: 'cat-belly', label: 'Belly patch', path: ellipsePath(396, 434, 56, 56) },
      // Paws
      { id: 'paw-left', label: 'Left paw', path: ellipsePath(344, 496, 36, 22) },
      { id: 'paw-right', label: 'Right paw', path: ellipsePath(448, 496, 36, 22) },
      // Collar & bell
      {
        id: 'cat-collar',
        label: 'Collar',
        path: 'M 326 326 Q 396 356 466 326 L 460 352 Q 396 382 332 352 Z',
      },
      { id: 'cat-bell', label: 'Collar bell', path: circlePath(396, 368, 17) },
      // Ears
      {
        id: 'ear-left-outer',
        label: 'Left ear',
        path: 'M 278 190 L 254 84 L 352 134 Z',
      },
      {
        id: 'ear-left-inner',
        label: 'Left inner ear',
        path: 'M 284 176 L 272 110 L 334 142 Z',
      },
      {
        id: 'ear-right-outer',
        label: 'Right ear',
        path: 'M 514 190 L 538 84 L 440 134 Z',
      },
      {
        id: 'ear-right-inner',
        label: 'Right inner ear',
        path: 'M 508 176 L 520 110 L 458 142 Z',
      },
      // Head & face details
      { id: 'cat-head', label: 'Cat head', path: ellipsePath(396, 228, 128, 108) },
      { id: 'cheek-left', label: 'Left cheek', path: circlePath(318, 256, 20) },
      { id: 'cheek-right', label: 'Right cheek', path: circlePath(474, 256, 20) },
      {
        id: 'cat-nose',
        label: 'Nose',
        path: 'M 380 242 H 412 L 396 260 Z',
      },
      // Yarn ball
      { id: 'yarn-ball', label: 'Ball of yarn', path: circlePath(180, 456, 52) },
      // Floating hearts
      {
        id: 'heart-left',
        label: 'Left heart',
        path: 'M 150 202 C 150 176 112 172 112 202 C 112 228 150 248 150 258 C 150 248 188 228 188 202 C 188 172 150 176 150 202 Z',
      },
      {
        id: 'heart-right',
        label: 'Right heart',
        path: 'M 656 178 C 656 156 624 152 624 178 C 624 200 656 218 656 226 C 656 218 688 200 688 178 C 688 152 656 156 656 178 Z',
      },
    ],
    details: [
      // Eyes
      { type: 'fill', path: circlePath(346, 214, 11) },
      { type: 'fill', path: circlePath(446, 214, 11) },
      // Cat smile
      { type: 'stroke', path: 'M 396 260 V 274' },
      { type: 'stroke', path: 'M 366 276 Q 381 292 396 274 Q 411 292 426 276' },
      // Whiskers
      { type: 'stroke', path: 'M 294 236 L 222 224' },
      { type: 'stroke', path: 'M 290 252 L 218 256' },
      { type: 'stroke', path: 'M 298 268 L 228 286' },
      { type: 'stroke', path: 'M 498 236 L 570 224' },
      { type: 'stroke', path: 'M 502 252 L 574 256' },
      { type: 'stroke', path: 'M 494 268 L 564 286' },
      // Forehead stripes
      { type: 'stroke', path: 'M 374 126 V 156' },
      { type: 'stroke', path: 'M 396 122 V 162' },
      { type: 'stroke', path: 'M 418 126 V 156' },
      // Yarn texture & trailing string
      { type: 'stroke', path: 'M 142 426 Q 186 446 218 424' },
      { type: 'stroke', path: 'M 134 460 Q 184 480 226 456' },
      { type: 'stroke', path: 'M 156 410 Q 168 456 150 498' },
      { type: 'stroke', path: 'M 224 482 Q 262 508 292 496' },
      // Paw toes
      { type: 'stroke', path: 'M 332 490 V 512' },
      { type: 'stroke', path: 'M 354 490 V 512' },
      { type: 'stroke', path: 'M 438 490 V 512' },
      { type: 'stroke', path: 'M 460 490 V 512' },
    ],
  }
}

function buildUnderTheSea() {
  return {
    id: 'under-the-sea',
    name: 'Under the Sea',
    width: 800,
    height: 600,
    regions: [
      { id: 'ocean-water', label: 'Ocean water', path: 'M 28 28 H 772 V 572 H 28 Z' },
      {
        id: 'sea-floor',
        label: 'Sandy floor',
        path: 'M 28 486 Q 210 448 400 482 Q 590 514 772 468 V 572 H 28 Z',
      },
      // Seaweed stalks
      {
        id: 'seaweed-left-1',
        label: 'Seaweed 1',
        path: 'M 86 492 C 62 426 110 384 86 318 C 118 332 132 384 114 434 C 106 458 114 480 112 492 Z',
      },
      {
        id: 'seaweed-left-2',
        label: 'Seaweed 2',
        path: 'M 146 496 C 172 440 132 400 156 346 C 186 364 196 416 176 462 L 172 496 Z',
      },
      {
        id: 'seaweed-right',
        label: 'Right seaweed',
        path: 'M 684 492 C 656 426 708 378 684 312 C 718 332 734 388 714 446 L 710 492 Z',
      },
      // Coral on right
      {
        id: 'coral',
        label: 'Coral',
        path: 'M 578 504 V 448 C 556 446 544 426 552 408 C 562 392 582 402 584 422 V 382 C 584 362 612 362 612 382 V 420 C 618 398 642 396 648 414 C 654 432 636 448 614 448 V 504 Z',
      },
      // Starfish on sand
      {
        id: 'starfish',
        label: 'Starfish',
        path: regularStarPath(264, 514, 50, 23, 5, -18),
      },
      // Seashell on sand
      {
        id: 'seashell',
        label: 'Seashell',
        path: 'M 476 522 C 454 484 476 444 514 444 C 552 444 574 484 552 522 L 538 538 H 490 Z',
      },
      // Bubbles
      { id: 'bubble-1', label: 'Bubble 1', path: circlePath(184, 178, 28) },
      { id: 'bubble-2', label: 'Bubble 2', path: circlePath(232, 122, 18) },
      { id: 'bubble-3', label: 'Bubble 3', path: circlePath(152, 114, 14) },
      { id: 'bubble-4', label: 'Bubble 4', path: circlePath(644, 136, 24) },
      { id: 'bubble-5', label: 'Bubble 5', path: circlePath(692, 190, 16) },
      // Big friendly fish
      {
        id: 'fish-tail',
        label: 'Fish tail',
        path: 'M 484 268 C 538 220 584 184 606 188 C 588 232 588 304 606 348 C 584 352 538 316 484 268 Z',
      },
      {
        id: 'fish-top-fin',
        label: 'Top fin',
        path: 'M 328 190 C 362 126 436 128 456 196 Z',
      },
      {
        id: 'fish-bottom-fin',
        label: 'Bottom fin',
        path: 'M 358 344 C 378 394 432 396 446 340 Z',
      },
      {
        id: 'fish-body',
        label: 'Fish body',
        path: 'M 218 268 C 254 184 426 168 502 268 C 426 368 254 352 218 268 Z',
      },
      {
        id: 'fish-stripe-1',
        label: 'Fish stripe 1',
        path: 'M 332 192 C 350 242 350 294 332 344 L 368 346 C 386 294 386 242 368 190 Z',
      },
      {
        id: 'fish-stripe-2',
        label: 'Fish stripe 2',
        path: 'M 404 198 C 420 244 420 292 404 338 L 436 330 C 452 290 452 246 436 206 Z',
      },
      {
        id: 'fish-side-fin',
        label: 'Side fin',
        path: 'M 314 282 C 344 274 374 294 366 320 C 356 334 322 324 314 282 Z',
      },
      { id: 'fish-eye-white', label: 'Fish eye', path: circlePath(284, 248, 20) },
    ],
    details: [
      { type: 'fill', path: circlePath(278, 246, 9) },
      { type: 'stroke', path: 'M 232 286 Q 258 302 286 286' },
      // Bubble shines
      { type: 'stroke', path: 'M 172 168 A 14 14 0 0 1 188 160' },
      { type: 'stroke', path: 'M 634 128 A 12 12 0 0 1 648 122' },
      // Seashell ribs
      { type: 'stroke', path: 'M 514 446 V 534' },
      { type: 'stroke', path: 'M 494 454 L 502 534' },
      { type: 'stroke', path: 'M 534 454 L 526 534' },
    ],
  }
}

function buildGeometricMandala() {
  const cx = 400
  const cy = 300
  const regions = [
    { id: 'mandala-bg', label: 'Page background', path: roundedRectPath(28, 28, 744, 544, 24) },
    { id: 'ring-outer', label: 'Outer ring', path: circlePath(cx, cy, 242) },
  ]

  // 12 outer petals
  for (let i = 0; i < 12; i += 1) {
    regions.push({
      id: `outer-petal-${i}`,
      label: `Outer petal ${i + 1}`,
      path: rotatedPetalPath(cx, cy, i * 30, 134, 102, 34),
    })
  }

  // 12 alternating outer diamonds
  for (let i = 0; i < 12; i += 1) {
    regions.push({
      id: `outer-spike-${i}`,
      label: `Outer spike ${i + 1}`,
      path: rotatedTrianglePath(cx, cy, i * 30 + 15, 166, 224, 14),
    })
  }

  regions.push({ id: 'ring-mid', label: 'Middle ring', path: circlePath(cx, cy, 142) })

  // 8 middle petals
  for (let i = 0; i < 8; i += 1) {
    regions.push({
      id: `mid-petal-${i}`,
      label: `Middle petal ${i + 1}`,
      path: rotatedPetalPath(cx, cy, i * 45, 58, 80, 32),
    })
  }

  // 8 inner dots around center
  for (let i = 0; i < 8; i += 1) {
    const angle = ((i * 45 + 22.5) * Math.PI) / 180
    const dotX = +(cx + Math.cos(angle) * 96).toFixed(1)
    const dotY = +(cy + Math.sin(angle) * 96).toFixed(1)
    regions.push({
      id: `mid-dot-${i}`,
      label: `Circle gem ${i + 1}`,
      path: circlePath(dotX, dotY, 13),
    })
  }

  regions.push({ id: 'ring-inner', label: 'Inner ring', path: circlePath(cx, cy, 62) })
  regions.push({
    id: 'center-star',
    label: 'Center star',
    path: regularStarPath(cx, cy, 52, 24, 8, -90),
  })
  regions.push({ id: 'center-core', label: 'Center core', path: circlePath(cx, cy, 18) })

  // Corner decorative petals
  const corners = [
    { id: 'tl', x: 102, y: 102, angle: 45 },
    { id: 'tr', x: 698, y: 102, angle: 135 },
    { id: 'br', x: 698, y: 498, angle: 225 },
    { id: 'bl', x: 102, y: 498, angle: 315 },
  ]
  corners.forEach((corner) => {
    regions.push({
      id: `corner-${corner.id}-leaf-a`,
      label: `Corner petal ${corner.id.toUpperCase()} A`,
      path: rotatedPetalPath(corner.x, corner.y, corner.angle - 28, 8, 62, 20),
    })
    regions.push({
      id: `corner-${corner.id}-leaf-b`,
      label: `Corner petal ${corner.id.toUpperCase()} B`,
      path: rotatedPetalPath(corner.x, corner.y, corner.angle + 28, 8, 62, 20),
    })
    regions.push({
      id: `corner-${corner.id}-dot`,
      label: `Corner gem ${corner.id.toUpperCase()}`,
      path: circlePath(corner.x, corner.y, 18),
    })
  })

  return {
    id: 'geometric-mandala',
    name: 'Mandala',
    width: 800,
    height: 600,
    regions,
    details: [],
  }
}

export const COLORING_WORKSHEETS = [
  buildSunnyGarden(),
  buildSpaceRocket(),
  buildCozyCastle(),
  buildHappyCat(),
  buildUnderTheSea(),
  buildGeometricMandala(),
]
