const pantallaExpresion = document.getElementById('pantallaExpresion');
const pantallaResultado = document.getElementById('pantallaResultado');
const btnDeg = document.getElementById('btnDeg');
const btnRad = document.getElementById('btnRad');
const botones = document.querySelectorAll('.btn');

let expresion = '';
let ultimoResultado = 0;
let modoGrados = true; // true = DEG, false = RAD
let recienCalculado = false;

// Cambiar modo DEG / RAD
btnDeg.addEventListener('click', () => {
  modoGrados = true;
  btnDeg.classList.add('activo');
  btnRad.classList.remove('activo');
});

btnRad.addEventListener('click', () => {
  modoGrados = false;
  btnRad.classList.add('activo');
  btnDeg.classList.remove('activo');
});

// Funciones matemáticas auxiliares
function factorial(n) {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n > 170) return Infinity;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function sinCalc(x) {
  const rad = modoGrados ? (x * Math.PI) / 180 : x;
  const val = Math.sin(rad);
  return Math.abs(val) < 1e-12 ? 0 : val;
}

function cosCalc(x) {
  const rad = modoGrados ? (x * Math.PI) / 180 : x;
  const val = Math.cos(rad);
  return Math.abs(val) < 1e-12 ? 0 : val;
}

function tanCalc(x) {
  if (modoGrados && Math.abs(x % 180) === 90) return NaN;
  const rad = modoGrados ? (x * Math.PI) / 180 : x;
  return Math.tan(rad);
}

// Actualizar pantalla
function actualizarPantalla() {
  pantallaExpresion.textContent = expresion;
}

// Evaluar expresión matemática
function calcular() {
  if (!expresion.trim()) return;

  try {
    let formula = expresion;

    // Cerrar paréntesis abiertos automáticamente si faltan
    const abiertos = (formula.match(/\(/g) || []).length;
    const cerrados = (formula.match(/\)/g) || []).length;
    if (abiertos > cerrados) {
      formula += ')'.repeat(abiertos - cerrados);
    }

    // Reemplazos de símbolos visuales a sintaxis JS válida
    formula = formula
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, 'Math.PI')
      .replace(/\be\b/g, 'Math.E')
      .replace(/ANS/g, `(${ultimoResultado})`)
      .replace(/√\(/g, 'Math.sqrt(')
      .replace(/ln\(/g, 'Math.log(')
      .replace(/log\(/g, 'Math.log10(')
      .replace(/sin\(/g, 'sinCalc(')
      .replace(/cos\(/g, 'cosCalc(')
      .replace(/tan\(/g, 'tanCalc(')
      .replace(/(\d+(?:\.\d+)?|\))!/g, 'factorial($1)')
      .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
      .replace(/\^/g, '**');

    // Multiplicación implícita: ej. 2π -> 2*Math.PI, 3(4) -> 3*(4), )( -> )*(
    formula = formula
      .replace(/(\d)(Math\.PI|Math\.E|sinCalc|cosCalc|tanCalc|Math\.sqrt|Math\.log|\()/g, '$1*$2')
      .replace(/(\)|Math\.PI|Math\.E)(\d|\()/g, '$1*$2');

    // Evaluar de forma controlada
    const funcionEval = new Function('sinCalc', 'cosCalc', 'tanCalc', 'factorial', `return ${formula}`);
    const resultado = funcionEval(sinCalc, cosCalc, tanCalc, factorial);

    if (typeof resultado !== 'number' || Number.isNaN(resultado)) {
      pantallaResultado.textContent = 'Error';
    } else if (!Number.isFinite(resultado)) {
      pantallaResultado.textContent = resultado > 0 ? '∞' : '-∞';
    } else {
      // Redondear decimales flotantes innecesarios (ej. 0.30000000000000004)
      const limpio = Math.round(resultado * 1e10) / 1e10;
      ultimoResultado = limpio;
      pantallaResultado.textContent = limpio;
    }

    pantallaExpresion.textContent = expresion + ' =';
    recienCalculado = true;
  } catch (error) {
    pantallaResultado.textContent = 'Error';
    recienCalculado = true;
  }
}

// Manejar clics en los botones
botones.forEach((boton) => {
  boton.addEventListener('click', () => {
    const valor = boton.dataset.valor;
    const accion = boton.dataset.accion;

    if (accion === 'AC') {
      expresion = '';
      pantallaExpresion.textContent = '';
      pantallaResultado.textContent = '0';
      recienCalculado = false;
      return;
    }

    if (accion === 'DEL') {
      if (recienCalculado) {
        recienCalculado = false;
      }
      // Borrar funciones completas si están al final
      const funciones = ['sin(', 'cos(', 'tan(', 'log(', 'ln(', '√(', 'ANS', '×10^'];
      let borrado = false;
      for (const fn of funciones) {
        if (expresion.endsWith(fn)) {
          expresion = expresion.slice(0, -fn.length);
          borrado = true;
          break;
        }
      }
      if (!borrado) {
        expresion = expresion.slice(0, -1);
      }
      actualizarPantalla();
      return;
    }

    if (accion === 'IGUAL') {
      calcular();
      return;
    }

    if (accion === 'ANS') {
      if (recienCalculado) {
        expresion = 'ANS';
        recienCalculado = false;
      } else {
        expresion += 'ANS';
      }
      actualizarPantalla();
      return;
    }

    if (valor) {
      // Si se acaba de calcular y se presiona un operador, continuar con ANS
      const esOperador = ['+', '−', '×', '÷', '^', '^2', '^(-1)', '%', '!'].includes(valor);
      if (recienCalculado) {
        expresion = esOperador ? `ANS${valor}` : valor;
        recienCalculado = false;
      } else {
        expresion += valor;
      }
      actualizarPantalla();
    }
  });
});

// Soporte para teclado físico
document.addEventListener('keydown', (e) => {
  const tecla = e.key;

  if (/^[0-9.()]$/.test(tecla)) {
    if (recienCalculado) {
      expresion = tecla;
      recienCalculado = false;
    } else {
      expresion += tecla;
    }
    actualizarPantalla();
  } else if (tecla === '+') {
    expresion = recienCalculado ? 'ANS+' : expresion + '+';
    recienCalculado = false;
    actualizarPantalla();
  } else if (tecla === '-') {
    expresion = recienCalculado ? 'ANS−' : expresion + '−';
    recienCalculado = false;
    actualizarPantalla();
  } else if (tecla === '*') {
    expresion = recienCalculado ? 'ANS×' : expresion + '×';
    recienCalculado = false;
    actualizarPantalla();
  } else if (tecla === '/') {
    e.preventDefault();
    expresion = recienCalculado ? 'ANS÷' : expresion + '÷';
    recienCalculado = false;
    actualizarPantalla();
  } else if (tecla === 'Enter' || tecla === '=') {
    e.preventDefault();
    calcular();
  } else if (tecla === 'Backspace') {
    document.querySelector('[data-accion="DEL"]').click();
  } else if (tecla === 'Escape') {
    document.querySelector('[data-accion="AC"]').click();
  }
});
