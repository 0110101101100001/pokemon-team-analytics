import { loadCalcEngine } from '../utils/calcEngine';

// Os testes chamam a simulação de turnos e a calculadora direto: o motor carrega uma vez antes de todos.
await loadCalcEngine();
