/* Prumo — ícones SVG (traço, 24x24) */
window.P = window.P || {};
(function (P) {
  'use strict';
  const I = {
    home: ['M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],
    calendar: ['M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M16 3v4M8 3v4M3 10h18', 'm9 15.5 2 2 4-4'],
    wallet: ['M19 7V5.5A1.5 1.5 0 0 0 17.5 4H5a2 2 0 0 0 0 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6', 'M16.5 14h.01'],
    timer: ['M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M12 9v4l2.5 2', 'M10 2h4'],
    sliders: ['M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3', 'M2 14h4M10 8h4M18 16h4'],
    plus: ['M12 5v14M5 12h14'],
    minus: ['M5 12h14'],
    x: ['M18 6 6 18M6 6l12 12'],
    check: ['M20 6 9 17l-5-5'],
    trash: ['M3 6h18', 'M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2', 'M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6', 'M10 11v6M14 11v6'],
    edit: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
    copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
    left: ['m15 18-6-6 6-6'],
    right: ['m9 18 6-6-6-6'],
    repeat: ['m17 2 4 4-4 4', 'M3 11v-1a4 4 0 0 1 4-4h14', 'm7 22-4-4 4-4', 'M21 13v1a4 4 0 0 1-4 4H3'],
    target: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z', 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
    play: ['M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z'],
    pause: ['M8 5v14M16 5v14'],
    reset: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5'],
    skip: ['M5 4.5v15l11-7.5z', 'M19 5v14'],
    download: ['M12 3v12', 'm7 10 5 5 5-5', 'M5 21h14'],
    upload: ['M12 15V3', 'm7 8 5-5 5 5', 'M5 21h14'],
    up: ['m22 7-8.5 8.5-5-5L2 17', 'M16 7h6v6'],
    down: ['m22 17-8.5-8.5-5 5L2 7', 'M16 17h6v-6'],
    flame: ['M12 22c4 0 7-3 7-7 0-5-4-7-5-11-2 2-3 4-3 6-1-1-2-2-2-4-2 2-4 5-4 9 0 4 3 7 7 7z'],
    search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'm21 21-4.3-4.3'],
    clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
    sparkle: ['M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z', 'M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z'],
    alert: ['M12 3 2 20h20z', 'M12 10v4M12 17h.01'],
    circleCheck: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'm8 12 3 3 5-6'],
    info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 16v-5M12 8h.01'],
    share: ['M12 3v12', 'm8 7 4-4 4 4', 'M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2'],
    piggy: ['M19 11c0-3.3-3.1-6-7-6-1 0-2 .2-2.9.5L6 4v3.3A5.8 5.8 0 0 0 4.3 10H3v4h1.7A7 7 0 0 0 7 16.6V20h3v-2h4v2h3v-3.2c1.2-1 2-2.4 2-3.8', 'M16 10.5h.01', 'M19 11h2'],
  };
  P.icon = (name, size = 20, sw = 2) => {
    const paths = I[name] || I.info;
    const filled = name === 'play';
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`;
  };
})(window.P);
