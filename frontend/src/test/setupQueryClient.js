import { afterEach } from 'vitest';
import { queryClient } from '../services/queryClient';

// O cliente é um só para o módulo: entre um teste e outro, nada do anterior fica no cache.
afterEach(() => queryClient.clear());
