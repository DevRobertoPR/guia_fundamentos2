/* =========================================================
   Guía interactiva: Estructuras de Decisión y Ciclos
   ---------------------------------------------------------
   Contenido de este archivo:
   1. Utilidades
   2. Estado y almacenamiento (localStorage)
   3. Resaltado de sintaxis y bloques de código con botón Copiar
   4. Datos de los ejercicios
   5. Datos de la evaluación final
   6. Navegación entre secciones
   7. Progreso (lectura y avance general)
   8. Ejercicios interactivos
   9. Evaluación final
   10. Demo de la variable (Tema 3)
   11. Inicio
   ========================================================= */
(function () {
  'use strict';

  /* =======================================================
     1. UTILIDADES
     ======================================================= */
  const $ = (selector, root) => (root || document).querySelector(selector);

  // Crea un elemento con clase y texto opcionales
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Escapa caracteres especiales de HTML
  function esc(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Texto con `código` en línea convertido a <code>
  function fmt(text) {
    return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  /* =======================================================
     2. ESTADO Y ALMACENAMIENTO
     ======================================================= */
  const STORAGE_KEY = 'decisiones_ciclos_v1';

  function defaultState() {
    return { topics: {}, exercises: {}, quiz: null, current: 0 };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* Si el navegador bloquea el almacenamiento, la guía sigue funcionando sin guardar. */
    }
  }

  /* =======================================================
     3. RESALTADO DE SINTAXIS Y BLOQUES DE CÓDIGO
     ======================================================= */
  // Cada regla: clase CSS + patrón (sin grupos de captura internos)
  const RULES = {
    psc: [
      { cls: 'comment', src: '\\/\\/[^\\n]*' },
      { cls: 'string', src: '"[^"\\n]*"|\'[^\'\\n]*\'' },
      { cls: 'keyword', src: '\\b(?:Algoritmo|FinAlgoritmo|Definir|Como|Escribir|Leer|Si|Entonces|SiNo|FinSi|Segun|Hacer|De Otro Modo|FinSegun|Mientras|FinMientras|Repetir|Hasta Que|Hasta|Para|Con Paso|FinPara|Y|O|No)\\b' },
      { cls: 'type', src: '\\b(?:Entero|Real|Cadena|Logico)\\b' },
      { cls: 'lit', src: '\\b(?:Verdadero|Falso)\\b' },
      { cls: 'number', src: '\\b\\d+(?:\\.\\d+)?\\b' },
      { cls: 'op', src: '<-|<>|<=|>=|[=<>]|[+\\-*\\/%^]' }
    ],
    py: [
      { cls: 'comment', src: '#[^\\n]*' },
      { cls: 'string', src: '"[^"\\n]*"|\'[^\'\\n]*\'' },
      { cls: 'keyword', src: '\\b(?:if|elif|else|while|for|in|match|case|break|and|or|not)\\b' },
      { cls: 'lit', src: '\\b(?:True|False)\\b' },
      { cls: 'func', src: '\\b(?:print|input|range|int|float|str)\\b' },
      { cls: 'number', src: '\\b\\d+(?:\\.\\d+)?\\b' },
      { cls: 'op', src: '==|!=|<=|>=|\\*\\*|[+\\-*\\/%=<>]' }
    ]
  };

  // Un solo patrón por lenguaje (PSeInt no distingue mayúsculas; Python sí)
  const REGEXES = {};
  Object.keys(RULES).forEach(function (lang) {
    const source = RULES[lang].map(function (r) { return '(' + r.src + ')'; }).join('|');
    REGEXES[lang] = { source: source, flags: lang === 'psc' ? 'gi' : 'g' };
  });

  // Devuelve el código ya resaltado (HTML seguro)
  function highlight(code, lang) {
    if (!REGEXES[lang]) return esc(code);
    const rules = RULES[lang];
    const re = new RegExp(REGEXES[lang].source, REGEXES[lang].flags);
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      out += esc(code.slice(last, m.index));
      let cls = null;
      for (let g = 1; g <= rules.length; g++) {
        if (m[g] !== undefined) { cls = rules[g - 1].cls; break; }
      }
      out += '<span class="tok-' + cls + '">' + esc(m[0]) + '</span>';
      last = re.lastIndex;
      if (m[0].length === 0) re.lastIndex++;
    }
    return out + esc(code.slice(last));
  }

  const LANG_LABELS = { psc: 'PSeInt', py: 'Python', out: 'Resultado' };

  // Copia texto al portapapeles (con alternativa para navegadores antiguos)
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy') ? resolve() : reject();
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(area);
      }
    });
  }

  // Construye un bloque de código completo: encabezado, botón Copiar y código resaltado
  function buildCodeBlock(lang, code) {
    const wrap = el('div', 'code-block code-' + lang);
    const head = el('div', 'code-head');
    head.appendChild(el('span', '', LANG_LABELS[lang] || lang));

    if (lang !== 'out') {
      const btn = el('button', 'copy-btn', 'Copiar');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Copiar código ' + LANG_LABELS[lang]);
      btn.addEventListener('click', function () {
        copyText(code).then(function () {
          btn.textContent = '¡Copiado!';
        }).catch(function () {
          btn.textContent = 'No se pudo copiar';
        }).then(function () {
          setTimeout(function () { btn.textContent = 'Copiar'; }, 1600);
        });
      });
      head.appendChild(btn);
    }

    const pre = el('pre');
    const codeEl = el('code');
    codeEl.innerHTML = lang === 'out' ? esc(code) : highlight(code, lang);
    pre.appendChild(codeEl);
    wrap.appendChild(head);
    wrap.appendChild(pre);
    return wrap;
  }

  // Convierte todos los <pre data-code="..."> del HTML en bloques de código
  function enhanceStaticCode() {
    document.querySelectorAll('pre[data-code]').forEach(function (pre) {
      const lang = pre.getAttribute('data-code');
      const code = pre.textContent.replace(/^\n+|\s+$/g, '');
      pre.replaceWith(buildCodeBlock(lang, code));
    });
  }

  /* =======================================================
     4. DATOS DE LOS EJERCICIOS (opción múltiple)
     Cada ejercicio: nivel, título, enunciado, opciones,
     answer = posición (desde 0) de la correcta y why = explicación.
     ======================================================= */
  const LEVELS = [
    { n: 1, title: 'Nivel 1: Comprensión', desc: 'Reconoce condiciones, estructuras y repeticiones.' },
    { n: 2, title: 'Nivel 2: Aplicación', desc: 'Elige la instrucción correcta para resolver problemas sencillos.' },
    { n: 3, title: 'Nivel 3: Retos prácticos', desc: 'Decide cómo combinar decisiones y ciclos en programas completos.' }
  ];
  const STEPS = ['Lee el enunciado con calma.', 'Elige la opción que creas correcta.', 'Pulsa Comprobar respuesta. Si dudas, consulta la solución.'];
  // [nivel, título, enunciado, opciones, índice correcto, explicación]
  const RAW = [
    [1, 'Número mayor que cero', 'Si `n = 5`, ¿qué resultado produce la condición `n > 0`?', ['Verdadero', 'Falso', '5', 'Un error'], 0, '5 es mayor que 0, así que la comparación es verdadera.'],
    [1, 'Mayor o menor de edad', 'Quieres mostrar «Mayor de edad» o «Menor de edad» según `edad >= 18`. ¿Qué estructura conviene?', ['Mientras', 'Si - Sino', 'Para', 'Segun'], 1, 'Hay exactamente dos caminos (verdadero o falso), por eso conviene Si - Sino.'],
    [1, 'Calificación aprobatoria', 'Con `calificacion = 70`, ¿qué resultado da `calificacion >= 70`?', ['Falso', 'Un error', 'Verdadero', '70'], 2, 'El operador >= incluye el caso de igualdad, así que 70 sí aprueba.'],
    [1, 'Elige la estructura', 'Debes mostrar el nombre de un mes a partir de un número del 1 al 12. ¿Qué estructura es más cómoda?', ['Segun / match-case', 'Mientras', 'Un solo Si', 'Repetir - Hasta Que'], 0, 'Es una lista de opciones fijas: la selección múltiple es la más ordenada.'],
    [1, 'Cuántas veces se repite', '¿Cuántas veces se ejecuta `for i in range(2, 7):`?', ['4', '6', '5', '7'], 2, 'Toma los valores 2, 3, 4, 5 y 6. El 7 no se incluye: son 5 repeticiones.'],
    [2, 'Par o impar', '¿Qué condición verifica que un número `n` es par?', ['`n % 2 == 1`', '`n / 2 == 0`', '`n % 2 == 0`', '`n * 2 == 0`'], 2, 'Un número par deja residuo 0 al dividirlo entre 2.'],
    [2, 'El mayor de dos números', 'Con `a = 8` y `b = 12`, ¿cuál estructura muestra correctamente el mayor?', ['Si a > b: mostrar b, si no: mostrar a', 'Si a > b: mostrar a, si no: mostrar b', 'Mientras a > b: mostrar a', 'Si a = b: mostrar a'], 1, 'Si a es mayor que b se muestra a; en caso contrario, b.'],
    [2, 'Clasifica una calificación', 'Con `cal = 85` y la cadena if >= 90 Excelente, elif >= 80 Bueno, elif >= 70 Suficiente, else Reprobado, ¿qué se muestra?', ['Excelente', 'Suficiente', 'Reprobado', 'Bueno'], 3, '85 no cumple >= 90 pero sí >= 80; se muestra Bueno y no se revisa más.'],
    [2, 'Del 1 al 100', '¿Cuál instrucción de Python muestra los números del 1 al 100?', ['`for i in range(1, 100):`', '`for i in range(100):`', '`for i in range(1, 101):`', '`for i in range(0, 100):`'], 2, 'El límite superior de range() no se incluye, por eso se escribe 101.'],
    [2, 'Pares del 1 al 50', '¿Cuál genera los números pares del 1 al 50?', ['`range(2, 51, 2)`', '`range(1, 50, 2)`', '`range(2, 50, 3)`', '`range(0, 51)`'], 0, 'Empieza en 2, llega a 50 (el 51 no se incluye) y avanza de 2 en 2.'],
    [2, 'Tabla de multiplicar', 'En PSeInt, con el ciclo `Para i <- 1 Hasta 10`, ¿qué instrucción muestra la tabla del 5?', ['`Escribir 5 * 10`', '`Escribir i`', '`Escribir 5 + i`', '`Escribir 5, " x ", i, " = ", 5 * i`'], 3, 'En cada vuelta debe multiplicarse 5 por el valor actual de i y mostrarse con su etiqueta.'],
    [2, 'Contar hacia atrás', '¿Cuál ciclo de Python cuenta de 10 a 1?', ['`range(1, 10)`', '`range(10, 0, -1)`', '`range(10, 1)`', '`range(0, 10, -1)`'], 1, 'Con incremento -1 y límite 0 (no incluido), termina exactamente en 1.'],
    [3, 'Calculadora con selección múltiple', 'En una calculadora con menú del 1 al 4, ¿qué se agrega para avisar de una opción inexistente?', ['`De Otro Modo` / `case _`', 'Otro `Mientras`', 'Un `Para`', 'Nada, el programa lo detecta solo'], 0, 'El caso por defecto atiende cualquier valor que no coincidió con las opciones.'],
    [3, 'Menú que se repite', 'Un menú debe mostrarse varias veces hasta elegir «Salir». ¿Qué combinación conviene?', ['Solo un `Si`', 'Solo un `Segun`', 'Un ciclo (Repetir / while) con un `Segun` dentro', 'Dos ciclos Para sin decisiones'], 2, 'El ciclo repite el menú (al menos una vez) y Según elige la acción.'],
    [3, 'Calificar a varios estudiantes', 'Debes clasificar las calificaciones de 30 estudiantes con la misma regla. ¿Qué es más adecuado?', ['Copiar el código 30 veces', 'Un solo `Si` sin ciclo', 'Un ciclo con if-elif-else dentro', 'Un `Segun` sin ciclo'], 2, 'El ciclo repite el proceso y la estructura de decisión clasifica cada calificación.'],
    [3, 'Tres intentos', 'Con un contador `intentos` que empieza en 0, ¿qué condición limita el ciclo a 3 intentos?', ['`intentos > 3`', '`intentos < 3`', '`intentos = 0`', '`intentos <= 0`'], 1, 'Mientras intentos sea menor que 3 se permiten nuevas vueltas (0, 1 y 2).'],
    [3, 'Tablas del 1 al 10', 'En ciclos anidados donde ambos van de 1 a 10, ¿cuántas veces se ejecuta la instrucción interna?', ['10', '20', '100', '1000'], 2, 'El interno corre 10 veces por cada una de las 10 vueltas del externo: 10 x 10 = 100.']
  ];
  const EXERCISES = RAW.map(function (r, i) {
    return { id: i + 1, level: r[0], title: r[1], desc: r[2], options: r[3], answer: r[4], why: r[5] };
  });

  /* =======================================================
     5. DATOS DE LA EVALUACIÓN FINAL
     answer = posición (empezando en 0) de la opción correcta
     ======================================================= */
  const QUIZ = [
    { q: '¿Qué resultado produce `7 != 7`?', options: ['Verdadero', 'Falso', '7', 'Un error'], answer: 1, why: 'El operador != significa «diferente de»: 7 sí es igual a 7, así que la comparación es falsa.' },
    { q: 'Una condición siempre produce un valor...', options: ['Numérico', 'De texto', 'Lógico (verdadero o falso)', 'Vacío'], answer: 2, why: 'Toda comparación se responde con verdadero o falso.' },
    { q: 'En Python, ¿qué operador sirve para comparar si dos valores son iguales?', options: ['`=`', '`==`', '`<-`', '`=>`'], answer: 1, why: 'El signo = asigna; == compara.' },
    { q: 'En una estructura Si - Sino, ¿cuántos bloques se ejecutan?', options: ['Siempre los dos', 'Ninguno', 'Exactamente uno', 'Depende del lenguaje'], answer: 2, why: 'Se ejecuta el bloque de verdadero o el de falso, nunca ambos.' },
    { q: 'En un if-elif-else, ¿qué bloques se ejecutan?', options: ['Todos los verdaderos', 'Solo el primero cuya condición sea verdadera', 'El último', 'Ninguno'], answer: 1, why: 'Las condiciones se revisan en orden y, al cumplirse una, el resto se ignora.' },
    { q: '¿Cuál es la diferencia principal de las condiciones anidadas?', options: ['La interna solo se revisa si la externa fue verdadera', 'Se ejecutan al mismo tiempo', 'Solo existen en Python', 'No usan condiciones'], answer: 0, why: 'Una condición dentro de otra depende de que la primera se cumpla.' },
    { q: '¿Qué atiende `case _` en Python (o `De Otro Modo` en PSeInt)?', options: ['Solo la opción 1', 'Cualquier valor que no coincidió antes', 'Los errores del programa', 'El final del programa'], answer: 1, why: 'Es el caso por defecto de la selección múltiple.' },
    { q: 'Con `i = 10`, ¿cuántas veces se ejecuta `while i <= 5:`?', options: ['0 veces', '1 vez', '5 veces', 'Infinitas veces'], answer: 0, why: 'Mientras evalúa antes de ejecutar: la condición ya es falsa, así que el bloque no corre.' },
    { q: '¿Cuántas veces se ejecuta como mínimo un ciclo Repetir - Hasta Que?', options: ['0', '1', '2', 'Depende de la condición'], answer: 1, why: 'La condición se revisa al final, así que el bloque corre al menos una vez.' },
    { q: '¿Cómo se simula un do-while en Python?', options: ['Con `do:`', 'Con `while True` y `break`', 'Con `for` y `match`', 'No se puede'], answer: 1, why: 'El ciclo se repite siempre y break lo rompe cuando se cumple la condición de salida.' },
    { q: '¿Qué muestra `for i in range(3): print(i)`?', options: ['1 2 3', '0 1 2', '0 1 2 3', '1 2'], answer: 1, why: 'range(3) genera 0, 1 y 2; el 3 no se incluye.' },
    { q: 'En ciclos anidados, el ciclo interno...', options: ['Se ejecuta una sola vez', 'Se ejecuta completo por cada vuelta del externo', 'Se ejecuta al final', 'No se ejecuta'], answer: 1, why: 'El interno se reinicia y termina todas sus repeticiones en cada vuelta del externo.' }
  ];

  /* =======================================================
     6. NAVEGACIÓN ENTRE SECCIONES
     ======================================================= */
  const sections = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  const sidebar = $('#sidebar');
  const overlay = $('#overlay');
  const menuBtn = $('#menuBtn');
  const navList = $('#navList');
  const prevBtn = $('#prevBtn');
  const nextBtn = $('#nextBtn');
  const doneBtn = $('#doneBtn');
  const pagerInfo = $('#pagerInfo');
  const pagerMid = $('.pager-mid');
  const topbarTitle = $('#topbarTitle');

  const TOPIC_COUNT = sections.filter(function (s) { return s.dataset.kind === 'topic'; }).length;
  let navButtons = [];

  function sectionLabel(i) {
    const sec = sections[i];
    if (sec.dataset.kind === 'topic') return String(i + 1);
    return sec.dataset.kind === 'exercises' ? '✎' : '★';
  }

  function buildNav() {
    navList.innerHTML = '';
    navButtons = [];
    sections.forEach(function (sec, i) {
      if (i === 0) navList.appendChild(el('li', 'nav-divider', 'Temas'));
      if (sec.dataset.kind === 'exercises') navList.appendChild(el('li', 'nav-divider', 'Práctica'));
      const li = el('li');
      const btn = el('button', 'nav-item');
      btn.type = 'button';
      btn.appendChild(el('span', 'nav-num', sectionLabel(i)));
      btn.appendChild(el('span', 'nav-text', sec.dataset.nav));
      btn.addEventListener('click', function () { showSection(i); });
      li.appendChild(btn);
      navList.appendChild(li);
      navButtons.push(btn);
    });
  }

  // ¿La sección i está completada?
  function isSectionDone(i) {
    const sec = sections[i];
    if (sec.dataset.kind === 'topic') return !!state.topics[sec.id];
    if (sec.dataset.kind === 'exercises') return exercisesDoneCount() === EXERCISES.length;
    return !!state.quiz;
  }

  function showSection(index, options) {
    options = options || {};
    if (index < 0 || index >= sections.length) return;
    state.current = index;
    saveState();

    sections.forEach(function (sec, k) { sec.classList.toggle('active', k === index); });

    const sec = sections[index];
    topbarTitle.textContent = sec.id.indexOf('tema-') === 0
      ? 'Tema ' + (index + 1) + ' · ' + sec.dataset.nav
      : sec.dataset.nav;

    closeMenu();
    updatePager();
    updateNav();

    if (!options.noHash) {
      try { history.replaceState(null, '', '#' + sec.id); } catch (e) { /* ignorar */ }
    }
    if (!options.noScroll) window.scrollTo(0, 0);
    updateScrollBar();
  }

  function updateNav() {
    navButtons.forEach(function (btn, i) {
      const active = i === state.current;
      const done = isSectionDone(i);
      btn.classList.toggle('active', active);
      btn.classList.toggle('done', done);
      btn.querySelector('.nav-num').textContent = done ? '✓' : sectionLabel(i);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  // Botones inferiores: anterior, completar y siguiente
  function updatePager() {
    const i = state.current;
    const sec = sections[i];
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === sections.length - 1;
    nextBtn.textContent = i === sections.length - 2 ? 'Ir a la evaluación →' : 'Siguiente →';

    if (sec.dataset.kind === 'topic') {
      const done = !!state.topics[sec.id];
      doneBtn.hidden = false;
      doneBtn.classList.toggle('is-done', done);
      doneBtn.textContent = done ? '✓ Tema completado (clic para desmarcar)' : 'Marcar tema como completado';
      pagerInfo.textContent = 'Sección ' + (i + 1) + ' de ' + sections.length;
    } else {
      doneBtn.hidden = true;
      if (sec.dataset.kind === 'exercises') {
        pagerInfo.textContent = exercisesDoneCount() + ' de ' + EXERCISES.length + ' ejercicios completados';
      } else {
        pagerInfo.textContent = state.quiz
          ? 'Última calificación: ' + state.quiz.last + ' de ' + state.quiz.total
          : 'Aún no has resuelto la evaluación';
      }
    }
  }

  /* ----- Menú en móviles ----- */
  function openMenu() {
    sidebar.classList.add('open');
    overlay.classList.add('show');
    menuBtn.setAttribute('aria-expanded', 'true');
  }
  function closeMenu() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  prevBtn.addEventListener('click', function () { showSection(state.current - 1); });
  nextBtn.addEventListener('click', function () { showSection(state.current + 1); });
  menuBtn.addEventListener('click', function () {
    sidebar.classList.contains('open') ? closeMenu() : openMenu();
  });
  overlay.addEventListener('click', closeMenu);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  doneBtn.addEventListener('click', function () {
    const sec = sections[state.current];
    if (sec.dataset.kind !== 'topic') return;
    state.topics[sec.id] = !state.topics[sec.id];
    saveState();
    updateProgress();
    updatePager();
  });

  // Enlaces internos (por ejemplo, los subtemas 6.1 a 6.4) y botones atrás / adelante del navegador
  function goToHash(hash, scrollToTarget) {
    const id = decodeURIComponent((hash || '').replace('#', ''));
    if (!id) return false;
    const target = document.getElementById(id);
    if (!target) return false;
    const panel = target.closest('.panel');
    if (!panel) return false;
    const index = sections.indexOf(panel);
    const changed = index !== state.current;
    if (changed) showSection(index, { noScroll: true, noHash: true });
    if (scrollToTarget && target !== panel) target.scrollIntoView();
    else if (changed) window.scrollTo(0, 0);
    return true;
  }
  window.addEventListener('hashchange', function () { goToHash(location.hash, true); });

  /* =======================================================
     7. PROGRESO
     ======================================================= */
  const scrollBar = $('#scrollBar');

  // Progreso de lectura de la sección actual
  function updateScrollBar() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 100;
    scrollBar.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true });
  window.addEventListener('resize', updateScrollBar);

  function topicsDoneCount() {
    return sections.filter(function (s) { return s.dataset.kind === 'topic' && state.topics[s.id]; }).length;
  }
  function exercisesDoneCount() {
    return EXERCISES.filter(function (ex) { return state.exercises[ex.id] && state.exercises[ex.id].done; }).length;
  }

  // Avance general: temas + ejercicios + evaluación
  function updateProgress() {
    const total = TOPIC_COUNT + EXERCISES.length + 1;
    const done = topicsDoneCount() + exercisesDoneCount() + (state.quiz ? 1 : 0);
    const pct = Math.round((done / total) * 100);

    $('#sideMeterFill').style.width = pct + '%';
    $('#topMeterFill').style.width = pct + '%';
    $('#sideProgressText').textContent = pct + '%';
    $('#topProgressText').textContent = pct + '%';
    $('#sideMeter').setAttribute('aria-valuenow', String(pct));
    $('#sideDetail').textContent =
      'Temas: ' + topicsDoneCount() + '/' + TOPIC_COUNT +
      ' · Ejercicios: ' + exercisesDoneCount() + '/' + EXERCISES.length +
      ' · Evaluación: ' + (state.quiz ? 'hecha' : 'pendiente');

    $('#exerciseSummary').textContent =
      'Has completado ' + exercisesDoneCount() + ' de ' + EXERCISES.length + ' ejercicios.';
    updateNav();
  }

  /* =======================================================
     8. EJERCICIOS INTERACTIVOS
     ======================================================= */
  // Dibuja el contenido de una solución
  function renderSolution(container, blocks) {
    container.appendChild(el('h4', '', 'Solución'));
    blocks.forEach(function (block) {
      const kind = block[0];
      const content = block[1];
      if (kind === 'p') {
        const p = el('p');
        p.innerHTML = fmt(content);
        container.appendChild(p);
      } else if (kind === 'ul') {
        const ul = el('ul');
        content.forEach(function (item) {
          const li = el('li');
          li.innerHTML = fmt(item);
          ul.appendChild(li);
        });
        container.appendChild(ul);
      } else {
        container.appendChild(buildCodeBlock(kind, content));
      }
    });
  }

  function renderExercises() {
    const list = $('#exerciseList');
    list.innerHTML = '';

    LEVELS.forEach(function (level) {
      list.appendChild(el('h2', 'level-title', level.title));
      list.appendChild(el('p', 'muted', level.desc));

      EXERCISES.filter(function (ex) { return ex.level === level.n; }).forEach(function (ex) {
        const saved = state.exercises[ex.id] || {};
        const card = el('article', 'card exercise');
        card.id = 'ex-' + ex.id;

        // Encabezado: número, título y estado
        const head = el('div', 'ex-head');
        head.appendChild(el('span', 'ex-num', 'Ejercicio ' + ex.id));
        head.appendChild(el('h3', '', ex.title));
        const status = el('span', 'ex-status');
        head.appendChild(status);
        card.appendChild(head);

        // Descripción e instrucciones
        const desc = el('p');
        desc.innerHTML = fmt(ex.desc);
        card.appendChild(desc);
        const ol = el('ol', 'ex-steps');
        STEPS.forEach(function (s) { ol.appendChild(el('li', '', s)); });
        card.appendChild(ol);

        // Opciones de respuesta
        const box = el('div', 'ex-options');
        const fb = el('p', 'q-expl');
        fb.hidden = true;
        fb.setAttribute('role', 'status');
        const clearMarks = function () {
          Array.prototype.forEach.call(box.children, function (o) { o.classList.remove('correct', 'wrong'); });
          fb.hidden = true;
        };
        ex.options.forEach(function (text, oi) {
          const opt = el('label', 'opt');
          const input = el('input');
          input.type = 'radio';
          input.name = 'ex' + ex.id;
          input.checked = saved.pick === oi;
          input.addEventListener('change', function () {
            state.exercises[ex.id] = Object.assign({}, state.exercises[ex.id], { pick: oi });
            saveState();
            clearMarks();
          });
          const span = el('span');
          span.innerHTML = fmt(text);
          opt.appendChild(input);
          opt.appendChild(span);
          box.appendChild(opt);
        });
        card.appendChild(box);
        card.appendChild(fb);

        // Solución oculta
        const solution = el('div', 'ex-solution');
        solution.hidden = true;
        renderSolution(solution, [['p', 'Respuesta correcta: ' + ex.options[ex.answer]], ['p', ex.why]]);

        // Botones
        const actions = el('div', 'ex-actions');
        const checkBtn = el('button', 'btn btn-primary', 'Comprobar respuesta');
        checkBtn.type = 'button';
        const solBtn = el('button', 'btn', 'Ver solución');
        solBtn.type = 'button';
        solBtn.setAttribute('aria-expanded', 'false');
        solBtn.addEventListener('click', function () {
          solution.hidden = !solution.hidden;
          solBtn.textContent = solution.hidden ? 'Ver solución' : 'Ocultar solución';
          solBtn.setAttribute('aria-expanded', String(!solution.hidden));
        });

        const doneButton = el('button', 'btn btn-done');
        doneButton.type = 'button';
        const refresh = function () {
          const done = !!(state.exercises[ex.id] && state.exercises[ex.id].done);
          card.classList.toggle('done', done);
          doneButton.classList.toggle('is-done', done);
          doneButton.textContent = done ? '✓ Completado' : 'Marcar como completado';
          status.textContent = done ? 'Completado' : 'Pendiente';
        };
        doneButton.addEventListener('click', function () {
          const current = state.exercises[ex.id] || {};
          state.exercises[ex.id] = Object.assign({}, current, { done: !current.done });
          saveState();
          refresh();
          updateProgress();
          updatePager();
        });

        // Comprobar: marca la opción elegida y, si acierta, completa el ejercicio
        checkBtn.addEventListener('click', function () {
          const pick = (state.exercises[ex.id] || {}).pick;
          clearMarks();
          fb.hidden = false;
          if (pick === undefined) {
            fb.className = 'q-expl';
            fb.textContent = 'Elige una opción primero.';
            return;
          }
          const ok = pick === ex.answer;
          box.children[pick].classList.add(ok ? 'correct' : 'wrong');
          fb.className = 'q-expl ' + (ok ? 'good' : 'bad');
          fb.textContent = ok
            ? '¡Correcto! Abre la solución si quieres repasar la explicación.'
            : 'Todavía no. Vuelve a leer el enunciado e inténtalo de nuevo, o consulta la solución.';
          if (ok) {
            state.exercises[ex.id] = Object.assign({}, state.exercises[ex.id], { done: true });
            saveState();
            refresh();
            updateProgress();
            updatePager();
          }
        });
        refresh();

        actions.appendChild(checkBtn);
        actions.appendChild(solBtn);
        actions.appendChild(doneButton);
        card.appendChild(actions);
        card.appendChild(solution);
        list.appendChild(card);
      });
    });
  }

  /* =======================================================
     9. EVALUACIÓN FINAL
     ======================================================= */
  function renderQuizSummary() {
    const box = $('#quizSummary');
    box.textContent = state.quiz
      ? 'Último intento: ' + state.quiz.last + ' de ' + state.quiz.total + ' · Mejor resultado: ' + state.quiz.best + ' de ' + state.quiz.total
      : QUIZ.length + ' preguntas de opción múltiple. Elige una respuesta en cada una y pulsa Calificar.';
  }

  function renderQuiz() {
    const box = $('#quizBox');
    box.innerHTML = '';
    renderQuizSummary();

    const form = el('form');
    form.noValidate = true;

    QUIZ.forEach(function (item, qi) {
      const fs = el('fieldset', 'q');
      const legend = el('legend');
      legend.innerHTML = (qi + 1) + '. ' + fmt(item.q);
      fs.appendChild(legend);

      item.options.forEach(function (text, oi) {
        const opt = el('label', 'opt');
        const input = el('input');
        input.type = 'radio';
        input.name = 'q' + qi;
        input.value = String(oi);
        const span = el('span');
        span.innerHTML = fmt(text);
        opt.appendChild(input);
        opt.appendChild(span);
        fs.appendChild(opt);
      });
      form.appendChild(fs);
    });

    const message = el('p', 'muted');
    message.setAttribute('role', 'status');
    const submit = el('button', 'btn btn-primary', 'Calificar');
    submit.type = 'submit';
    form.appendChild(submit);
    form.appendChild(message);
    box.appendChild(form);

    const results = el('div');
    box.appendChild(results);

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Revisar que todas las preguntas tengan respuesta
      const picks = QUIZ.map(function (_, qi) {
        const checked = form.querySelector('input[name="q' + qi + '"]:checked');
        return checked ? Number(checked.value) : null;
      });
      const missing = picks.filter(function (p) { return p === null; }).length;
      if (missing > 0) {
        message.textContent = 'Te faltan ' + missing + ' pregunta(s) por responder.';
        const first = picks.indexOf(null);
        form.querySelectorAll('fieldset')[first].scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      message.textContent = '';

      // Calificar y mostrar retroalimentación por pregunta
      let correct = 0;
      form.querySelectorAll('fieldset').forEach(function (fs, qi) {
        const item = QUIZ[qi];
        const ok = picks[qi] === item.answer;
        if (ok) correct++;
        const labels = fs.querySelectorAll('.opt');
        labels.forEach(function (opt, oi) {
          opt.querySelector('input').disabled = true;
          if (oi === item.answer) opt.classList.add('correct');
          else if (oi === picks[qi]) opt.classList.add('wrong');
        });
        const expl = el('p', 'q-expl ' + (ok ? 'good' : 'bad'));
        expl.innerHTML = '<strong>' + (ok ? 'Correcto. ' : 'Incorrecto. ') + '</strong>' + fmt(item.why);
        fs.appendChild(expl);
      });
      submit.hidden = true;

      // Guardar resultado
      const total = QUIZ.length;
      const best = state.quiz ? Math.max(state.quiz.best, correct) : correct;
      state.quiz = { last: correct, best: best, total: total };
      saveState();
      renderQuizSummary();
      updateProgress();
      updatePager();

      // Tarjeta con la calificación
      const pct = Math.round((correct / total) * 100);
      const grade = ((correct / total) * 10).toFixed(1);
      let msg = 'Repasa los temas y vuelve a intentarlo. ¡Tú puedes!';
      if (pct >= 90) msg = '¡Excelente! Dominas las decisiones y los ciclos.';
      else if (pct >= 70) msg = '¡Muy bien! Solo repasa las preguntas que fallaste.';
      else if (pct >= 50) msg = 'Vas por buen camino. Revisa los temas de las preguntas incorrectas.';

      results.innerHTML = '';
      const card = el('div', 'score-card');
      card.setAttribute('role', 'status');
      card.appendChild(el('div', 'score-big', correct + ' / ' + total));
      card.appendChild(el('p', '', 'Calificación: ' + grade + ' de 10 (' + pct + '% de aciertos)'));
      card.appendChild(el('p', '', msg));
      const retry = el('button', 'btn btn-primary', 'Intentar de nuevo');
      retry.type = 'button';
      retry.style.marginTop = '14px';
      retry.addEventListener('click', function () {
        renderQuiz();
        $('#evaluacion').scrollIntoView();
        window.scrollTo(0, 0);
      });
      card.appendChild(retry);
      results.appendChild(card);
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* =======================================================
     10. DEMO DE LA VARIABLE (TEMA 3)
     ======================================================= */
  function initDemo() {
    const box = $('#demoBox');
    const value = $('#demoValue');
    if (!box || !value) return;
    let edad = 25;
    function show() {
      value.textContent = String(edad);
      box.classList.remove('flash');
      void box.offsetWidth; // reinicia la animación
      box.classList.add('flash');
    }
    $('#demoInc').addEventListener('click', function () { edad = edad + 1; show(); });
    $('#demoReset').addEventListener('click', function () { edad = 25; show(); });
  }

  /* =======================================================
     10. DIAGRAMAS DE FLUJO (SVG con símbolos convencionales)
     Pasos: ['t'|'io'|'p', texto]  óvalo, paralelogramo, rectángulo
            ['if', condición, [si], [no]]   decisión
            ['while', condición, [cuerpo]]  ciclo que evalúa antes
            ['until', condición, [cuerpo]]  ciclo que evalúa después
     ======================================================= */
  const FLOWS = {
    aprobar: [['t', 'Inicio'], ['io', 'Leer calificacion'], ['if', 'calificacion >= 70', [['io', 'Escribir "Aprobado"']], [['io', 'Escribir "Reprobado"']]], ['t', 'Fin']],
    si: [['t', 'Inicio'], ['p', 'edad <- 20'], ['if', 'edad >= 18', [['io', 'Escribir "Eres mayor de edad"']], []], ['t', 'Fin']],
    sisino: [['t', 'Inicio'], ['p', 'calificacion <- 65'], ['if', 'calificacion >= 70', [['io', 'Escribir "Aprobado"']], [['io', 'Escribir "Reprobado"']]], ['t', 'Fin']],
    elif: [['t', 'Inicio'], ['p', 'cal <- 85'], ['if', 'cal >= 90', [['io', '"Excelente"']], [['if', 'cal >= 80', [['io', '"Bueno"']], [['if', 'cal >= 70', [['io', '"Suficiente"']], [['io', '"Reprobado"']]]]]]], ['t', 'Fin']],
    acceso: [['t', 'Inicio'], ['if', 'cuenta activa', [['if', 'tiene permisos', [['io', '"Acceso permitido"']], [['io', '"Sin permisos"']]]], [['io', '"Cuenta inactiva"']]], ['t', 'Fin']],
    mientras: [['t', 'Inicio'], ['p', 'i <- 1'], ['while', 'i <= 5', [['io', 'Escribir i'], ['p', 'i <- i + 1']]], ['t', 'Fin']],
    repetir: [['t', 'Inicio'], ['p', 'intento <- 0'], ['until', 'intento = 3', [['p', 'intento <- intento + 1'], ['io', 'Escribir "Intento ", intento']]], ['t', 'Fin']],
    para: [['t', 'Inicio'], ['p', 'i <- 1 (inicio)'], ['while', 'i <= 10 (final)', [['io', 'Escribir i'], ['p', 'i <- i + 1 (incremento)']]], ['t', 'Fin']],
    anidado: [['t', 'Inicio'], ['p', 'i <- 1'], ['while', 'i <= 3', [['p', 'j <- 1'], ['while', 'j <= 3', [['io', 'Escribir i, " x ", j, " = ", i * j'], ['p', 'j <- j + 1']]], ['p', 'i <- i + 1']]], ['t', 'Fin']],
    pnc: [['t', 'Inicio'], ['p', 'n <- -4'], ['if', 'n > 0', [['io', '"Positivo"']], [['if', 'n < 0', [['io', '"Negativo"']], [['io', '"Cero"']]]]], ['t', 'Fin']],
    menu: [['t', 'Inicio'], ['p', 'paso <- 0'], ['until', 'opcion = 4', [['p', 'paso <- paso + 1; opcion <- paso'], ['if', 'opcion = 4', [['io', '"Saliendo..."']], [['io', 'Mostrar la operación elegida']]]]], ['t', 'Fin']],
    intentos: [['t', 'Inicio'], ['p', 'intentos <- 0; acerto <- Falso'], ['while', 'intentos < 3 Y acerto = Falso', [['p', 'intentos <- intentos + 1'], ['if', 'intentos = secreto', [['io', '"Correcto"'], ['p', 'acerto <- Verdadero']], [['io', '"Incorrecto"']]]]], ['if', 'acerto = Falso', [['io', '"Sin intentos"']], []], ['t', 'Fin']]
  };

  const FG = 28; // separación vertical entre símbolos
  const EMPTY = { w: 60, h: 0, cx: 30, e: true, draw: function () { return ''; } };
  const textW = function (t) { return t.length * 7.3; };
  const line = function (pts, arrow) {
    return '<polyline class="fl-ln" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"' + (arrow ? ' marker-end="url(#fl-arr)"' : '') + '/>';
  };
  const label = function (x, y, t) { return '<text class="fl-lbl" x="' + x + '" y="' + y + '">' + t + '</text>'; };

  // Símbolo individual
  function nodeBlock(k, t) {
    const dia = k === 'd';
    const w = dia ? Math.max(150, textW(t) + 70) : Math.max(120, textW(t) + 44);
    const h = dia ? 60 : 42;
    return { w: w, h: h, cx: w / 2, draw: function (x, y) {
      let s;
      if (k === 't') s = '<rect class="fc fc-t" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="21"/>';
      else if (k === 'p') s = '<rect class="fc fc-p" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/>';
      else if (k === 'io') s = '<polygon class="fc fc-io" points="' + [x + 14, y] + ' ' + [x + w, y] + ' ' + [x + w - 14, y + h] + ' ' + [x, y + h] + '"/>';
      else s = '<polygon class="fc fc-d" points="' + [x + w / 2, y] + ' ' + [x + w, y + h / 2] + ' ' + [x + w / 2, y + h] + ' ' + [x, y + h / 2] + '"/>';
      return s + '<text class="fct" x="' + (x + w / 2) + '" y="' + (y + h / 2 + 4) + '" text-anchor="middle">' + esc(t) + '</text>';
    } };
  }

  // Secuencia vertical de pasos unidos con flechas
  function seq(steps) {
    if (!steps.length) return EMPTY;
    const bs = steps.map(blk);
    const L = Math.max.apply(null, bs.map(function (b) { return b.cx; }));
    const R = Math.max.apply(null, bs.map(function (b) { return b.w - b.cx; }));
    let h = 0;
    bs.forEach(function (b, i) { h += b.h + (i ? FG : 0); });
    return { w: L + R, h: h, cx: L, draw: function (x, y) {
      let s = '', yy = y;
      bs.forEach(function (b, i) {
        if (i) { s += line([[x + L, yy], [x + L, yy + FG]], true); yy += FG; }
        s += b.draw(x + L - b.cx, yy);
        yy += b.h;
      });
      return s;
    } };
  }

  function blk(s) {
    if (s[0] === 'if') return ifBlock(s[1], s[2], s[3] || []);
    if (s[0] === 'while') return whileBlock(s[1], s[2]);
    if (s[0] === 'until') return untilBlock(s[1], s[2]);
    return nodeBlock(s[0], s[1]);
  }

  // Decisión: Sí hacia la izquierda, No hacia la derecha, ambos se unen abajo
  function ifBlock(c, yes, no) {
    const d = nodeBlock('d', c), Y = seq(yes), N = seq(no);
    const gap = Math.max(40, d.w - (Y.w - Y.cx) - N.cx);
    const yc = Y.cx, nc = Y.w + gap + N.cx, dc = (yc + nc) / 2;
    const by = d.h + FG, my = by + Math.max(Y.h, N.h) + FG / 2;
    return { w: Y.w + gap + N.w, h: my, cx: dc, draw: function (x, y) {
      const dy = y + d.h / 2, lx = x + dc - d.w / 2, rx = x + dc + d.w / 2;
      let s = d.draw(lx, y);
      [[Y, yc, x], [N, nc, x + Y.w + gap]].forEach(function (b, i) {
        const bx = x + b[1], vx = i ? rx : lx;
        if (b[0].e) s += line([[vx, dy], [bx, dy], [bx, y + my]], false);
        else s += line([[vx, dy], [bx, dy], [bx, y + by]], true) + b[0].draw(b[2], y + by) + line([[bx, y + by + b[0].h], [bx, y + my]], false);
      });
      return s + line([[x + yc, y + my], [x + nc, y + my]], false) + label(lx - 24, dy - 6, 'Sí') + label(rx + 6, dy - 6, 'No');
    } };
  }

  // Ciclo que evalúa antes (Mientras / Para): Sí entra al cuerpo y regresa; No sale
  function whileBlock(c, body) {
    const d = nodeBlock('d', c), B = seq(body), m = 46;
    const half = Math.max(B.cx, B.w - B.cx, d.w / 2) + m;
    const by = d.h + FG, ye = by + B.h, yb = ye + FG / 2, end = ye + FG * 1.5;
    return { w: half * 2, h: end, cx: half, draw: function (x, y) {
      const cx = x + half, dy = y + d.h / 2, lx = x + 14, rx = x + half * 2 - 14;
      return d.draw(cx - d.w / 2, y) + line([[cx, y + d.h], [cx, y + by]], true) + B.draw(cx - B.cx, y + by) +
        line([[cx, y + ye], [cx, y + yb], [lx, y + yb], [lx, dy], [cx - d.w / 2, dy]], true) +
        line([[cx + d.w / 2, dy], [rx, dy], [rx, y + end], [cx, y + end]], false) +
        label(cx + 6, y + d.h + 14, 'Sí') + label(cx + d.w / 2 + 6, dy - 6, 'No');
    } };
  }

  // Ciclo que evalúa después (Repetir - Hasta Que): No regresa al inicio; Sí sale
  function untilBlock(c, body) {
    const d = nodeBlock('d', c), B = seq(body), m = 46, S = 14;
    const half = Math.max(B.cx, B.w - B.cx, d.w / 2) + m;
    const dy = S + B.h + FG, end = dy + d.h + FG;
    return { w: half * 2, h: end, cx: half, draw: function (x, y) {
      const cx = x + half, lx = x + 14, my = y + dy + d.h / 2;
      return line([[cx, y], [cx, y + S]], true) + B.draw(cx - B.cx, y + S) + line([[cx, y + S + B.h], [cx, y + dy]], true) +
        d.draw(cx - d.w / 2, y + dy) + line([[cx, y + dy + d.h], [cx, y + end]], false) +
        line([[cx - d.w / 2, my], [lx, my], [lx, y + S / 2], [cx, y + S / 2]], true) +
        label(cx + 6, y + dy + d.h + 16, 'Sí') + label(lx + 4, my - 6, 'No');
    } };
  }

  // Dibuja cada <div class="flowchart" data-flow="..."> del HTML
  function renderFlows() {
    document.querySelectorAll('[data-flow]').forEach(function (box) {
      const spec = FLOWS[box.dataset.flow];
      if (!spec) return;
      const b = seq(spec), pad = 12, W = Math.ceil(b.w + pad * 2), H = Math.ceil(b.h + pad * 2);
      box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(box.dataset.cap || 'Diagrama de flujo') + '">' +
        '<defs><marker id="fl-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#64748b"/></marker></defs>' +
        b.draw(pad, pad) + '</svg>';
      if (box.dataset.cap) box.appendChild(el('p', 'flow-cap', box.dataset.cap));
    });
  }

  /* =======================================================
     11. INICIO
     ======================================================= */
  function resetProgress() {
    if (!window.confirm('¿Seguro que quieres borrar todo tu progreso, tus respuestas y tu calificación?')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignorar */ }
    state = defaultState();
    renderExercises();
    renderQuiz();
    updateProgress();
    showSection(0);
  }
  $('#resetBtn').addEventListener('click', resetProgress);

  function init() {
    enhanceStaticCode();
    buildNav();
    renderExercises();
    renderQuiz();
    initDemo();
    renderFlows();
    updateProgress();

    // Sección inicial: la del enlace (#tema-3, #t6-2...) o la última que visitó el estudiante
    let start = Math.min(Math.max(Number(state.current) || 0, 0), sections.length - 1);
    showSection(start, { noScroll: true, noHash: true });
    if (!goToHash(location.hash, true)) {
      showSection(start, { noScroll: true });
    }
    updateScrollBar();
  }

  init();
})();
