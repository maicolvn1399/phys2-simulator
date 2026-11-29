// Escenarios del simulador. Q en nC, R y r en cm.

/** Grupos del menú de escenarios, en orden (los grupos vacíos no se muestran). */
export const G_GROUPS = [
  ['basico', 'Casos básicos'],
  ['curso', 'Ejercicios del curso'],
  ['examen', 'Exámenes'],
];

export const G_PRESETS = {
  dentro: {
    name: 'Carga uniforme, superficie dentro de la esfera', group: 'basico',
    note: 'Con r < R la superficie gaussiana solo encierra una parte de la carga: q_enc = Q (r/R)³.',
    Q: 8, R: 10, r: 5, dist: 'uniform',
  },
  fuera: {
    name: 'Carga uniforme, superficie fuera de la esfera', group: 'basico',
    note: 'Con r > R se encierra toda la carga y el campo es el de una carga puntual Q en el centro.',
    Q: 8, R: 10, r: 18, dist: 'uniform',
  },
  negativa: {
    name: 'Carga uniforme negativa', group: 'basico',
    note: 'Con Q < 0 el campo apunta hacia el centro: la componente radial E_r es negativa.',
    Q: -6, R: 8, r: 5, dist: 'uniform',
  },
  creciente: {
    name: 'Densidad que crece con r (ρ = ρ₀ r/R)', group: 'basico',
    note: 'La carga se concentra hacia la superficie: q_enc = Q (r/R)⁴ y E crece como r² dentro de la esfera.',
    Q: 8, R: 10, r: 7, dist: 'linear',
  },
  senoidal: {
    name: 'Esfera con ρ = (α/r)·sen(πr/2R)', group: 'examen',
    note: 'Examen I extraordinario, II semestre 2025. El enunciado deja α y R en general; aquí R = 10 cm y Q = 8 nC (α = πQ/16R²). Respuesta de la solución: Q = 16αR²/π; dentro E = (4αR²/π²ε₀)(1/r²)[sen(πr/2R) − (πr/2R)cos(πr/2R)]; fuera E = 4αR²/(π²ε₀r²); en r = R las dos dan 4α/(π²ε₀). Mueva r para comparar.',
    Q: 8, R: 10, r: 6, dist: 'sine',
  },
};