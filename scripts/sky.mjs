// An original illustrative solar-system schematic. Distances and radii are not to scale.
export function sky() {
  let seed = 684;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (list) => list[Math.floor(r() * list.length)];
  const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const grad = (id, c, attrs = '') =>
    '<radialGradient id="' +
    id +
    '" ' +
    attrs +
    '>' +
    c.map((v, i) => '<stop offset="' + i / (c.length - 1) + '" stop-color="' + v + '"/>').join('') +
    '</radialGradient>';
  const circle = (x, y, r, c, a = '') =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" ' + a + '/>';
  const disc = (x, y, r) =>
    '<ellipse transform="rotate(-24)" rx="' +
    x +
    '" ry="' +
    y +
    '" fill="none" stroke="' +
    r[0] +
    '" stroke-width="' +
    r[1] +
    '"/>';
  function planet(id, x, y, rad, colors, stripes, draw = '') {
    const bands = stripes
      ? range(46, (i) => {
          const h = i * 4.5 - 103,
            j = r() * 6,
            k = r() * 3;
          return (
            '<path d="M-112 ' +
            h +
            ' q95 ' +
            (8 + j) +
            ' 224 0" fill="none" stroke="' +
            pick(colors) +
            '" opacity="' +
            (0.25 + 0.55 * r()) +
            '" stroke-width="' +
            (2 + k * 2) +
            '"/>'
          );
        })
      : '';
    const rings =
      id === 'saturn'
        ? [
            [170, 37, ['#d8be91', 2]],
            [159, 35, ['#b9956c', 11]],
            [148, 32, ['#f5da9f', 5]],
            [139, 30, ['#dbc8a7', 9]],
            [130, 28, ['#ffe7b0', 3]],
            [123, 27, ['#91796d', 4]],
          ]
            .map((a) => disc(...a))
            .join('')
        : '';
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') scale(' +
      rad / 100 +
      ')"><defs>' +
      grad(id, colors, 'fx="20%" fy="30%"') +
      '<clipPath id="p' +
      id +
      '">' +
      circle(0, 0, 100, 'white') +
      '</clipPath></defs>' +
      rings +
      '<g clip-path="url(#p' +
      id +
      ')">' +
      circle(0, 0, 100, 'url(#' + id + ')') +
      '<g transform="rotate(' +
      (id === 'saturn' ? -24 : 9) +
      ')">' +
      bands +
      draw +
      '</g>' +
      circle(0, 0, 100, 'url(#night)') +
      circle(0, 0, 100, 'url(#rim)') +
      '</g>' +
      (rings ? '<g clip-path="url(#front)">' + rings + '</g>' : '') +
      '</g>'
    );
  }
  let coords = [
    [209, 287, 12],
    [297, 274, 24],
    [398, 255, 28],
    [492, 237, 17],
    [698, 217, 89],
    [957, 171, 67],
    [1112, 145, 35],
    [1224, 120, 31],
  ];
  let s =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 460" width="1280" height="460" role="img" aria-label="The Sun and the eight planets in order, sizes and distances not to scale"><defs>' +
    grad('space', ['#334069', '#182752', '#111737', '#0d122c'], 'cx="55%" cy="80%" r="80%"') +
    grad('sun', ['#fff5b0', '#ffdd67', '#ffba40', '#ff8d29', '#ffcc57']) +
    '<radialGradient id="glow"><stop stop-color="#fff28a"/><stop offset=".34" stop-color="#ffac46" stop-opacity=".85"/><stop offset=".52" stop-color="#ff8137" stop-opacity=".22"/><stop offset="1" stop-color="#e75541" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="night" cx="4%" cy="35%" r="90%"><stop stop-color="#fff" stop-opacity=".21"/><stop offset=".43" stop-color="#090e21" stop-opacity="0"/><stop offset=".72" stop-color="#040821" stop-opacity=".4"/><stop offset="1" stop-color="#030622" stop-opacity=".91"/></radialGradient>' +
    '<radialGradient id="rim"><stop offset=".95" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white" stop-opacity=".17"/></radialGradient>' +
    '<clipPath id="front"><path transform="rotate(-24)" d="M-200 0h400v60h-400z"/></clipPath>' +
    '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".54" numOctaves="3" stitchTiles="stitch"/></filter>' +
    '<filter id="fire"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="10" xChannelSelector="R" yChannelSelector="G"/></filter></defs>' +
    '<rect width="1280" height="460" fill="url(#space)"/>';
  s += range(890, () =>
    circle(
      Math.round(r() * 1280),
      Math.round(r() * 460),
      (r() ** 3 * 1.6 + 0.3).toFixed(1),
      pick(['#eeeaff', '#ada8e4', '#fff2c6', '#bdf0ff']),
      'opacity="' + (0.2 + 0.75 * r()).toFixed(1) + '"'
    )
  );
  s += range(
    17,
    () =>
      '<path transform="translate(' +
      Math.round(100 + r() * 1120) +
      ' ' +
      Math.round(r() * 460) +
      ') scale(' +
      (0.3 + r() * 0.7).toFixed(1) +
      ')" d="M0 -9 Q1 -1 7 0 Q1 1 0 9 Q-1 1 -7 0 Q-1 -1 0 -9" fill="#ffffeb"/>'
  );
  s += coords
    .map(
      ([x, y]) =>
        '<ellipse cx="-100" cy="320" rx="' +
        Math.hypot(x + 100, (y - 320) / 0.63) +
        '" ry="' +
        0.63 * Math.hypot(x + 100, (y - 320) / 0.63) +
        '" fill="none" stroke="#cbcafa" stroke-width="1.5" opacity=".39"/>'
    )
    .join('');
  s += range(480, () => {
    let angle = -0.95 + r() * 1.34,
      d = 686 + (r() + r() - 1) * 54;
    return circle(
      Math.round(-100 + Math.cos(angle) * d),
      Math.round(320 + Math.sin(angle) * d * 0.63),
      (0.45 + r() ** 3 * 2.35).toFixed(1),
      pick(['#827784', '#bfa586', '#e7cdae', '#62617a']),
      'opacity=".78"'
    );
  });
  s +=
    circle(-39, 310, 495, 'url(#glow)') +
    circle(-39, 310, 192, 'url(#sun)', 'filter="url(#fire)"') +
    circle(-39, 310, 184, 'url(#sun)');
  s +=
    '<g filter="url(#fire)" opacity=".75">' +
    range(63, () =>
      circle(
        -39,
        310,
        130 + r() * 59,
        'none',
        'stroke="' + pick(['#ff8b23', '#ffd44a', '#fff2ad']) + '" stroke-width="1.3" stroke-opacity=".44"'
      )
    ) +
    '</g>';
  s += planet('mercury', ...coords[0], ['#f5dfc7', '#aca59d', '#846966']);
  s += planet('venus', ...coords[1], ['#ffe69e', '#e1864c', '#ffc973', '#ffa64f'], true);
  s += planet(
    'earth',
    ...coords[2],
    ['#9be9ff', '#4790d7', '#3a78df'],
    false,
    '<path fill="#90be84" d="M-63-84-5-102 21-71 7-51 26-30 3-10-12-17-11-40-35-49-39-21-66-36zM-42-9-23 6-7 11 18 42-2 53-16 88-29 74-31 50-52 27zM65-52 109-24 63 58 38 22 45-9 31-20z"/><path d="M-75-40 Q-40-14 40-30M-70 33Q-5 60 65 39" stroke="white" fill="none" stroke-width="9" opacity=".58"/>'
  );
  s += circle(424, 218, 5, '#c7c1bc') + planet('mars', ...coords[3], ['#ffd19d', '#ed8051', '#bc5036']);
  s += planet(
    'jupiter',
    ...coords[4],
    ['#cc7a54', '#f4be89', '#ffe3b2', '#ffe1b7', '#e4af85', '#ca6c41'],
    true,
    '<path d="M-111-44 Q-40-28 108-43 M-106 15 Q-10 34 106 18" stroke="#b65c38" stroke-width="11" fill="none" opacity=".85"/><ellipse cx="-36" cy="33" rx="26" ry="12" fill="#ffdaac"/><ellipse cx="-35" cy="33" rx="19" ry="9" fill="#c35a3c"/>'
  );
  s += planet('saturn', ...coords[5], ['#f3d9a2', '#dfb67c', '#ffe6ab', '#d8b27e'], true);
  s += planet('uranus', ...coords[6], ['#cafbfc', '#89dde2', '#65aded']);
  s += planet('neptune', ...coords[7], ['#7faefa', '#386bde', '#435bac'], true);
  return (
    s +
    '<rect width="1280" height="460" filter="url(#grain)" opacity=".12" style="mix-blend-mode:screen"/></svg>'
  );
}
