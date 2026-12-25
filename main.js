/* DATAGUARD — interações do site. Sem dependências.
   1. Padrão de módulos das aberturas   2. Avaliação de camadas (Home)
   3. Serviços (abrir e fechar)         4. Setores (imagem que se transforma)
   5. Formulário de contacto */

(() => {
  'use strict';

  const BLACK = '#08090A';
  const WHITE = '#FFFFFF';
  const BLUE = '#4A6CDF';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n) => Math.max(0, Math.min(1, n));

  /** Acrescenta um módulo (octógono) ao desenho atual. */
  function addModule(ctx, x, y, size) {
    const a = size / 2;
    const k = size * 0.24;
    ctx.moveTo(x - a + k, y - a);
    ctx.lineTo(x + a - k, y - a);
    ctx.lineTo(x + a, y - a + k);
    ctx.lineTo(x + a, y + a - k);
    ctx.lineTo(x + a - k, y + a);
    ctx.lineTo(x - a + k, y + a);
    ctx.lineTo(x - a, y + a - k);
    ctx.lineTo(x - a, y - a + k);
    ctx.closePath();
  }

  /** Ajusta o canvas à densidade do ecrã e pinta o fundo de preto. */
  function prepare(canvas, ctx, width, height) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = BLACK;
    ctx.fillRect(0, 0, width, height);
  }

  /* 1. Padrão de módulos das aberturas ------------------------------------- */

  // Tamanho de cada módulo (0 a 1). u e v são a posição no ecrã; wave é a ondulação.
  const corner = (start, u, v, wave) => {
    const edge = u - start;
    return edge > -0.03 ? clamp(edge * 3.2 * (0.35 + 0.65 * v) + wave * 0.035) : 0;
  };
  const patterns = {
    // Home: onda larga
    wave: (u, v, wave, narrow) => narrow
      ? corner(0.98 - 0.6 * v ** 9, u, v, wave)
      : clamp((u * 0.95 + v * 0.7 - 1) * 1.9 + wave * 0.13),
    // Restantes páginas: canto direito, mais cheio em baixo
    corner: (u, v, wave, narrow) => corner(narrow ? 0.98 - 0.5 * v ** 6 : 0.94 - 0.26 * v * v, u, v, wave)
  };

  function initPattern(canvas) {
    const ctx = canvas.getContext('2d');
    const hero = canvas.parentElement;
    const type = canvas.dataset.pattern;
    const CELL = 30;
    const pointer = { x: -999, y: -999 };
    let visible = true;
    let last = 0;
    let frame = 0;

    function draw(time) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const narrow = window.innerWidth < 720;
      const lit = [];
      prepare(canvas, ctx, width, height);

      ctx.fillStyle = WHITE;
      ctx.beginPath();
      for (let row = 0; row * CELL < height; row++) {
        for (let col = 0; col * CELL < width; col++) {
          const x = (col + 0.5) * CELL;
          const y = (row + 0.5) * CELL;
          const u = x / width;
          const v = y / height;
          const wave = Math.sin(col * 0.42 + time * 0.0007)
            + Math.sin(row * 0.55 - time * 0.0005)
            + Math.sin((col + row) * 0.27 + time * 0.0004);
          let size = patterns[type](u, v, wave, narrow);

          // Junto ao rato os módulos crescem; os mais próximos ficam azuis.
          const distance = Math.hypot(x - pointer.x, y - pointer.y);
          const overText = type === 'corner' && Math.hypot((u - 0.5) / 0.62, (v - 0.54) / 0.5) < 0.62;
          if (distance < (overText ? 75 : 130)) {
            size = Math.max(size, 1 - distance / 190);
            if (distance < 75) {
              lit.push([x, y, size]);
              continue;
            }
          }
          if (size > 0.05) addModule(ctx, x, y, CELL * 0.94 * size);
        }
      }
      ctx.fill();

      ctx.fillStyle = BLUE;
      ctx.beginPath();
      lit.forEach(([x, y, size]) => addModule(ctx, x, y, CELL * 0.94 * size));
      ctx.fill();
    }

    function loop(time) {
      if (!visible || reducedMotion.matches) return;
      if (time - last > 32) {
        last = time;
        draw(time);
      }
      frame = requestAnimationFrame(loop);
    }

    function play() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(loop);
    }

    const refresh = () => { if (reducedMotion.matches || !visible) draw(last); };

    hero.addEventListener('pointermove', (event) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      refresh();
    });
    hero.addEventListener('pointerleave', () => {
      pointer.x = pointer.y = -999;
      refresh();
    });
    window.addEventListener('resize', () => draw(last));
    reducedMotion.addEventListener('change', play);

    // A animação para quando a abertura sai do ecrã.
    new IntersectionObserver(([entry]) => {
      const wasVisible = visible;
      visible = entry.isIntersecting;
      if (visible && !wasVisible) play();
    }).observe(hero);

    draw(0);
    play();
  }

  /* 2. Avaliação de camadas (Home) ------------------------------------------ */

  function initLayers(section) {
    const START = 'Good start! Shall we arrange a consultation and strengthen your security?';
    const MESSAGES = {
      1: START,
      2: START,
      3: START,
      4: 'You’re only a few layers away from a good level of security. Shall we arrange a consultation and improve your security?',
      5: 'Congratulations! You have everything we consider important. Shall we optimise your process?'
    };
    const checks = [...section.querySelectorAll('.check')];
    const bars = section.querySelectorAll('.layers__bars i');
    const result = section.querySelector('[data-result]');
    const message = section.querySelector('[data-message]');

    function update() {
      const total = checks.filter((check) => check.getAttribute('aria-pressed') === 'true').length;
      section.querySelector('[data-on]').textContent = total;
      section.querySelector('[data-off]').textContent = checks.length - total;
      bars.forEach((bar, i) => bar.classList.toggle('is-on', i < total));
      if (total) message.textContent = MESSAGES[total];
      result.classList.toggle('is-open', total > 0);
    }

    checks.forEach((check) => check.addEventListener('click', () => {
      check.setAttribute('aria-pressed', check.getAttribute('aria-pressed') !== 'true');
      update();
    }));
  }

  /* 3 e 4. Painéis que abrem e fecham ---------------------------------------- */

  function setOpen(button, open) {
    button.setAttribute('aria-expanded', open);
    document.getElementById(button.getAttribute('aria-controls')).classList.toggle('is-open', open);
  }

  function initServices(section) {
    section.querySelectorAll('.service__toggle').forEach((button) => {
      button.addEventListener('click', () => setOpen(button, button.getAttribute('aria-expanded') !== 'true'));
    });

    // services.html#cloud-security abre logo esse serviço.
    const openFromAddress = () => {
      const service = location.hash && document.getElementById(location.hash.slice(1));
      const button = service && service.querySelector('.service__toggle');
      if (button) setOpen(button, true);
    };
    window.addEventListener('hashchange', openFromAddress);
    openFromAddress();
  }

  // Imagens dos setores: grelha de 24 × 24, linha a linha.
  // size: tamanho de cada módulo (0 a 9). blue: 1 nos módulos azuis.
  const PICTURES = [
    // shop
    { size: "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000029999999999999920000000059999999999999960000000099999999999999991000000499999999999999994000000799999999999999997000000990099009900990099000000099999999999999990000000099999999999999990000000099000009900000990000000099000009909990990000000099000009909990990000000099000009909990990000000099999999909990990000000099999999909990990000000099999999909990990000000099999999909990990000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000",
      blue: "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001110000000000000000000001110000000000000000000001110000000000000000000001110000000000000000000001110000000000000000000001110000000000000000000001110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000" },
    // towers
    { size: "000000000000000000000000000000000000000000000000000000000000000000000000000000000999999000000000000000000999999000000000000000000909909000000000000000000999999000000000000000000909909099999000000000000999999099999000000000000909909099099000000000000999999099999000000999990909909099099000000999990999999099999000000990990909909099099000000999990999999099999000000990990909909099099000000999990999999099999000000990990909909099099000000999990999999099999000000990990999999099099000000999990999999099999000000000000000000000000000000000000000000000000000000000000000000000000000",
      blue: "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001100000000000000000000001100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000" },
    // bank
    { size: "000000000000000000000000000000000000000000000000000000000027720000000000000000002799997200000000000000279999999972000000000027999999999999720000002799999999999999997200000999999999999999999000000999999999999999999000000000000000000000000000000099000990099000990000000099000990099000990000000099000990099000990000000099000990099000990000000099000990099000990000000099000990099000990000000099000990099000990000000000000000000000000000000999999999999999999000009999999999999999999900009999999999999999999900000000000000000000000000000000000000000000000000000000000000000000000000",
      blue: "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000011000000000000000000000011000000000000000000000011000000000000000000000011000000000000000000000011000000000000000000000011000000000000000000000011000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000" },
    // chip
    { size: "000000000000000000000000000000000000000000000000000000000000000000000000000000099009900990000000000000099009900990000000000000000000000000000000000000999999999999000000000990999999999999099000000990990000000099099000000000990000000099000000000000990099990099000000000990990099990099099000000990990099990099099000000000990099990099000000000000990000000099000000000990990000000099099000000990999999999999099000000000999999999999000000000000000000000000000000000000099009900990000000000000099009900990000000000000000000000000000000000000000000000000000000000000000000000000000000",
      blue: "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000011110000000000000000000011110000000000000000000011110000000000000000000011110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000" },
    // scales
    { size: "000000000000000000000000000000000000000000000000000000000009900000000000000000000009900000000000000099999999999999990000000099999999999999990000000007000009900000700000000029200009900002920000000045400009900004540000000070700009900007070000000160610009900016061000000440440009900044044000000610160009900061016000000700070009900070007000006999997009900699999700001999991009900199999100000355530009900035553000000000000009900000000000000000000009900000000000000000000009900000000000000000099999999990000000000000099999999990000000000000000000000000000000000000000000000000000000",
      blue: "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000111111100000000000000000011111000000000000000000001110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000" },
    // document
    { size: "000000000000000000000000000000000000000000000000000099999999999900000000000099999999999900000000000099999999999900000000000099999999999900000000000099999999999999990000000099999999999999990000000099900000000009990000000099999999999999990000000099999999999999990000000099000000000999990000000099099999990999990000000099099999990999990000000099000000000999990000000099999999999999990000000099900000000009990000000099999999999999990000000099999999999999990000000099900000999999990000000099999999999999990000000099999999999999990000000000000000000000000000000000000000000000000000",
      blue: "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000011111110000000000000000011111110000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000" }
  ];

  function initIndustries(section) {
    const GRID = 24;
    const MIN = 0.12;
    const canvas = section.querySelector('.industries__picture');
    const list = section.querySelector('.industries__list');
    const buttons = [...section.querySelectorAll('.industry')];
    const ctx = canvas.getContext('2d');
    const size = new Array(GRID * GRID).fill(MIN);
    const blue = new Array(GRID * GRID).fill(0);
    let current = 0;
    let running = false;

    /** Aproxima cada módulo da imagem atual. Devolve true enquanto houver movimento. */
    function step(immediate) {
      const picture = PICTURES[current];
      let moving = false;
      for (let i = 0; i < size.length; i++) {
        const targetSize = Math.max(MIN, Number(picture.size[i]) / 9);
        const targetBlue = Number(picture.blue[i]);
        const speed = immediate ? 1 : 0.09 + 0.1 * ((i * 7919) % 97) / 97;
        size[i] += (targetSize - size[i]) * speed;
        blue[i] += (targetBlue - blue[i]) * speed;
        if (Math.abs(targetSize - size[i]) > 0.004 || Math.abs(targetBlue - blue[i]) > 0.02) moving = true;
      }

      const width = canvas.clientWidth;
      const cell = width / GRID;
      prepare(canvas, ctx, width, width);
      [false, true].forEach((isBlue) => {
        ctx.fillStyle = isBlue ? BLUE : WHITE;
        ctx.beginPath();
        size.forEach((s, i) => {
          if ((blue[i] > 0.5) !== isBlue) return;
          addModule(ctx, (i % GRID + 0.5) * cell, (Math.floor(i / GRID) + 0.5) * cell, cell * 0.92 * s);
        });
        ctx.fill();
      });
      return moving;
    }

    function run() {
      running = step(false);
      if (running) requestAnimationFrame(run);
    }

    function show(index) {
      buttons.forEach((button, i) => setOpen(button, i === index));
      if (index < 0 || index === current) return;
      current = index;
      if (reducedMotion.matches) step(true);
      else if (!running) {
        running = true;
        requestAnimationFrame(run);
      }
    }

    buttons.forEach((button, i) => {
      ['click', 'mouseenter', 'focus'].forEach((type) => button.addEventListener(type, () => show(i)));
    });
    list.addEventListener('mouseleave', () => show(-1));
    window.addEventListener('resize', () => step(true));
    step(true);
  }

  /* 5. Formulário de contacto ------------------------------------------------ */

  function initForm(form) {
    const error = form.querySelector('.form__error');
    const submit = form.querySelector('[type="submit"]');
    const success = document.querySelector('.form-success');

    function problemWith(field) {
      if (field.id === 'email' && field.value) return 'Please check your email address.';
      return {
        name: 'Please enter your name.',
        email: 'Please enter your email address.',
        message: 'Please enter your message.',
        consent: 'Please consent to the processing of your data.'
      }[field.id] || 'Please check the form.';
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const invalid = form.querySelector('input:invalid, textarea:invalid');
      if (invalid) {
        error.textContent = problemWith(invalid);
        invalid.focus();
        return;
      }
      error.textContent = '';

      const endpoint = form.dataset.endpoint;
      if (endpoint) {
        submit.disabled = true;
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
        } catch (reason) {
          console.error(reason);
          error.textContent = 'Your message could not be sent. Please try again or email us at info@dataguard.tech.';
          return;
        } finally {
          submit.disabled = false;
        }
      } else {
        console.warn('Modo de demonstração: preencha data-endpoint em contact.html para receber os pedidos.');
      }

      form.hidden = true;
      success.hidden = false;
      window.scrollTo(0, 0);
      success.focus({ preventScroll: true });
    });
  }

  /* Arranque ----------------------------------------------------------------- */

  const start = (selector, init) => document.querySelectorAll(selector).forEach(init);
  start('.hero__pattern', initPattern);
  start('[data-layers]', initLayers);
  start('[data-accordion]', initServices);
  start('[data-industries]', initIndustries);
  start('.form', initForm);
})();
